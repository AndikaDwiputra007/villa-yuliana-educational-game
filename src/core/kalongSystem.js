import * as THREE from 'three';

const MAX_BATS = 6;

const BUILDING_BARRIER = {
  minX: -8.0,
  maxX: 7.8,
  minZ: -10.2,
  maxZ: 7.6,
  eavesY: 7.6,
  roofMarginY: 1.4
};

function computeRoofBarrierHeight(x, z) {
  let maxRoofY = BUILDING_BARRIER.eavesY;

  if (x >= -7.8 && x <= 7.6 && z >= -7.8 && z <= 4.4) {
    const distZ = Math.abs(z - -1.78);
    maxRoofY = Math.max(maxRoofY, 13.2 - distZ * 0.95);
  }

  if (x >= -7.8 && x <= 4.2 && z >= -2.4 && z <= 7.4) {
    const distX = Math.abs(x - -1.78);
    maxRoofY = Math.max(maxRoofY, 13.2 - distX * 0.95);
  }

  if (x >= 1.2 && x <= 6.7 && z >= 1.3 && z <= 6.8) {
    maxRoofY = Math.max(maxRoofY, 17.9);
  }

  return maxRoofY + BUILDING_BARRIER.roofMarginY;
}

function enforceRoofAndBuildingBarrier(pos) {
  const { minX, maxX, minZ, maxZ } = BUILDING_BARRIER;
  if (pos.x >= minX && pos.x <= maxX && pos.z >= minZ && pos.z <= maxZ) {
    const minSafeRoofY = computeRoofBarrierHeight(pos.x, pos.z);
    if (pos.y >= 7.2) {
      if (pos.y < minSafeRoofY) pos.y = minSafeRoofY;
    } else {
      const dLeft = Math.abs(pos.x - minX);
      const dRight = Math.abs(maxX - pos.x);
      const dFront = Math.abs(maxZ - pos.z);
      const dBack = Math.abs(pos.z - minZ);
      const nearest = Math.min(dLeft, dRight, dFront, dBack);
      if (nearest === dLeft) pos.x = minX - 0.15;
      else if (nearest === dRight) pos.x = maxX + 0.15;
      else if (nearest === dFront) pos.z = maxZ + 0.15;
      else pos.z = minZ - 0.15;
    }
  }
  return pos;
}

function createBatWingGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.08);
  shape.quadraticCurveTo(0.28, 0.25, 0.58, 0.15);
  shape.quadraticCurveTo(0.75, 0.06, 0.84, -0.06);
  shape.quadraticCurveTo(0.62, -0.02, 0.48, -0.16);
  shape.quadraticCurveTo(0.32, -0.05, 0.20, -0.16);
  shape.quadraticCurveTo(0.10, -0.08, 0, -0.12);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 8);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createSingleBatMesh(bodyMat, wingMat, eyeMat, scale = 1.0) {
  const bat = new THREE.Group();
  bat.name = 'Kalong_Watansoppeng';

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bodyMat);
  body.scale.set(0.86, 0.74, 1.58);
  bat.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bodyMat);
  head.position.set(0, 0.03, 0.21);
  bat.add(head);

  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 5), bodyMat);
    leg.rotation.x = Math.PI / 2;
    leg.position.set(side * 0.045, 0.0, -0.22);
    bat.add(leg);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.095, 5), bodyMat);
    ear.position.set(side * 0.045, 0.11, 0.20);
    ear.rotation.z = -side * 0.25;
    bat.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeMat);
    eye.position.set(side * 0.04, 0.048, 0.28);
    bat.add(eye);
  });

  const wingGeo = createBatWingGeometry();

  const rightPivot = new THREE.Group();
  rightPivot.position.set(0.075, 0.02, 0.02);
  rightPivot.add(new THREE.Mesh(wingGeo, wingMat));
  bat.add(rightPivot);

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-0.075, 0.02, 0.02);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;
  leftPivot.add(leftWing);
  bat.add(leftPivot);

  bat.scale.setScalar(scale);
  bat.userData.leftPivot = leftPivot;
  bat.userData.rightPivot = rightPivot;
  return bat;
}

export class KalongSystem {
  constructor(scene, extraRoostPositions = []) {
    this.group = new THREE.Group();
    this.group.name = 'Kawanan_Kalong_Soppeng';
    this.bats = [];
    this.isNight = false;
    this.flightBlend = 0.0;

    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x241c1a });
    const wingMat = new THREE.MeshLambertMaterial({
      color: 0x332724,
      side: THREE.DoubleSide
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffc65c });

    const specs = [
      {
        roost: new THREE.Vector3(-9.1, 3.25, 5.45),
        cx: 0.0, cz: 0.0, rx: 13.5, rz: 12.8, yBase: 12.6, yAmp: 1.2, speed: 0.36, phase: 0.0, flap: 9.4, scale: 1.08, fig8: false
      },
      {
        roost: new THREE.Vector3(-9.7, 3.60, 2.05),
        cx: 0.5, cz: 0.2, rx: 15.0, rz: 11.8, yBase: 15.2, yAmp: 1.1, speed: -0.31, phase: 1.1, flap: 8.8, scale: 0.98, fig8: false
      },
      {
        roost: new THREE.Vector3(-9.9, 3.45, -1.35),
        cx: -11.5, cz: -1.5, rx: 3.0, rz: 7.5, yBase: 10.0, yAmp: 1.1, speed: 0.42, phase: 2.2, flap: 10.2, scale: 0.95, fig8: true
      },
      {
        roost: new THREE.Vector3(-9.5, 3.30, -4.75),
        cx: 11.6, cz: -1.5, rx: 3.0, rz: 7.5, yBase: 10.5, yAmp: 1.2, speed: -0.39, phase: 3.4, flap: 9.8, scale: 1.02, fig8: true
      },
      {
        roost: new THREE.Vector3(13.3, 3.15, -7.95),
        cx: 1.0, cz: 1.0, rx: 9.5, rz: 9.0, yBase: 19.6, yAmp: 0.85, speed: 0.33, phase: 4.5, flap: 9.0, scale: 1.12, fig8: false
      },
      {
        roost: new THREE.Vector3(14.7, 3.05, -4.25),
        cx: 0.0, cz: 11.2, rx: 8.5, rz: 2.6, yBase: 8.2, yAmp: 0.85, speed: 0.46, phase: 5.3, flap: 10.6, scale: 0.92, fig8: true
      }
    ].slice(0, MAX_BATS);

    extraRoostPositions.forEach((roostVec, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      specs.push({
        roost: roostVec.clone(),
        cx: roostVec.x * 0.45,
        cz: 26.0 + (idx % 3) * 3.5,
        rx: 9.0 + (idx % 4) * 2.2,
        rz: 7.5 + (idx % 3) * 1.8,
        yBase: 8.8 + (idx % 4) * 1.6,
        yAmp: 1.0,
        speed: dir * (0.32 + (idx % 3) * 0.05),
        phase: idx * 0.95 + 0.4,
        flap: 9.0 + (idx % 4) * 0.4,
        scale: 0.92 + (idx % 3) * 0.08,
        fig8: idx % 2 === 1
      });
    });

    specs.forEach((spec, idx) => {
      const mesh = createSingleBatMesh(bodyMat, wingMat, eyeMat, spec.scale);
      mesh.name = `Kalong_Watansoppeng_${idx + 1}`;
      mesh.position.copy(spec.roost);
      this.group.add(mesh);

      this.bats.push({
        mesh,
        spec,
        flightPos: new THREE.Vector3(),
        nextFlightPos: new THREE.Vector3(),
        curPos: new THREE.Vector3().copy(spec.roost),
        roostQuat: new THREE.Quaternion(),
        flyQuat: new THREE.Quaternion(),
        dummy: new THREE.Object3D()
      });
    });

    scene.add(this.group);
  }

  setDuskMode(isNight) {
    this.isNight = isNight;
  }

  computeFlightPosition(spec, t, outVec) {
    const a = t * spec.speed + spec.phase;
    const x = spec.cx + Math.cos(a) * spec.rx;
    const z = spec.fig8
      ? spec.cz + Math.sin(a * 2.0) * (spec.rz * 0.65)
      : spec.cz + Math.sin(a) * spec.rz;
    const y = spec.yBase + Math.sin(a * 1.7 + spec.phase) * spec.yAmp;
    outVec.set(x, y, z);
    return enforceRoofAndBuildingBarrier(outVec);
  }

  update(delta, elapsed) {
    const targetBlend = this.isNight ? 1.0 : 0.0;
    const transitionSpeed = 0.55;
    if (this.flightBlend < targetBlend) {
      this.flightBlend = Math.min(targetBlend, this.flightBlend + delta * transitionSpeed);
    } else if (this.flightBlend > targetBlend) {
      this.flightBlend = Math.max(targetBlend, this.flightBlend - delta * transitionSpeed);
    }

    for (let i = 0; i < this.bats.length; i++) {
      const item = this.bats[i];
      const { mesh, spec, flightPos, nextFlightPos, curPos, dummy } = item;

      const stagger = (i % 6) * 0.07;
      const localBlend = THREE.MathUtils.clamp((this.flightBlend - stagger) / (1.0 - stagger * 0.8), 0, 1);
      const smooth = localBlend * localBlend * (3 - 2 * localBlend);

      const sway = Math.sin(elapsed * 1.15 + spec.phase) * 0.045;
      dummy.position.copy(spec.roost);
      dummy.rotation.set(Math.PI / 2 + sway, spec.phase * 1.3, sway * 0.8);
      item.roostQuat.copy(dummy.quaternion);

      if (smooth <= 0.001) {
        mesh.position.copy(spec.roost);
        mesh.quaternion.copy(item.roostQuat);
        mesh.userData.rightPivot.rotation.set(0, -0.35, -1.32);
        mesh.userData.leftPivot.rotation.set(0, 0.35, 1.32);
        continue;
      }

      this.computeFlightPosition(spec, elapsed, flightPos);
      this.computeFlightPosition(spec, elapsed + 0.06, nextFlightPos);

      curPos.lerpVectors(spec.roost, flightPos, smooth);
      if (smooth > 0.15) enforceRoofAndBuildingBarrier(curPos);

      dummy.position.copy(curPos);
      dummy.lookAt(nextFlightPos);
      item.flyQuat.copy(dummy.quaternion);

      mesh.position.copy(curPos);
      mesh.quaternion.slerpQuaternions(item.roostQuat, item.flyQuat, smooth);

      const flapAngle = Math.sin(elapsed * spec.flap + spec.phase) * 0.74 + 0.12;
      const rightZ = THREE.MathUtils.lerp(-1.32, flapAngle, smooth);
      const leftZ = THREE.MathUtils.lerp(1.32, -flapAngle, smooth);
      const foldY = THREE.MathUtils.lerp(-0.35, 0.0, smooth);

      mesh.userData.rightPivot.rotation.set(0, foldY, rightZ);
      mesh.userData.leftPivot.rotation.set(0, -foldY, leftZ);
      mesh.position.y -= Math.sin(elapsed * spec.flap + spec.phase) * 0.07 * smooth;
    }
  }
}
