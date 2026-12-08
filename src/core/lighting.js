import * as THREE from 'three';

function createMoonSurfaceTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(54, 54, 6, 64, 64, 64);
  grad.addColorStop(0, '#fffdf2');
  grad.addColorStop(0.7, '#ece6cf');
  grad.addColorStop(1, '#cfc8b0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  [
    [38, 43, 11, 0.14], [78, 36, 9, 0.12], [67, 74, 14, 0.16],
    [93, 76, 8, 0.11], [34, 87, 9, 0.12], [58, 27, 6, 0.10]
  ].forEach(([x, y, r, a]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(115, 118, 130, ${a})`;
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonHaloTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 63);
  g.addColorStop(0.0, 'rgba(235, 245, 255, 0.90)');
  g.addColorStop(0.32, 'rgba(180, 212, 255, 0.42)');
  g.addColorStop(0.68, 'rgba(120, 168, 245, 0.12)');
  g.addColorStop(1.0, 'rgba(90, 140, 220, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class LightingSystem {
  constructor(scene, skyMaterial) {
    this.scene = scene;
    this.skyMaterial = skyMaterial;
    this.isDuskMode = false;

    this.hemiLight = new THREE.HemisphereLight(0xe4f3ff, 0x526348, 0.92);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.55);
    this.sunLight.position.set(-36, 72, 58);
    this.sunLight.target.position.set(0, 0, 5);
    scene.add(this.sunLight.target);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 175;
    this.sunLight.shadow.camera.left = -68;
    this.sunLight.shadow.camera.right = 68;
    this.sunLight.shadow.camera.top = 62;
    this.sunLight.shadow.camera.bottom = -52;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    scene.add(this.sunLight);

    this.interiorLight = new THREE.PointLight(0xffd28c, 0.0, 18, 1.35);
    this.interiorLight.position.set(0.0, 3.6, -1.2);
    this.interiorLight.castShadow = false;
    scene.add(this.interiorLight);
    this._inBuilding = false;

    this.moonDirection = new THREE.Vector3(0.42, 0.56, -0.71).normalize();
    this.nightSkyGroup = new THREE.Group();
    this.nightSkyGroup.name = 'Bulan_dan_Bintang_Malam';
    this.nightSkyGroup.visible = false;

    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 16, 16),
      new THREE.MeshBasicMaterial({ map: createMoonSurfaceTexture(), fog: false })
    );
    moonMesh.name = 'Bulan_Purnama';

    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createMoonHaloTexture(),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      })
    );
    moonHalo.scale.set(25, 25, 1);

    this.moonAnchor = new THREE.Group();
    this.moonAnchor.add(moonMesh, moonHalo);
    this.nightSkyGroup.add(this.moonAnchor);

    const starCount = 100;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 90;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) + 8;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xeaf2ff,
      size: 0.65,
      transparent: true,
      opacity: 0.75,
      fog: false
    });
    this.nightSkyGroup.add(new THREE.Points(starGeo, starMat));

    scene.add(this.nightSkyGroup);
    this.updateMoonDistance(150);
  }

  updateMoonDistance(cameraFar = 150) {
    const dist = Math.max(Math.min(cameraFar * 0.72, 95), 62);
    this.moonAnchor.position.set(
      this.moonDirection.x * dist,
      this.moonDirection.y * dist,
      this.moonDirection.z * dist
    );
  }

  updateInteriorLightsByPosition(camPos) {
    const inBuilding =
      camPos.x >= -6.2 && camPos.x <= 6.2 &&
      camPos.z <= 4.2 && camPos.z >= -6.2 &&
      camPos.y <= 8.2;

    this._inBuilding = inBuilding;
    if (!inBuilding) {
      this.interiorLight.intensity = 0.0;
      return;
    }

    const onFloor2 = camPos.y >= 4.2;
    if (onFloor2) {
      this.interiorLight.position.set(0.0, 6.8, -1.8);
    } else {
      this.interiorLight.position.set(0.0, 3.6, -1.2);
    }
    this.interiorLight.intensity = this.isDuskMode ? 2.6 : 1.8;
  }

  toggleAtmosphere() {
    this.isDuskMode = !this.isDuskMode;
    if (this.isDuskMode) {
      this.sunLight.position.set(46, 72, -52);
      this.sunLight.intensity = 1.15;
      this.sunLight.color.setHex(0xcce2ff);

      this.hemiLight.color.setHex(0xa8d0ff);
      this.hemiLight.groundColor.setHex(0x3a5268);
      this.hemiLight.intensity = 0.88;

      this.scene.fog.color.setHex(0x3b6399);
      this.skyMaterial.uniforms.uTopColor.value.setHex(0x214a8a);
      this.skyMaterial.uniforms.uHorizonColor.value.setHex(0x5c8fd1);
      this.skyMaterial.uniforms.uBottomColor.value.setHex(0x2d4d78);

      this.nightSkyGroup.visible = true;
      if (this._inBuilding) this.interiorLight.intensity = 2.6;
      return 'Mode Malam Terang Bulan (Kalong Aktif & Lampu Menyala)';
    } else {
      this.sunLight.position.set(-36, 72, 58);
      this.sunLight.intensity = 1.55;
      this.sunLight.color.setHex(0xfff4d6);

      this.hemiLight.color.setHex(0xe4f3ff);
      this.hemiLight.groundColor.setHex(0x526348);
      this.hemiLight.intensity = 0.92;

      this.scene.fog.color.setHex(0xcde2ff);
      this.skyMaterial.uniforms.uTopColor.value.setHex(0x3a7bd5);
      this.skyMaterial.uniforms.uHorizonColor.value.setHex(0xdbeeff);
      this.skyMaterial.uniforms.uBottomColor.value.setHex(0x7fa37c);

      this.nightSkyGroup.visible = false;
      if (this._inBuilding) this.interiorLight.intensity = 1.8;
      return 'Mode Siang Cerah (Kalong Tidur di Pohon)';
    }
  }
}
