import * as THREE from 'three';

function createGlowSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0.0, 'rgba(255, 244, 195, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 200, 100, 0.52)');
  g.addColorStop(0.75, 'rgba(255, 165, 65, 0.14)');
  g.addColorStop(1.0, 'rgba(255, 150, 40, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class StreetLampSystem {
  constructor(scene, colliders = null) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'Lampu_Kota_Watansoppeng';
    this.lamps = [];
    this.isNight = false;
    this.maxActivePointLights = 3;

    const poleMat = new THREE.MeshLambertMaterial({ color: 0x182624 });
    const baseMat = new THREE.MeshLambertMaterial({ color: 0x263834 });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xd9ad4b });
    const toscaMat = new THREE.MeshLambertMaterial({ color: 0x0d5c52 });

    this.bulbMat = new THREE.MeshLambertMaterial({
      color: 0xe3dfd2,
      emissive: 0xffbc52,
      emissiveIntensity: 0.0
    });

    this.glowMat = new THREE.SpriteMaterial({
      map: createGlowSpriteTexture(),
      color: 0xffd584,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const lampSpecs = [
      { x: -13.5, z: 14.0, rotY: 0 },
      { x: -3.4, z: 14.0, rotY: 0 },
      { x: 3.4, z: 14.0, rotY: 0 },
      { x: 13.0, z: 14.0, rotY: 0 },
      { x: -25.0, z: 14.0, rotY: 0 },
      { x: 25.0, z: 14.0, rotY: 0 },
      { x: -13.5, z: 21.0, rotY: 0 },
      { x: -3.4, z: 21.0, rotY: 0 },
      { x: 3.4, z: 21.0, rotY: 0 },
      { x: 13.0, z: 21.0, rotY: 0 },
      { x: -5.8, z: 29.8, rotY: Math.PI / 2 },
      { x: 5.8, z: 29.8, rotY: Math.PI / 2 },
      { x: -14.8, z: 2.5, rotY: Math.PI / 2 },
      { x: -14.8, z: -8.5, rotY: Math.PI / 2 },
      { x: 15.6, z: 2.5, rotY: Math.PI / 2 },
      { x: 15.6, z: -8.5, rotY: Math.PI / 2 }
    ];

    const n = lampSpecs.length;
    const baseInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 0.72, 8), baseMat, n);
    const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.065, 0.10, 4.15, 8), poleMat, n);
    const ringInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8), goldMat, n * 2);
    const crossArmInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.56, 0.08, 0.08), poleMat, n);
    const braceInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.70, 0.055, 0.055), goldMat, n * 2);
    const crownInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.14, 0.42, 6), goldMat, n);
    const wingInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.54, 0.06, 0.18), goldMat, n * 2);
    const capInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.24, 0.22, 6), toscaMat, n * 2);
    const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 8), this.bulbMat, n * 2);

    baseInst.castShadow = true;
    baseInst.receiveShadow = true;
    poleInst.castShadow = true;
    poleInst.receiveShadow = true;
    crossArmInst.castShadow = true;
    capInst.castShadow = true;

    const parentObj = new THREE.Object3D();
    const localM = new THREE.Matrix4();
    const rotM = new THREE.Matrix4();
    const worldM = new THREE.Matrix4();

    lampSpecs.forEach((spec, i) => {
      parentObj.position.set(spec.x, 0, spec.z);
      parentObj.rotation.set(0, spec.rotY, 0);
      parentObj.updateMatrix();

      const setT = (inst, idx, lx, ly, lz, rz = 0) => {
        localM.makeTranslation(lx, ly, lz);
        if (rz) {
          rotM.makeRotationZ(rz);
          localM.multiply(rotM);
        }
        worldM.multiplyMatrices(parentObj.matrix, localM);
        inst.setMatrixAt(idx, worldM);
      };

      setT(baseInst, i, 0, 0.36, 0);
      setT(poleInst, i, 0, 2.75, 0);
      setT(ringInst, i * 2, 0, 0.74, 0);
      setT(ringInst, i * 2 + 1, 0, 4.42, 0);
      setT(crossArmInst, i, 0, 4.42, 0);
      setT(braceInst, i * 2, -0.34, 4.18, 0, 0.65);
      setT(braceInst, i * 2 + 1, 0.34, 4.18, 0, -0.65);

      setT(crownInst, i, 0, 5.02, 0);
      setT(wingInst, i * 2, -0.26, 4.86, 0, 0.34);
      setT(wingInst, i * 2 + 1, 0.26, 4.86, 0, -0.34);

      setT(capInst, i * 2, -0.74, 4.78, 0);
      setT(capInst, i * 2 + 1, 0.74, 4.78, 0);
      setT(bulbInst, i * 2, -0.74, 4.54, 0);
      setT(bulbInst, i * 2 + 1, 0.74, 4.54, 0);

      const centerWorld = new THREE.Vector3(spec.x, 4.54, spec.z);
      const bLeft = new THREE.Vector3(-0.74, 4.54, 0).applyMatrix4(parentObj.matrix);
      const bRight = new THREE.Vector3(0.74, 4.54, 0).applyMatrix4(parentObj.matrix);

      const haloL = new THREE.Sprite(this.glowMat);
      haloL.position.copy(bLeft);
      haloL.scale.set(2.1, 2.1, 1.0);
      haloL.visible = false;

      const haloR = new THREE.Sprite(this.glowMat);
      haloR.position.copy(bRight);
      haloR.scale.set(2.1, 2.1, 1.0);
      haloR.visible = false;

      this.group.add(haloL, haloR);

      this.lamps.push({ halos: [haloL, haloR], center: centerWorld, lightPos: new THREE.Vector3(spec.x, 4.35, spec.z), distSq: 0 });
    });

    this.lightPool = [];
    for (let k = 0; k < this.maxActivePointLights; k++) {
      const pl = new THREE.PointLight(0xffcb78, 0.0, 22, 1.35);
      pl.castShadow = false;
      this.group.add(pl);
      this.lightPool.push(pl);
    }

    [baseInst, poleInst, ringInst, crossArmInst, braceInst, crownInst, wingInst, capInst, bulbInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      this.group.add(inst);
    });

    scene.add(this.group);
  }

  setNightMode(isNight) {
    this.isNight = isNight;
    this.bulbMat.color.setHex(isNight ? 0xfff5cf : 0xdad5c5);
    this.bulbMat.emissiveIntensity = isNight ? 2.6 : 0.0;

    for (const lamp of this.lamps) {
      lamp.halos.forEach((h) => (h.visible = isNight));
    }
    if (!isNight) {
      for (const pl of this.lightPool) {
        pl.intensity = 0.0;
      }
    }
  }

  updateByDistance(cameraPos, renderDistance) {
    if (!this.isNight) return;
    const maxDistSq = Math.pow(renderDistance + 4, 2);

    for (const lamp of this.lamps) {
      lamp.distSq = lamp.center.distanceToSquared(cameraPos);
      const vis = lamp.distSq <= maxDistSq;
      lamp.halos.forEach((h) => (h.visible = vis));
    }

    const sorted = [...this.lamps].sort((a, b) => a.distSq - b.distSq);
    for (let i = 0; i < this.lightPool.length; i++) {
      const pl = this.lightPool[i];
      const lamp = sorted[i];
      if (lamp && lamp.distSq <= maxDistSq) {
        pl.position.copy(lamp.lightPos);
        pl.intensity = 3.2;
      } else {
        pl.intensity = 0.0;
      }
    }
  }
}
