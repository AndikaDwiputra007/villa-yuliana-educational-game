import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function mergeGroupByMaterial(container, outRoot) {
  const buckets = new Map();
  container.updateMatrixWorld(true);

  container.traverse((child) => {
    if (!child.isMesh || !child.visible || child.isInstancedMesh) return;
    if (Array.isArray(child.material)) return;
    const mat = child.material;
    if (!mat || !child.geometry || !child.geometry.attributes.position) return;

    const key = `${mat.uuid}_cs_${child.castShadow ? 1 : 0}`;
    if (!buckets.has(key)) {
      buckets.set(key, { material: mat, geos: [], castShadow: child.castShadow, receiveShadow: child.receiveShadow });
    }

    let g = child.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(child.matrixWorld);

    const count = g.attributes.position.count;
    const normG = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const nrm = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);

    const sp = g.attributes.position;
    if (!g.attributes.normal) g.computeVertexNormals();
    const sn = g.attributes.normal;
    const su = g.attributes.uv;

    for (let i = 0; i < count; i++) {
      pos[i * 3] = sp.getX(i); pos[i * 3 + 1] = sp.getY(i); pos[i * 3 + 2] = sp.getZ(i);
      nrm[i * 3] = sn.getX(i); nrm[i * 3 + 1] = sn.getY(i); nrm[i * 3 + 2] = sn.getZ(i);
      if (su) { uvs[i * 2] = su.getX(i); uvs[i * 2 + 1] = su.getY(i); }
    }
    normG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    normG.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    normG.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.dispose();

    const b = buckets.get(key);
    b.geos.push(normG);
    b.castShadow = b.castShadow || child.castShadow;
    b.receiveShadow = b.receiveShadow || child.receiveShadow;
  });

  const merged = new THREE.Group();
  merged.name = 'Watansoppeng_City_Merged';
  for (const b of buckets.values()) {
    if (!b.geos.length) continue;
    try {
      const mg = mergeGeometries(b.geos, false);
      b.geos.forEach((g) => g.dispose());
      if (!mg) continue;
      const m = new THREE.Mesh(mg, b.material);
      m.castShadow = b.castShadow;
      m.receiveShadow = b.receiveShadow;
      merged.add(m);
    } catch (_) {
      b.geos.forEach((g) => g.dispose());
    }
  }
  outRoot.add(merged);

  container.traverse((c) => {
    if (c.isMesh && c.geometry) c.geometry.dispose();
  });
}

export class WatansoppengEnvironment {
  constructor(scene, colliders) {
    this.root = new THREE.Group();
    this.root.name = 'Kawasan_Kota_Watansoppeng';
    this.isNight = false;

    const batch = new THREE.Group();

    const M = {
      asphalt: new THREE.MeshLambertMaterial({ color: 0x2d2d30 }),
      roadMark: new THREE.MeshLambertMaterial({ color: 0xeae5d5 }),
      sidewalk: new THREE.MeshLambertMaterial({ color: 0x9c988e }),
      curbRed: new THREE.MeshLambertMaterial({ color: 0x8f241c }),
      parkGrass: new THREE.MeshLambertMaterial({ color: 0x25591c }),
      parkPath: new THREE.MeshLambertMaterial({ color: 0xb8a88a }),
      wallCream: new THREE.MeshLambertMaterial({ color: 0xe6dfd0 }),
      wallWarm: new THREE.MeshLambertMaterial({ color: 0xdfd3bc }),
      tosca: new THREE.MeshLambertMaterial({ color: 0x0a6b61 }),
      toscaDark: new THREE.MeshLambertMaterial({ color: 0x074b44 }),
      roofDark: new THREE.MeshLambertMaterial({ color: 0x2b211c }),
      roofRed: new THREE.MeshLambertMaterial({ color: 0x7c2a1e }),
      wood: new THREE.MeshLambertMaterial({ color: 0x5c381c }),
      gold: new THREE.MeshLambertMaterial({ color: 0xd9ad4b }),
      stone: new THREE.MeshLambertMaterial({ color: 0x777670 }),
      windowGlow: new THREE.MeshLambertMaterial({
        color: 0x2b4b5c,
        emissive: 0xffc86b,
        emissiveIntensity: 0.0
      }),
      trunk: new THREE.MeshLambertMaterial({ color: 0x3b2618 }),
      glodokanLeaf: new THREE.MeshLambertMaterial({ color: 0xffffff }),
      shadeLeaf: new THREE.MeshLambertMaterial({ color: 0xffffff })
    };
    this.windowGlowMat = M.windowGlow;

    const addB = (x0, x1, y0, y1, z0, z1, mat, isCollider = false, castShadow = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      m.castShadow = castShadow;
      m.receiveShadow = true;
      batch.add(m);
      if (isCollider) {
        colliders.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
      }
      return m;
    };

    const addRoofPyramid = (cx, yBase, cz, rx, h, rz, mat, sides = 4) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(1.0, h, sides), mat);
      m.position.set(cx, yBase + h / 2, cz);
      m.scale.set(rx * Math.SQRT2, 1, rz * Math.SQRT2);
      if (sides === 4) m.rotation.y = Math.PI / 4;
      m.castShadow = true;
      m.receiveShadow = true;
      batch.add(m);
    };

    addB(-58, 58, -0.06, 0.01, 14.4, 20.6, M.asphalt);
    addB(-58, 58, -0.04, 0.06, 13.6, 14.4, M.sidewalk);
    addB(-58, 58, -0.04, 0.06, 20.6, 21.5, M.sidewalk);
    for (let mx = -54; mx <= 54; mx += 4.6) {
      addB(mx, mx + 2.2, 0.012, 0.022, 17.42, 17.58, M.roadMark);
    }

    addB(-20.5, -15.2, -0.06, 0.005, -24.0, 44.0, M.asphalt);
    addB(16.2, 21.4, -0.06, 0.005, -24.0, 44.0, M.asphalt);
    addB(-20.5, 21.4, -0.06, 0.005, -20.0, -15.2, M.asphalt);

    addB(-14.6, 15.6, -0.04, 0.05, 21.5, 39.0, M.parkGrass);
    addB(-1.8, 1.8, 0.02, 0.08, 21.5, 39.0, M.parkPath);
    addB(-14.6, 15.6, 0.02, 0.08, 28.4, 31.6, M.parkPath);
    addB(-5.2, 5.2, 0.02, 0.09, 25.4, 34.6, M.parkPath);

    const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.35, 0.56, 16), M.stone);
    basinOuter.position.set(0, 0.28, 30.0);
    const basinRim = new THREE.Mesh(new THREE.CylinderGeometry(3.28, 3.28, 0.10, 16), M.curbRed);
    basinRim.position.set(0, 0.58, 30.0);
    const basinPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.45, 12), M.wallCream);
    basinPillar.position.set(0, 0.72, 30.0);
    const basinBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.42, 0.28, 12), M.tosca);
    basinBowl.position.set(0, 1.48, 30.0);
    [basinOuter, basinRim, basinPillar, basinBowl].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      batch.add(m);
    });
    colliders.push(new THREE.Box3(new THREE.Vector3(-3.2, 0, 26.8), new THREE.Vector3(3.2, 1.5, 33.2)));

    const addGazebo = (gx, gz) => {
      addB(gx - 1.9, gx + 1.9, 0.05, 0.24, gz - 1.9, gz + 1.9, M.stone, false, true);
      for (const sx of [-1.6, 1.6]) {
        for (const sz of [-1.6, 1.6]) {
          addB(gx + sx - 0.10, gx + sx + 0.10, 0.24, 2.75, gz + sz - 0.10, gz + sz + 0.10, M.tosca, true, true);
        }
      }
      addB(gx - 1.75, gx + 1.75, 2.65, 2.82, gz - 1.75, gz + 1.75, M.toscaDark, false, true);
      addRoofPyramid(gx, 2.82, gz, 2.25, 1.45, 2.25, M.roofDark, 4);
      addB(gx - 1.15, gx + 1.15, 0.24, 0.62, gz - 1.25, gz - 0.85, M.wood, false, true);
      addB(gx - 1.15, gx + 1.15, 0.24, 0.62, gz + 0.85, gz + 1.25, M.wood, false, true);
    };
    addGazebo(-8.8, 33.8);
    addGazebo(8.4, 33.8);

    [[-4.8, 26.8], [4.8, 26.8], [-4.8, 33.2], [4.8, 33.2]].forEach(([bx, bz]) => {
      addB(bx - 0.85, bx + 0.85, 0.42, 0.50, bz - 0.24, bz + 0.24, M.wood, false, true);
      addB(bx - 0.72, bx - 0.60, 0.06, 0.44, bz - 0.20, bz + 0.20, M.toscaDark, false, true);
      addB(bx + 0.60, bx + 0.72, 0.06, 0.44, bz - 0.20, bz + 0.20, M.toscaDark, false, true);
    });

    const addIndisBuilding = (cx, cz, w, d, h1, h2, roofMat = M.roofDark, rotY = 0) => {
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      const totalH = h1 + h2;

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.45, d + 0.6), M.stone);
      plinth.position.y = 0.225;
      g.add(plinth);

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), M.wallCream);
      body.position.y = 0.45 + totalH / 2;
      body.receiveShadow = true;
      g.add(body);

      if (h2 > 0) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.18, d + 0.25), M.wallWarm);
        belt.position.y = 0.45 + h1;
        g.add(belt);
      }
      const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.18, d + 0.9), M.tosca);
      eaves.position.y = 0.45 + totalH;
      g.add(eaves);

      const verandaFloor = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.35, 2.2), M.stone);
      verandaFloor.position.set(0, 0.175, d / 2 + 1.0);
      g.add(verandaFloor);
      const verandaRoof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.16, 2.4), M.toscaDark);
      verandaRoof.position.set(0, 0.45 + h1, d / 2 + 1.1);
      g.add(verandaRoof);
      for (const px of [-w * 0.38, -w * 0.13, w * 0.13, w * 0.38]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, h1, 0.22), M.tosca);
        col.position.set(px, 0.45 + h1 / 2, d / 2 + 1.95);
        g.add(col);
      }

      const floors = h2 > 0 ? [0.45 + h1 * 0.52, 0.45 + h1 + h2 * 0.50] : [0.45 + h1 * 0.52];
      floors.forEach((fy) => {
        for (const wx of [-w * 0.32, 0, w * 0.32]) {
          const fr = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.55, 0.12), M.tosca);
          fr.position.set(wx, fy, d / 2 + 0.04);
          g.add(fr);
          const gl = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.30, 0.14), M.windowGlow);
          gl.position.set(wx, fy, d / 2 + 0.05);
          g.add(gl);
        }
      });

      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.8, 4), roofMat);
      roof.position.y = 0.45 + totalH + 1.4;
      roof.scale.set((w * 0.58) * Math.SQRT2, 1, (d * 0.58) * Math.SQRT2);
      roof.rotation.y = Math.PI / 4;
      g.add(roof);

      g.traverse((ch) => { if (ch.isMesh) { ch.castShadow = true; ch.receiveShadow = true; } });
      batch.add(g);
      const isRot90 = Math.abs(Math.sin(rotY)) > 0.5;
      const hx = (isRot90 ? d : w) / 2;
      const hz = (isRot90 ? w : d) / 2;
      colliders.push(
        new THREE.Box3(new THREE.Vector3(cx - hx, 0, cz - hz), new THREE.Vector3(cx + hx, totalH + 0.5, cz + hz))
      );
    };

    const addBugisStiltHouse = (cx, cz, w, d, rotY = 0) => {
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;

      for (const sx of [-w * 0.42, 0, w * 0.42]) {
        for (const sz of [-d * 0.40, 0, d * 0.40]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.75, 0.24), M.wood);
          post.position.set(sx, 0.875, sz);
          g.add(post);
        }
      }
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.85, d), M.wallWarm);
      body.position.y = 1.75 + 1.425;
      g.add(body);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.22, d + 0.25), M.wood);
      trim.position.y = 1.80;
      g.add(trim);
      for (const wx of [-w * 0.28, w * 0.28]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.14), M.windowGlow);
        win.position.set(wx, 3.25, d / 2 + 0.03);
        g.add(win);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.5, 4), M.roofRed);
      roof.position.y = 4.60 + 1.25;
      roof.scale.set((w * 0.60) * Math.SQRT2, 1, (d * 0.60) * Math.SQRT2);
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      g.traverse((ch) => { if (ch.isMesh) { ch.castShadow = true; ch.receiveShadow = true; } });

      batch.add(g);
      const isRot90 = Math.abs(Math.sin(rotY)) > 0.5;
      const hx = (isRot90 ? d : w) / 2;
      const hz = (isRot90 ? w : d) / 2;
      colliders.push(
        new THREE.Box3(new THREE.Vector3(cx - hx, 0, cz - hz), new THREE.Vector3(cx + hx, 4.6, cz + hz))
      );
    };

    addIndisBuilding(29.5, 29.5, 12.0, 9.0, 3.4, 2.8, M.roofDark, Math.PI);
    addBugisStiltHouse(29.5, 2.5, 9.0, 7.2, -Math.PI / 2);
    addIndisBuilding(29.5, -10.5, 10.0, 7.6, 3.3, 0, M.roofRed, -Math.PI / 2);

    {
      const mx = -28.0, mz = 29.5;
      addB(mx - 6.8, mx + 6.8, 0.0, 0.55, mz - 5.8, mz + 5.8, M.stone, false, true);
      addB(mx - 6.2, mx + 6.2, 0.55, 5.4, mz - 5.2, mz + 5.2, M.wallCream, true, true);
      addB(mx - 6.5, mx + 6.5, 5.3, 5.65, mz - 5.5, mz + 5.5, M.tosca, false, true);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(3.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.tosca);
      dome.position.set(mx, 5.65, mz);
      dome.castShadow = true;
      dome.receiveShadow = true;
      batch.add(dome);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.3, 8), M.gold);
      finial.position.set(mx, 9.75, mz);
      finial.castShadow = true;
      batch.add(finial);
      addB(mx + 4.8, mx + 6.4, 0.55, 11.2, mz - 5.6, mz - 4.0, M.wallCream, true, true);
      const minDome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.gold);
      minDome.position.set(mx + 5.6, 11.2, mz - 4.8);
      minDome.castShadow = true;
      minDome.receiveShadow = true;
      batch.add(minDome);
      for (const wx of [-3.6, 0, 3.6]) {
        addB(mx + wx - 0.75, mx + wx + 0.75, 1.8, 4.2, mz - 5.32, mz - 5.18, M.windowGlow);
      }
    }

    addIndisBuilding(-29.0, 4.0, 9.6, 7.6, 3.3, 2.5, M.roofDark, Math.PI / 2);
    addBugisStiltHouse(-29.0, -9.5, 8.6, 7.0, Math.PI / 2);
    addBugisStiltHouse(-8.5, -26.5, 9.2, 6.8, 0);
    addIndisBuilding(6.5, -26.5, 10.2, 7.4, 3.2, 0, M.roofRed, 0);

    mergeGroupByMaterial(batch, this.root);

    const glodokanSites = [
      [-13.2, 23.8, 1.05],
      [-8.5, 23.8, 0.98],
      [4.8, 23.8, 1.02],
      [12.0, 23.8, 1.08],
      [-13.2, 37.6, 1.12],
      [12.5, 37.6, 1.1],
      [-23.2, 11.4, 1.05],
      [-23.2, -3.2, 1.06],
      [-23.2, -16.8, 1.1],
      [-37.8, 11.2, 1.08],
      [-37.8, 4.0, 1.12],
      [-37.8, -4.0, 1.06],
      [-37.8, -12.0, 1.1],
      [-37.8, -20.0, 1.05],
      [-38.2, 24.5, 1.08],
      [-38.2, 31.0, 1.12],
      [-38.2, 38.0, 1.06],
      [-45.0, 8.5, 1.14],
      [-45.0, -2.5, 1.1],
      [-45.0, -14.5, 1.12],
      [-45.0, 26.0, 1.1],
      [-45.0, 36.5, 1.15],
      [23.8, 11.4, 1.08],
      [23.8, 1.5, 1.04],
      [23.8, -18.5, 1.06],
      [38.8, 11.2, 1.08],
      [38.8, 3.5, 1.14],
      [38.8, -4.5, 1.08],
      [38.8, -12.5, 1.12],
      [38.8, -20.5, 1.06],
      [39.0, 24.5, 1.1],
      [39.0, 31.5, 1.14],
      [39.0, 38.5, 1.08],
      [46.0, 8.0, 1.12],
      [46.0, -3.5, 1.15],
      [46.0, -15.5, 1.1],
      [46.0, 26.5, 1.12],
      [46.0, 37.0, 1.1],
      [-17.5, -26.5, 1.1],
      [16.5, -26.5, 1.08],
      [-1.2, -26.0, 1.05],
      [-32.0, -26.0, 1.12],
      [-24.5, -26.5, 1.08],
      [24.5, -26.5, 1.1],
      [32.5, -26.0, 1.12],
      [-36.0, -34.5, 1.14],
      [-26.0, -35.0, 1.08],
      [-16.0, -34.5, 1.12],
      [-6.0, -35.5, 1.1],
      [4.5, -35.5, 1.12],
      [14.5, -34.5, 1.08],
      [24.5, -35.0, 1.14],
      [34.5, -34.5, 1.1],
      [-34.0, 41.5, 1.12],
      [-26.0, 42.0, 1.08],
      [-9.0, 42.5, 1.14],
      [0.0, 43.0, 1.1],
      [9.0, 42.5, 1.12],
      [26.5, 42.0, 1.14],
      [34.5, 41.5, 1.1],
      [-43.0, 44.5, 1.15],
      [-22.0, 47.5, 1.12],
      [-5.0, 47.5, 1.14],
      [12.0, 47.5, 1.12],
      [30.0, 47.0, 1.15],
      [43.0, 44.5, 1.12]
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.20, 3.0, 7);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, M.trunk, glodokanSites.length);
    const tierCount = 7;
    const coneGeo = new THREE.ConeGeometry(0.95, 2.05, 7);
    const foliageInst = new THREE.InstancedMesh(coneGeo, M.glodokanLeaf, glodokanSites.length * tierCount);

    const _m = new THREE.Matrix4();
    const _q = new THREE.Quaternion();
    const _p = new THREE.Vector3();
    const _s = new THREE.Vector3();
    const _e = new THREE.Euler();
    const _c = new THREE.Color();
    const glodokanPalette = [0x1c4a1d, 0x225823, 0x18421a, 0x266225];

    let fIdx = 0;
    glodokanSites.forEach(([x, z, sc], idx) => {
      _e.set(0, idx * 1.1, 0);
      _q.setFromEuler(_e);
      _p.set(x, 1.5 * sc, z);
      _s.set(sc, sc, sc);
      _m.compose(_p, _q, _s);
      trunkInst.setMatrixAt(idx, _m);

      for (let t = 0; t < tierCount; t++) {
        const frac = t / (tierCount - 1);
        const radScale = (1.18 - frac * 0.72) * sc;
        const hScale = (0.98 - frac * 0.16) * sc;
        const yPos = (2.15 + t * 1.18) * sc;
        _e.set(0, idx * 0.9 + t * 0.7, 0);
        _q.setFromEuler(_e);
        _p.set(x, yPos, z);
        _s.set(radScale, hScale, radScale);
        _m.compose(_p, _q, _s);
        foliageInst.setMatrixAt(fIdx, _m);
        _c.setHex(glodokanPalette[(idx + t) % glodokanPalette.length]);
        foliageInst.setColorAt(fIdx, _c);
        fIdx++;
      }
    });
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;
    foliageInst.castShadow = true;
    foliageInst.receiveShadow = true;
    trunkInst.instanceMatrix.needsUpdate = true;
    foliageInst.instanceMatrix.needsUpdate = true;
    foliageInst.instanceColor.needsUpdate = true;
    this.root.add(trunkInst, foliageInst);

    this.extraRoostTrees = [
      { x: -10.6, z: 25.4, sc: 1.14 },
      { x: 9.4, z: 25.4, sc: 1.16 },
      { x: -3.6, z: 36.8, sc: 1.18 },
      { x: 3.6, z: 36.8, sc: 1.15 },
      { x: -25.8, z: 11.2, sc: 1.16 },
      { x: 26.5, z: 11.2, sc: 1.16 }
    ];
    const allShadeTrees = [
      ...this.extraRoostTrees,
      { x: -42.0, z: 3.0, sc: 1.2 },
      { x: -42.0, z: -9.5, sc: 1.18 },
      { x: -42.0, z: 31.5, sc: 1.22 },
      { x: 42.5, z: 2.5, sc: 1.2 },
      { x: 42.5, z: -10.5, sc: 1.18 },
      { x: 42.5, z: 31.5, sc: 1.22 },
      { x: -29.0, z: -32.0, sc: 1.2 },
      { x: -11.0, z: -37.5, sc: 1.22 },
      { x: 10.5, z: -37.5, sc: 1.2 },
      { x: 29.5, z: -32.5, sc: 1.22 },
      { x: -30.0, z: 44.5, sc: 1.2 },
      { x: -13.5, z: 45.0, sc: 1.18 },
      { x: 4.5, z: 45.5, sc: 1.22 },
      { x: 38.0, z: 44.0, sc: 1.18 },
      { x: -38.0, z: -27.0, sc: 1.18 },
      { x: 38.5, z: -27.0, sc: 1.18 },
      { x: -48.5, z: 10.0, sc: 1.18 },
      { x: 48.5, z: 10.0, sc: 1.18 },
      { x: -48.5, z: 25.0, sc: 1.18 },
      { x: 48.5, z: 25.0, sc: 1.18 }
    ];

    const sTrunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.36, 3.6, 7), M.trunk, allShadeTrees.length);
    const sCanopyInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.15, 1), M.shadeLeaf, allShadeTrees.length * 3);
    const shadePalette = [0x1f5924, 0x296e2a, 0x194a1f];

    let scIdx = 0;
    allShadeTrees.forEach(({ x, z, sc }, idx) => {
      _q.identity();
      _p.set(x, 1.8 * sc, z);
      _s.set(sc, sc, sc);
      _m.compose(_p, _q, _s);
      sTrunkInst.setMatrixAt(idx, _m);

      [
        [0, 4.6, 0, 1.05],
        [1.05, 5.1, 0.65, 0.80],
        [-0.95, 4.9, -0.75, 0.78]
      ].forEach(([dx, dy, dz, cs], k) => {
        _p.set(x + dx * sc, dy * sc, z + dz * sc);
        _s.set(sc * cs, sc * cs * 0.78, sc * cs);
        _m.compose(_p, _q, _s);
        sCanopyInst.setMatrixAt(scIdx, _m);
        _c.setHex(shadePalette[(idx + k) % shadePalette.length]);
        sCanopyInst.setColorAt(scIdx, _c);
        scIdx++;
      });
    });
    sTrunkInst.castShadow = true;
    sTrunkInst.receiveShadow = true;
    sCanopyInst.castShadow = true;
    sCanopyInst.receiveShadow = true;
    sTrunkInst.instanceMatrix.needsUpdate = true;
    sCanopyInst.instanceMatrix.needsUpdate = true;
    sCanopyInst.instanceColor.needsUpdate = true;
    this.root.add(sTrunkInst, sCanopyInst);

    scene.add(this.root);
  }

  getExtraBatRoostPositions() {
    return this.extraRoostTrees.map(({ x, z, sc }, i) => {
      const ox = i % 2 === 0 ? 0.85 : -0.85;
      const oz = i % 3 === 0 ? 0.65 : -0.65;
      return new THREE.Vector3(x + ox * sc, 3.05 * sc, z + oz * sc);
    });
  }

  setNightMode(isNight) {
    this.isNight = isNight;
    this.windowGlowMat.emissiveIntensity = isNight ? 1.15 : 0.0;
  }

  update() {
  }
}
