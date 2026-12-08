import * as THREE from 'three';

export class CelebrationSystem {
  constructor(scene) {
    this.scene = scene;
    this.bursts = [];
    this.rings = [];
    this.beams = [];
    this.trophyGroup = null;
    this.scheduledTimers = [];
  }

  spawnParticleBurst(origin, count = 90, palette = [0xffd866, 0x3be0b8, 0xffffff], speedScale = 1.0) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = [];
    const tmpColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.72;
      const spd = (2.2 + Math.random() * 4.2) * speedScale;
      velocities.push(
        new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * spd,
          (Math.cos(phi) * 0.8 + 0.65) * spd,
          Math.sin(phi) * Math.sin(theta) * spd
        )
      );

      tmpColor.setHex(palette[i % palette.length]);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.24 * speedScale,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.bursts.push({
      points,
      geo,
      mat,
      velocities,
      age: 0,
      maxAge: 2.4
    });
  }

  spawnExpandingRing(origin, colorHex = 0xffd566, maxScale = 6.5) {
    const geo = new THREE.RingGeometry(0.42, 0.56, 40);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(origin);
    this.scene.add(mesh);

    this.rings.push({
      mesh,
      geo,
      mat,
      age: 0,
      maxAge: 1.7,
      maxScale
    });
  }

  spawnGoldenLightPillar(origin) {
    const geo = new THREE.CylinderGeometry(0.55, 0.95, 16.0, 24, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd966,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(origin.x, origin.y + 8.0, origin.z);
    this.scene.add(mesh);

    this.beams.push({
      mesh,
      geo,
      mat,
      age: 0,
      maxAge: 6.0
    });
  }

  spawnFloatingTrophy(origin) {
    if (this.trophyGroup) {
      this.scene.remove(this.trophyGroup);
    }
    const group = new THREE.Group();
    group.position.set(origin.x, origin.y + 0.55, origin.z);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffcf40,
      emissive: 0x6b4a00,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.9
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
    group.add(core);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffe484,
      transparent: true,
      opacity: 0.85
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 12, 36), haloMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 12, 36), haloMat);
    ring2.rotation.x = Math.PI / 2;
    group.add(ring1, ring2);

    this.scene.add(group);
    this.trophyGroup = group;
    this.trophyBaseY = group.position.y;
  }

  triggerSideQuestCelebration(worldPos) {
    const origin = worldPos ? worldPos.clone() : new THREE.Vector3(6.0, 2.5, -4.0);
    this.spawnParticleBurst(origin, 95, [0xffd866, 0x4be3a8, 0xffffff], 1.0);
    this.spawnExpandingRing(new THREE.Vector3(origin.x, origin.y - 0.35, origin.z), 0x5ee6b5, 5.5);

    const t1 = setTimeout(() => {
      this.spawnParticleBurst(
        new THREE.Vector3(origin.x, origin.y + 0.7, origin.z),
        65,
        [0xffe07d, 0x8ef5c8, 0xffb347],
        0.85
      );
    }, 320);
    this.scheduledTimers.push(t1);
  }

  triggerMainQuestCelebration(mejaPamerPos) {
    const origin = mejaPamerPos ? mejaPamerPos.clone() : new THREE.Vector3(6.0, 5.2, -6.9);

    this.spawnGoldenLightPillar(origin);
    this.spawnFloatingTrophy(origin);

    [0, 380, 760].forEach((delay, idx) => {
      const tm = setTimeout(() => {
        this.spawnExpandingRing(
          new THREE.Vector3(origin.x, origin.y + idx * 0.45, origin.z),
          idx % 2 === 0 ? 0xffd54f : 0x4be3a8,
          7.5 + idx * 1.5
        );
      }, delay);
      this.scheduledTimers.push(tm);
    });

    const fireworks = [
      { pos: new THREE.Vector3(origin.x, origin.y + 0.6, origin.z), delay: 0, scale: 1.15 },
      { pos: new THREE.Vector3(origin.x - 1.4, origin.y + 1.2, origin.z + 0.8), delay: 420, scale: 1.05 },
      { pos: new THREE.Vector3(origin.x + 1.4, origin.y + 1.2, origin.z - 0.8), delay: 840, scale: 1.05 },
      { pos: new THREE.Vector3(3.9, 17.8, 4.0), delay: 1150, scale: 1.65 },
      { pos: new THREE.Vector3(-2.5, 14.8, 3.0), delay: 1600, scale: 1.55 }
    ];

    fireworks.forEach((fw) => {
      const tm = setTimeout(() => {
        this.spawnParticleBurst(fw.pos, 130, [0xffd84d, 0xff9f43, 0x48e5b8, 0xffffff], fw.scale);
      }, fw.delay);
      this.scheduledTimers.push(tm);
    });
  }

  update(delta, elapsed) {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += delta;
      if (b.age >= b.maxAge) {
        this.scene.remove(b.points);
        b.geo.dispose();
        b.mat.dispose();
        this.bursts.splice(i, 1);
        continue;
      }

      const posAttr = b.geo.attributes.position;
      for (let j = 0; j < b.velocities.length; j++) {
        const v = b.velocities[j];
        v.y -= 4.8 * delta;
        v.multiplyScalar(0.985);
        posAttr.setXYZ(
          j,
          posAttr.getX(j) + v.x * delta,
          posAttr.getY(j) + v.y * delta,
          posAttr.getZ(j) + v.z * delta
        );
      }
      posAttr.needsUpdate = true;
      b.mat.opacity = Math.max(0, 1.0 - b.age / b.maxAge);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += delta;
      if (r.age >= r.maxAge) {
        this.scene.remove(r.mesh);
        r.geo.dispose();
        r.mat.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.age / r.maxAge;
      const sc = 1.0 + p * r.maxScale;
      r.mesh.scale.set(sc, sc, sc);
      r.mesh.position.y += delta * 0.7;
      r.mat.opacity = (1.0 - p) * 0.85;
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const bm = this.beams[i];
      bm.age += delta;
      if (bm.age >= bm.maxAge) {
        this.scene.remove(bm.mesh);
        bm.geo.dispose();
        bm.mat.dispose();
        this.beams.splice(i, 1);
        continue;
      }
      const p = bm.age / bm.maxAge;
      bm.mesh.rotation.y += delta * 1.4;
      const pulse = 1.0 + Math.sin(elapsed * 5.0) * 0.08;
      bm.mesh.scale.set(pulse, 1.0, pulse);
      bm.mat.opacity = p < 0.2 ? (p / 0.2) * 0.42 : (1.0 - (p - 0.2) / 0.8) * 0.42;
    }

    if (this.trophyGroup) {
      this.trophyGroup.rotation.y += delta * 1.4;
      this.trophyGroup.children[1].rotation.z += delta * 1.8;
      this.trophyGroup.children[2].rotation.y -= delta * 1.5;
      this.trophyGroup.position.y = this.trophyBaseY + Math.sin(elapsed * 2.6) * 0.09;
    }
  }
}
