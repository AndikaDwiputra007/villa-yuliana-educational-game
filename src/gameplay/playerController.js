import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class PlayerController {
  constructor(camera, domElement, colliders, doorColliders, hud) {
    this.camera = camera;
    this.domElement = domElement;
    this.colliders = colliders;
    this.doorColliders = doorColliders;
    this.hud = hud;

    this.mode = 'fps';
    this.modeBeforeCutscene = 'fps';
    this.isMobileMode = false;
    this.mobileControls = null;
    this.inCutscene = false;
    this.keys = {};
    this.walkSpeed = 4.6;
    this.sprintSpeed = 7.4;
    this.playerRadius = 0.22;
    this.eyeHeight = 1.62;
    this.currentFloorY = 0.0;
    this.savedFpsPos = new THREE.Vector3(0.0, 1.62, 11.8);
    this.savedFpsFloorY = 0.0;
    this.savedFpsEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.hasSavedFpsEuler = false;
    this.savedOrbitPos = new THREE.Vector3(-16, 11, 21);
    this.savedOrbitTarget = new THREE.Vector3(0.0, 5.8, 0.0);

    this.fpControls = new PointerLockControls(camera, domElement);
    this.orbitControls = new OrbitControls(camera, domElement);
    this.orbitControls.enableDamping = true;
    this.orbitControls.enabled = false;
    this.orbitControls.target.set(0.0, 5.8, 0.0);

    this.fpControls.addEventListener('lock', () => this.hud.setOverlayVisible(false));
    this.fpControls.addEventListener('unlock', () => {
      if (this.mode === 'fps' && !this.isMobileMode && !this.hud.isModalOpen() && !this.inCutscene) {
        this.hud.setOverlayVisible(true);
      }
    });

    domElement.addEventListener('click', () => {
      if (this.isMobileMode) return;
      if (this.mode === 'fps' && !this.fpControls.isLocked && !this.hud.isModalOpen() && !this.inCutscene) {
        this.fpControls.lock();
      }
    });

    window.addEventListener('keydown', (e) => (this.keys[e.code] = true));
    window.addEventListener('keyup', (e) => (this.keys[e.code] = false));
  }

  setDeviceMode(device) {
    this.isMobileMode = device === 'mobile';
    if (this.isMobileMode && this.fpControls.isLocked) {
      this.fpControls.unlock();
    }
  }

  setMobileControls(ctrl) {
    this.mobileControls = ctrl;
  }

  applyTouchLook(dx, dy) {
    const sensitivity = 0.0052;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y -= dx * sensitivity;
    this.camera.rotation.x = THREE.MathUtils.clamp(
      this.camera.rotation.x - dy * sensitivity,
      -1.32,
      1.32
    );
  }

  updateEnvironment(colliders, doorColliders) {
    this.colliders = colliders;
    this.doorColliders = doorColliders;
    this.currentFloorY = 0.0;
    this.savedFpsFloorY = 0.0;
    this.savedFpsPos.set(0.0, this.eyeHeight, 11.8);
    this.hasSavedFpsEuler = false;
    this.camera.position.copy(this.savedFpsPos);
  }

  resolveSafeFloorY(x, z, preferredFloorY = this.currentFloorY) {
    if (x < -62.0 || x > 62.0 || z < -56.0 || z > 60.0) return null;
    const candidates = [preferredFloorY, 0.52, 0.0];
    for (const hint of candidates) {
      if (typeof hint !== 'number' || !Number.isFinite(hint)) continue;
      const y = this.resolveTargetFloorY(x, z, hint);
      if (y !== null) return y;
    }
    return null;
  }

  saveCurrentFpsState() {
    if (this.mode !== 'fps' || this.inCutscene) return;
    const x = this.camera.position.x;
    const z = this.camera.position.z;
    const resolvedFloor = this.resolveSafeFloorY(x, z, this.currentFloorY);
    if (resolvedFloor === null) return;

    if (Math.abs(this.camera.position.y - (resolvedFloor + this.eyeHeight)) > 1.5) return;

    this.savedFpsFloorY = resolvedFloor;
    this.savedFpsPos.set(x, resolvedFloor + this.eyeHeight, z);
    this.savedFpsEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.savedFpsEuler.x = THREE.MathUtils.clamp(this.savedFpsEuler.x, -1.32, 1.32);
    this.savedFpsEuler.z = 0;
    this.hasSavedFpsEuler = true;
  }

  snapCameraToGroundedFps(restoreRotation = true) {
    let x = this.savedFpsPos.x;
    let z = this.savedFpsPos.z;
    let floorY = this.resolveSafeFloorY(x, z, this.savedFpsFloorY);

    if (floorY === null) {
      x = 0.0;
      z = 11.8;
      floorY = 0.0;
    }

    this.currentFloorY = floorY;
    this.savedFpsFloorY = floorY;
    this.savedFpsPos.set(x, floorY + this.eyeHeight, z);
    this.camera.position.copy(this.savedFpsPos);
    this.camera.rotation.order = 'YXZ';

    if (restoreRotation && this.hasSavedFpsEuler) {
      this.camera.rotation.set(
        THREE.MathUtils.clamp(this.savedFpsEuler.x, -1.32, 1.32),
        this.savedFpsEuler.y,
        0,
        'YXZ'
      );
    } else {
      this.camera.lookAt(0.0, 3.2, 0.0);
      const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
      this.camera.rotation.set(
        THREE.MathUtils.clamp(euler.x, -1.32, 1.32),
        euler.y,
        0,
        'YXZ'
      );
    }
  }

  pauseForCutscene() {
    this.modeBeforeCutscene = this.mode;
    if (this.mode === 'fps') {
      this.saveCurrentFpsState();
    } else {
      this.savedOrbitPos.copy(this.camera.position);
      this.savedOrbitTarget.copy(this.orbitControls.target);
    }

    this.inCutscene = true;
    this.keys = {};
    if (this.mobileControls) this.mobileControls.resetInput();
    this.orbitControls.enabled = false;
    if (this.fpControls.isLocked) this.fpControls.unlock();
  }

  resumeAfterCutscene() {
    this.inCutscene = false;
    this.keys = {};

    if (this.modeBeforeCutscene === 'orbit') {
      this.mode = 'orbit';
      this.camera.position.copy(this.savedOrbitPos);
      this.orbitControls.target.copy(this.savedOrbitTarget);
      this.orbitControls.enabled = true;
      this.orbitControls.update();
      this.hud.setCameraModeLabel('Orbit Inspeksi (Mouse Drag)');
    } else {
      this.mode = 'fps';
      this.orbitControls.enabled = false;
      this.snapCameraToGroundedFps(true);
      this.hud.setOverlayVisible(false);
      if (this.isMobileMode) {
        this.hud.setCameraModeLabel('Mode HP (Joystick & Sentuh)');
      } else {
        this.hud.setCameraModeLabel('First-Person (WASD) • Render 45m');
      }
    }
  }

  enterFirstPerson() {
    this.mode = 'fps';
    this.inCutscene = false;
    this.orbitControls.enabled = false;
    this.snapCameraToGroundedFps(this.hasSavedFpsEuler);
    if (this.isMobileMode) {
      this.hud.setOverlayVisible(false);
      this.hud.setCameraModeLabel('Mode HP (Joystick & Sentuh)');
    } else {
      this.hud.setOverlayVisible(false);
      this.fpControls.lock();
      this.hud.setCameraModeLabel('First-Person (WASD) • Render 45m');
    }
  }

  resumeFirstPerson() {
    if (this.isMobileMode) {
      this.hud.setOverlayVisible(false);
      return;
    }
    if (this.mode === 'fps' && !this.fpControls.isLocked) {
      this.fpControls.lock();
    }
  }

  toggleCameraMode() {
    if (this.inCutscene) return;
    if (this.mode === 'fps') {
      this.saveCurrentFpsState();
      if (this.fpControls.isLocked) this.fpControls.unlock();
      if (this.mobileControls) this.mobileControls.resetInput();
      this.mode = 'orbit';
      this.hud.setOverlayVisible(false);
      this.camera.position.set(-16, 11, 21);
      this.orbitControls.target.set(0.0, 5.8, 0.0);
      this.orbitControls.enabled = true;
      this.hud.setCameraModeLabel('Orbit Inspeksi (Mouse Drag)');
      this.hud.showToast('Kamera: Mode Orbit Inspeksi Arsitektur');
    } else {
      this.enterFirstPerson();
      this.hud.showToast('Kamera: Mode Eksplorasi Orang Pertama');
    }
  }

  resolveTargetFloorY(x, z, prevFloorY) {
    const Z0 = 0.52;
    const Z1 = 4.46;
    const MAX_STEP_UP = 0.85;

    const onL2EastSlabOverStairs = prevFloorY >= 3.65 && x >= 0.48;
    if (!onL2EastSlabOverStairs && x >= -2.90 && x <= 1.80 && z >= 3.58 && z <= 4.68) {
      const t = THREE.MathUtils.clamp((1.68 - x) / 4.50, 0, 1);
      const stepY = Z0 + t * (Z1 - Z0);
      if (Math.abs(stepY - prevFloorY) <= MAX_STEP_UP) {
        return stepY;
      }
      if (prevFloorY <= 1.0 && stepY - prevFloorY >= 2.05) {
        return Z0;
      }
      return null;
    }

    if (prevFloorY >= 3.65) {
      const inStairWell = x > -2.85 && x < 0.45 && z >= 3.42 && z <= 4.68;
      if (inStairWell) return null;

      const onL2Back = x >= -5.50 && x <= 5.50 && z >= -5.55 && z <= 2.02;
      const onL2FrontLeft = x >= -5.50 && x <= 1.98 && z > 2.02 && z <= 3.45;
      const onL2Balcony = x >= -5.50 && x <= 2.25 && z >= 3.40 && z <= 5.56;
      const onL2Loggia = x >= 2.00 && x <= 5.18 && z >= 2.68 && z <= 5.26;
      if (onL2Back || onL2FrontLeft || onL2Balcony || onL2Loggia) return Z1;
      return null;
    }

    if (x >= -5.60 && x <= 5.62 && z >= -5.65 && z <= 5.88) {
      return Math.abs(Z0 - prevFloorY) <= MAX_STEP_UP ? Z0 : null;
    }

    const inFrontRightSteps = x >= 2.60 && x <= 5.20;
    const inFrontMidSteps = x >= -1.20 && x <= 1.60;
    if ((inFrontRightSteps || inFrontMidSteps) && z > 5.88 && z <= 6.24) return 0.38;
    if ((inFrontRightSteps || inFrontMidSteps) && z > 6.24 && z <= 6.60) return 0.22;

    if (z >= 3.30 && z <= 4.75) {
      if (x > 5.62 && x <= 6.08) return 0.38;
      if (x > 6.08 && x <= 6.50) return 0.22;
    }

    if (x >= -5.70 && x <= 5.00 && z > 5.88 && z <= 9.85) return 0.08;
    return 0.0;
  }

  canMoveTo(nextX, nextZ) {
    const nextFloorY = this.resolveTargetFloorY(nextX, nextZ, this.currentFloorY);
    if (nextFloorY === null) return null;
    if (nextX < -62.0 || nextX > 62.0 || nextZ < -56.0 || nextZ > 60.0) return null;

    const playerBox = new THREE.Box3(
      new THREE.Vector3(nextX - this.playerRadius, nextFloorY + 0.38, nextZ - this.playerRadius),
      new THREE.Vector3(nextX + this.playerRadius, nextFloorY + 1.78, nextZ + this.playerRadius)
    );

    for (const box of this.colliders) {
      if (playerBox.intersectsBox(box)) return null;
    }

    for (const key of Object.keys(this.doorColliders)) {
      const doorBox = this.doorColliders[key];
      if (doorBox && playerBox.intersectsBox(doorBox)) return null;
    }

    return nextFloorY;
  }

  update(delta) {
    if (this.inCutscene) return;
    if (this.mode === 'orbit') {
      this.orbitControls.update();
      return;
    }
    if (this.hud.isModalOpen()) return;
    const isStartOverlayVisible = Boolean(
      this.hud && this.hud.overlay && !this.hud.overlay.classList.contains('hidden')
    );
    if (!this.isMobileMode && isStartOverlayVisible) return;

    const isSprinting = this.isMobileMode
      ? Boolean(this.mobileControls && this.mobileControls.sprinting)
      : Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const speed = isSprinting ? this.sprintSpeed : this.walkSpeed;

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 1e-6) {
      forward.normalize();
    } else {
      forward.set(0, 0, -1);
    }

    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const move = new THREE.Vector3();

    if (this.isMobileMode && this.mobileControls) {
      const mx = this.mobileControls.moveX;
      const my = this.mobileControls.moveY;
      if (Math.hypot(mx, my) > 0.08) {
        move.addScaledVector(forward, my);
        move.addScaledVector(right, mx);
      }
    } else {
      if (this.keys['KeyW'] || this.keys['ArrowUp']) move.add(forward);
      if (this.keys['KeyS'] || this.keys['ArrowDown']) move.sub(forward);
      if (this.keys['KeyD'] || this.keys['ArrowRight']) move.add(right);
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) move.sub(right);
    }

    if (move.lengthSq() > 0) {
      const mag = this.isMobileMode && this.mobileControls
        ? Math.min(1, Math.hypot(this.mobileControls.moveX, this.mobileControls.moveY))
        : 1;
      const stepFactor = this.isMobileMode ? 1.2 : 1.0;
      move.normalize().multiplyScalar(speed * mag * delta * stepFactor);

      const tryStep = (dx, dz) => {
        const curX = this.camera.position.x;
        const curZ = this.camera.position.z;
        const yBoth = this.canMoveTo(curX + dx, curZ + dz);
        if (yBoth !== null) {
          this.camera.position.x = curX + dx;
          this.camera.position.z = curZ + dz;
          this.currentFloorY = yBoth;
          return true;
        }
        let movedAxis = false;
        const yOnlyX = this.canMoveTo(curX + dx, curZ);
        if (yOnlyX !== null) {
          this.camera.position.x = curX + dx;
          this.currentFloorY = yOnlyX;
          movedAxis = true;
        }
        const yOnlyZ = this.canMoveTo(this.camera.position.x, curZ + dz);
        if (yOnlyZ !== null) {
          this.camera.position.z = curZ + dz;
          this.currentFloorY = yOnlyZ;
          movedAxis = true;
        }
        return movedAxis;
      };

      if (!tryStep(move.x, move.z) && this.isMobileMode) {
        if (!tryStep(move.x * 0.5, move.z * 0.5)) {
          tryStep(move.x * 0.25, move.z * 0.25);
        }
      }
    }

    const targetEyeY = this.currentFloorY + this.eyeHeight;
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetEyeY, Math.min(1, delta * 14));
  }

  detectZone(pos) {
    if (this.currentFloorY >= 3.6) {
      if (pos.x >= 2.1 && pos.z >= 2.5) return 'Lantai II — Loggia Menara (Balkon Bata Merah)';
      if (pos.z > 3.4) return 'Lantai II — Balkon Veranda Hijau';
      return 'Lantai II — Galeri Arsip & Koleksi Lantai Atas';
    }
    if (this.currentFloorY > 0.7 && this.currentFloorY < 3.6) {
      return 'Tangga Kayu Serambi Depan (Lantai I ↔ Lantai II)';
    }
    if (pos.z < 3.4 && pos.z >= -5.7 && pos.x >= -5.6 && pos.x <= 5.6) {
      if (pos.z < 0.4 && pos.x < -2.0) return 'Lantai I — Ruang Prasejarah Walanae';
      if (pos.z < 0.4 && pos.x > 2.0) return 'Lantai I — Ruang Kerajaan Soppeng';
      if (pos.z < -2.5) return 'Lantai I — Ruang Persuteraan (Sutra)';
      return 'Lantai I — Ruang Tengah (Aula & Buku Kuis Budaya Soppeng)';
    }
    if (pos.z >= 3.4 && pos.z <= 5.9 && pos.x >= -5.7 && pos.x <= 5.7) {
      return 'Lantai I — Serambi Depan (Voor Galerij)';
    }
    if (pos.z >= 21.2 && pos.x >= -15.0 && pos.x <= 14.5) return 'Taman Kalong Watansoppeng (Air Mancur & Habitat Kalong)';
    if (pos.z >= 14.0 && pos.z < 21.2) return 'Jalan Pengayoman — Pusat Kota Watansoppeng';
    if (pos.x > 16.0) return 'Kawasan Kompleks Saoraja & Rumah Jabatan Soppeng';
    if (pos.x < -16.5 && pos.z > 18.0) return 'Kawasan Masjid Agung Darussalam Watansoppeng';
    if (pos.x < -16.5 || pos.z < -15.0) return 'Kawasan Permukiman Indis-Bugis Watansoppeng';
    return 'Halaman & Taman Villa Yuliana (Watansoppeng)';
  }
}
