import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createHeritageTextures,
  createInfoBoardTexture,
  createWallPaintingTexture
} from './proceduralTextures.js';
import { createFlame, createSilkCloth } from './customShaders.js';
import {
  createItem,
  createPedestal,
  createGuestBookTable,
  createTorchStand,
  makeGlow,
  makeDoorSign
} from './propsBuilder.js';
import { ITEMS, ITEM_ORDER, ROOMS, PARTS } from '../data/culturalData.js';

export const FLOOR_L1 = 0.52;
export const CEIL_L1 = 4.21;
export const FLOOR_L2 = 4.46;
export const CEIL_L2 = 7.26;

function mergeStaticChildMeshes(container, root) {
  const buckets = new Map();
  container.updateMatrixWorld(true);

  container.traverse((child) => {
    if (!child.isMesh || !child.visible || child.isInstancedMesh) return;
    if (Array.isArray(child.material)) return;
    const mat = child.material;
    if (!mat || mat.visible === false || !child.geometry || !child.geometry.attributes.position) return;

    const key = `${mat.uuid}_c${child.castShadow ? 1 : 0}_r${child.receiveShadow ? 1 : 0}`;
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

  const mergedOut = new THREE.Group();
  mergedOut.name = 'Museum_Static_Merged';

  for (const b of buckets.values()) {
    if (!b.geos.length) continue;
    try {
      const mg = mergeGeometries(b.geos, false);
      b.geos.forEach((g) => g.dispose());
      if (!mg) continue;
      const m = new THREE.Mesh(mg, b.material);
      m.castShadow = b.castShadow;
      m.receiveShadow = b.receiveShadow;
      mergedOut.add(m);
    } catch (_) {
      b.geos.forEach((g) => g.dispose());
    }
  }

  root.add(mergedOut);
  container.traverse((c) => {
    if (c.isMesh && c.geometry) c.geometry.dispose();
  });
}

export function attachMuseumGameplay(
  scene,
  root,
  pbrAssets,
  textures,
  exteriorWallMat,
  balconyFloorMat,
  outerMainDoorParts,
  colliders,
  wallMeshes,
  doorColliders
) {
  const Z0 = FLOOR_L1;
  const ZS = CEIL_L1;
  const Z1 = FLOOR_L2;
  const ZE = CEIL_L2;

  const gameObjects = {
    items: {},
    doors: {},
    pedestals: {},
    exhibits: {},
    parts: {},
    torches: [],
    bookTable: null,
    cloth: null,
    createExhibit: null
  };

  const staticBatch = new THREE.Group();

  const extPlasterMat = exteriorWallMat
    ? exteriorWallMat.clone()
    : new THREE.MeshLambertMaterial({ color: 0xe6dfd1 });
  extPlasterMat.side = THREE.FrontSide;

  const balcSlabMat = balconyFloorMat
    ? balconyFloorMat.clone()
    : new THREE.MeshLambertMaterial({ color: 0xe8e2d5 });

  const innerWallMat = new THREE.MeshLambertMaterial({ color: 0xebe3cf });
  const tileMat = new THREE.MeshLambertMaterial({ map: textures.tileTex });
  const woodFloorMat = new THREE.MeshLambertMaterial({
    map: textures.woodPlankTex,
    fog: false
  });
  const woodCeilMat = new THREE.MeshLambertMaterial({
    map: textures.woodPlankTex,
    color: 0xd4b592,
    side: THREE.FrontSide,
    fog: false
  });
  const toscaMat = new THREE.MeshLambertMaterial({ color: 0x0a6b61 });
  const toscaDarkMat = new THREE.MeshLambertMaterial({ color: 0x074b44 });
  const treadWoodMat = pbrAssets.pbr('wood', { color: 0x7a5233, repeat: [1, 1] });
  const riserCreamMat = new THREE.MeshLambertMaterial({ color: 0xe2dbcc });
  const concStepMat = new THREE.MeshLambertMaterial({ color: 0x8d8b85 });
  const fencePostMat = new THREE.MeshLambertMaterial({ color: 0xe5dfd3 });

  const boardWoodMat = new THREE.MeshLambertMaterial({ color: 0x452610 });
  const boardTrimMat = new THREE.MeshLambertMaterial({ color: 0x331b0a });
  const boardRoofMat = new THREE.MeshLambertMaterial({ color: 0x3a1c11 });
  const boardStoneMat = new THREE.MeshLambertMaterial({ color: 0x7a766d });
  const boardBrassMat = new THREE.MeshPhongMaterial({ color: 0xd9ad4b, specular: 0xfff0b5, shininess: 60 });

  function addStaticBox(name, x0, x1, y0, y1, z0, z1, mat, isCollider = false, isWall = false, castShadow = true, receiveShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    mesh.name = name;
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.castShadow = castShadow && mat.visible !== false;
    mesh.receiveShadow = receiveShadow && mat.visible !== false;
    if (isWall) {
      root.add(mesh);
    } else {
      staticBatch.add(mesh);
    }
    if (isCollider) {
      mesh.updateMatrixWorld(true);
      colliders.push(new THREE.Box3().setFromObject(mesh));
      if (isWall) wallMeshes.push(mesh);
    }
    return mesh;
  }

  function addDynamicBox(name, x0, x1, y0, y1, z0, z1, mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    mesh.name = name;
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }

  addStaticBox('Undakan_KananDepan_1', 2.65, 5.15, 0.0, 0.22, 6.22, 6.56, concStepMat);
  addStaticBox('Undakan_KananDepan_2', 2.65, 5.15, 0.0, 0.38, 5.88, 6.22, concStepMat);
  addStaticBox('Undakan_KananSamping_1', 6.08, 6.46, 0.0, 0.22, 3.35, 4.70, concStepMat);
  addStaticBox('Undakan_KananSamping_2', 5.74, 6.08, 0.0, 0.38, 3.35, 4.70, concStepMat);
  addStaticBox('Undakan_Tengah_1', -1.15, 1.55, 0.0, 0.22, 6.22, 6.56, concStepMat);
  addStaticBox('Undakan_Tengah_2', -1.15, 1.55, 0.0, 0.38, 5.88, 6.22, concStepMat);

  addStaticBox('Kornis_Luar_Depan', -5.87, 5.87, 4.10, 4.45, 5.72, 5.97, balcSlabMat);
  addStaticBox('Kornis_Luar_Belakang', -5.87, 5.87, 4.10, 4.45, -5.97, -5.72, balcSlabMat);
  addStaticBox('Kornis_Luar_Barat', -5.87, -5.62, 4.10, 4.45, -5.72, 5.72, balcSlabMat);
  addStaticBox('Kornis_Luar_Timur', 5.62, 5.87, 4.10, 4.45, -5.72, 5.72, balcSlabMat);

  addStaticBox('Shell_L1_Front_L', -5.70, 3.28, 0.36, ZS, 3.25, 3.45, extPlasterMat, true, true);
  addStaticBox('Shell_L1_Front_R', 4.56, 5.70, 0.36, ZS, 3.25, 3.45, extPlasterMat, true, true);
  addStaticBox('Shell_L1_Front_H', 3.28, 4.56, 3.04, ZS, 3.25, 3.45, extPlasterMat);

  addStaticBox('Kusen_Main_L', 3.20, 3.30, Z0, 3.08, 3.22, 3.49, toscaMat);
  addStaticBox('Kusen_Main_R', 4.54, 4.64, Z0, 3.08, 3.22, 3.49, toscaMat);
  addStaticBox('Kusen_Main_T', 3.20, 4.64, 2.98, 3.10, 3.22, 3.49, toscaMat);
  addStaticBox('Kusen_Main_TransomBar', 3.28, 4.56, 2.66, 2.74, 3.26, 3.46, toscaMat);
  for (let tx = 3.50; tx <= 4.35; tx += 0.28) {
    addStaticBox('Kusen_Main_Mullion', tx - 0.02, tx + 0.02, 2.72, 3.00, 3.33, 3.39, toscaMat);
  }

  addStaticBox('Shell_L1_West', -5.70, -5.50, 0.36, ZS, -5.80, 3.45, extPlasterMat, true, true);
  addStaticBox('Shell_L1_East', 5.50, 5.70, 0.36, ZS, -5.80, 3.45, extPlasterMat, true, true);
  addStaticBox('Shell_L1_Back', -5.70, 5.70, 0.36, ZS, -5.80, -5.60, extPlasterMat, true, true);
  addStaticBox('Lantai_Ubin_L1', -5.58, 5.58, 0.42, Z0, -5.68, 3.42, tileMat);

  addStaticBox('Pelat_L2_Back', -5.62, 5.62, ZS, Z1, -5.70, 2.18, woodFloorMat, false, false, false, false);
  addStaticBox('Pelat_L2_FrontLeft', -5.62, 2.10, ZS, Z1, 2.18, 3.45, woodFloorMat, false, false, false, false);
  addStaticBox('Pelat_L1_Ceil_MenaraCorner', 2.08, 5.62, ZS, ZS + 0.14, 2.18, 3.45, woodCeilMat, false, false, false, false);

  addStaticBox('Plafon_L2_Back', -5.62, 5.62, ZE, ZE + 0.08, -5.70, 2.18, woodCeilMat, false, false, false, false);
  addStaticBox('Plafon_L2_FrontLeft', -5.62, 2.10, ZE, ZE + 0.08, 2.18, 3.45, woodCeilMat, false, false, false, false);

  addStaticBox('Shell_L2_Front_L', -5.70, -4.35, ZS, 7.66, 3.25, 3.45, extPlasterMat, true, true, true, false);
  addStaticBox('Shell_L2_Front_Mid', -3.00, 2.14, ZS, 7.66, 3.25, 3.45, extPlasterMat, true, true, true, false);
  addStaticBox('Shell_L2_Front_H', -4.35, -3.00, 6.95, 7.66, 3.25, 3.45, extPlasterMat, false, false, true, false);

  addStaticBox('Shell_L2_TowerReturn', 1.98, 2.16, ZS, 7.66, 2.04, 3.45, extPlasterMat, true, true, true, false);
  addStaticBox('Shell_L2_TowerBack', 1.98, 5.70, ZS, 7.66, 2.04, 2.22, extPlasterMat, true, true, true, false);

  addStaticBox('Shell_L2_West', -5.70, -5.50, ZS, 7.66, -5.80, 3.45, extPlasterMat, true, true, true, false);
  addStaticBox('Shell_L2_East', 5.50, 5.70, ZS, 7.66, -5.80, 2.22, extPlasterMat, true, true, true, false);
  addStaticBox('Shell_L2_Back', -5.70, 5.70, ZS, 7.66, -5.80, -5.60, extPlasterMat, true, true, true, false);

  const stairXBot = 1.68;
  const stairXTop = -2.82;
  const stairRun = stairXBot - stairXTop;
  const stairRise = Z1 - Z0;
  const stairZ0 = 3.66;
  const stairZ1 = 4.64;
  const stairAngle = Math.atan2(stairRise, stairRun);
  const stairDiagLen = Math.hypot(stairRun, stairRise);
  const nSteps = 18;
  const stepRun = stairRun / nSteps;
  const stepRise = stairRise / nSteps;

  for (let i = 0; i < nSteps; i++) {
    const xRight = stairXBot - i * stepRun;
    const xLeft = xRight - stepRun;
    const yPrev = Z0 + i * stepRise;
    const yTop = Z0 + (i + 1) * stepRise;

    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(stepRun + 0.03, 0.045, stairZ1 - stairZ0),
      treadWoodMat
    );
    tread.position.set((xLeft + xRight) / 2 + 0.01, yTop - 0.022, (stairZ0 + stairZ1) / 2);
    tread.castShadow = true;
    tread.receiveShadow = true;
    staticBatch.add(tread);

    const riser = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, stepRise + 0.02, stairZ1 - stairZ0 - 0.04),
      riserCreamMat
    );
    riser.position.set(xRight - 0.018, yPrev + stepRise / 2, (stairZ0 + stairZ1) / 2);
    riser.castShadow = true;
    riser.receiveShadow = true;
    staticBatch.add(riser);
  }

  const stairSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(stairDiagLen + 0.12, 0.14, stairZ1 - stairZ0 - 0.04),
    toscaDarkMat
  );
  stairSoffit.position.set((stairXBot + stairXTop) / 2, (Z0 + Z1) / 2 - 0.12, (stairZ0 + stairZ1) / 2);
  stairSoffit.rotation.z = -stairAngle;
  stairSoffit.castShadow = true;
  staticBatch.add(stairSoffit);

  [stairZ0 - 0.03, stairZ1 + 0.03].forEach((sz) => {
    const stringer = new THREE.Mesh(
      new THREE.BoxGeometry(stairDiagLen + 0.24, 0.28, 0.075),
      toscaMat
    );
    stringer.position.set((stairXBot + stairXTop) / 2, (Z0 + Z1) / 2 - 0.02, sz);
    stringer.rotation.z = -stairAngle;
    stringer.castShadow = true;
    staticBatch.add(stringer);
  });

  const railZ = stairZ1 + 0.03;
  const railH = 0.96;

  const handrail = new THREE.Mesh(new THREE.BoxGeometry(stairDiagLen + 0.26, 0.085, 0.095), toscaMat);
  handrail.position.set((stairXBot + stairXTop) / 2, (Z0 + Z1) / 2 + railH, railZ);
  handrail.rotation.z = -stairAngle;
  handrail.castShadow = true;
  staticBatch.add(handrail);

  const midRail = new THREE.Mesh(new THREE.BoxGeometry(stairDiagLen + 0.18, 0.055, 0.065), toscaDarkMat);
  midRail.position.set((stairXBot + stairXTop) / 2, (Z0 + Z1) / 2 + 0.20, railZ);
  midRail.rotation.z = -stairAngle;
  staticBatch.add(midRail);

  addStaticBox('Stair_BotPost', stairXBot - 0.02, stairXBot + 0.11, Z0, Z0 + railH + 0.18, railZ - 0.065, railZ + 0.065, toscaMat);
  addStaticBox('Stair_BotCap', stairXBot - 0.04, stairXBot + 0.13, Z0 + railH + 0.17, Z0 + railH + 0.22, railZ - 0.08, railZ + 0.08, toscaDarkMat);
  addStaticBox('Stair_TopPost', stairXTop - 0.09, stairXTop + 0.04, Z1 - 0.06, Z1 + railH + 0.10, railZ - 0.065, railZ + 0.065, toscaMat);
  addStaticBox('Stair_TopCap', stairXTop - 0.11, stairXTop + 0.06, Z1 + railH + 0.09, Z1 + railH + 0.14, railZ - 0.08, railZ + 0.08, toscaDarkMat);

  const balCount = 26;
  const stairBalInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.055, 0.78, 0.04), toscaMat, balCount);
  stairBalInst.castShadow = true;
  const _bm = new THREE.Matrix4();
  for (let i = 0; i < balCount; i++) {
    const t = (i + 0.5) / balCount;
    const bx = stairXBot - t * stairRun;
    const by = Z0 + t * stairRise + 0.56;
    _bm.makeTranslation(bx, by, railZ);
    stairBalInst.setMatrixAt(i, _bm);
  }
  stairBalInst.instanceMatrix.needsUpdate = true;
  root.add(stairBalInst);

  [-1.25, -2.65].forEach((px) => {
    const t = (stairXBot - px) / stairRun;
    const hSupport = t * stairRise - 0.12;
    addStaticBox('Stair_Col', px - 0.055, px + 0.055, Z0, Z0 + hSupport, railZ - 0.055, railZ + 0.055, toscaMat);
  });

  addStaticBox('Balkon_L2_Slab_West', -5.70, -2.85, 4.28, Z1, 3.40, 5.85, balcSlabMat);
  addStaticBox('Balkon_L2_Slab_East', 0.45, 2.15, 4.28, Z1, 3.40, 5.85, balcSlabMat);
  addStaticBox('Balkon_L2_Slab_FrontWalk', -2.85, 0.45, 4.28, Z1, 4.68, 5.85, balcSlabMat);

  addStaticBox('Guard_L2_Front_Top', -2.85, 0.49, Z1 + 0.88, Z1 + 0.96, 4.66, 4.74, toscaMat);
  addStaticBox('Guard_L2_Front_Bot', -2.85, 0.49, Z1 + 0.08, Z1 + 0.16, 4.67, 4.73, toscaMat);
  addStaticBox('Guard_L2_East_Top', 0.43, 0.51, Z1 + 0.88, Z1 + 0.96, 3.44, 4.72, toscaMat);
  addStaticBox('Guard_L2_East_Bot', 0.44, 0.50, Z1 + 0.08, Z1 + 0.16, 3.44, 4.72, toscaMat);
  addStaticBox('Guard_L2_CornerPost', 0.41, 0.53, Z1, Z1 + 1.02, 4.64, 4.76, toscaMat);

  colliders.push(
    new THREE.Box3(new THREE.Vector3(-2.85, Z1 + 0.10, 4.65), new THREE.Vector3(0.52, Z1 + 1.05, 4.74)),
    new THREE.Box3(new THREE.Vector3(0.42, Z1 + 0.10, 3.44), new THREE.Vector3(0.52, Z1 + 1.05, 4.72))
  );

  const guardBalPos = [];
  for (let gx = -2.62; gx <= 0.30; gx += 0.22) guardBalPos.push([gx, 4.70]);
  for (let gz = 3.60; gz <= 4.50; gz += 0.22) guardBalPos.push([0.47, gz]);
  const guardInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.76, 0.045), toscaMat, guardBalPos.length);
  guardBalPos.forEach(([gx, gz], idx) => {
    _bm.makeTranslation(gx, Z1 + 0.52, gz);
    guardInst.setMatrixAt(idx, _bm);
  });
  guardInst.instanceMatrix.needsUpdate = true;
  root.add(guardInst);

  addStaticBox('Sekat_Pra_Front', -5.50, -2.00, Z0, ZS, 0.30, 0.44, innerWallMat, true, true);
  addStaticBox('Sekat_Pra_EastA', -2.08, -1.92, Z0, ZS, -0.45, 0.44, innerWallMat, true, true);
  addStaticBox('Sekat_Pra_EastB', -2.08, -1.92, Z0, ZS, -5.60, -1.75, innerWallMat, true, true);
  addStaticBox('Sekat_Pra_EastH', -2.08, -1.92, 3.00, ZS, -1.75, -0.45, innerWallMat);

  addStaticBox('Sekat_Ker_Front', 2.00, 5.50, Z0, ZS, 0.30, 0.44, innerWallMat, true, true);
  addStaticBox('Sekat_Ker_WestA', 1.92, 2.08, Z0, ZS, -0.45, 0.44, innerWallMat, true, true);
  addStaticBox('Sekat_Ker_WestB', 1.92, 2.08, Z0, ZS, -5.60, -1.75, innerWallMat, true, true);
  addStaticBox('Sekat_Ker_WestH', 1.92, 2.08, 3.00, ZS, -1.75, -0.45, innerWallMat);

  addStaticBox('Sekat_Sut_L', -2.00, -0.68, Z0, ZS, -2.58, -2.42, innerWallMat, true, true);
  addStaticBox('Sekat_Sut_R', 0.68, 2.00, Z0, ZS, -2.58, -2.42, innerWallMat, true, true);
  addStaticBox('Sekat_Sut_H', -0.68, 0.68, 3.00, ZS, -2.58, -2.42, innerWallMat);

  const signPra = makeDoorSign('RUANG PRASEJARAH WALANAE', 1.85, 0.34);
  signPra.position.set(-1.90, 3.28, -1.10);
  signPra.rotation.y = Math.PI / 2;
  root.add(signPra);

  const signKer = makeDoorSign('RUANG KERAJAAN SOPPENG', 1.85, 0.34);
  signKer.position.set(1.90, 3.28, -1.10);
  signKer.rotation.y = -Math.PI / 2;
  root.add(signKer);

  const signSut = makeDoorSign('RUANG PERSUTERAAN', 1.75, 0.34);
  signSut.position.set(0.0, 3.28, -2.40);
  root.add(signSut);

  function registerDoor(doorId, animItems, colliderKeys) {
    const allMeshes = animItems.map((it) => it.mesh);
    allMeshes.forEach((m) => {
      m.userData.doorId = doorId;
      m.updateMatrixWorld(true);
    });
    gameObjects.doors[doorId] = { meshes: allMeshes, animItems, colliderKeys, isOpen: false };
  }

  const dMainLeft = addDynamicBox('Door_main_L', 3.30, 3.91, Z0, 2.66, 3.31, 3.40, toscaDarkMat);
  const dMainRight = addDynamicBox('Door_main_R', 3.93, 4.54, Z0, 2.66, 3.31, 3.40, toscaDarkMat);
  [dMainLeft, dMainRight].forEach((leaf, idx) => {
    const pTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.12), toscaMat);
    pTop.position.set(0, 0.45, 0);
    leaf.add(pTop);
    const pBot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.12), toscaMat);
    pBot.position.set(0, -0.48, 0);
    leaf.add(pBot);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.16), boardBrassMat);
    handle.position.set(idx === 0 ? 0.22 : -0.22, -0.02, 0);
    leaf.add(handle);
  });

  doorColliders.main = new THREE.Box3(
    new THREE.Vector3(3.26, Z0, 3.24),
    new THREE.Vector3(4.58, 2.75, 3.46)
  );

  const mainAnimItems = [
    { mesh: dMainLeft, axis: 'x', target: dMainLeft.position.x - 0.82 },
    { mesh: dMainRight, axis: 'x', target: dMainRight.position.x + 0.82 }
  ];
  const mainColliderKeys = ['main'];

  if (outerMainDoorParts && outerMainDoorParts.length > 0) {
    doorColliders.main_outer = new THREE.Box3(
      new THREE.Vector3(5.20, Z0, 3.46),
      new THREE.Vector3(5.58, 2.75, 4.58)
    );
    mainColliderKeys.push('main_outer');
    outerMainDoorParts.forEach(({ mesh, slideAxis, slideDelta }) => {
      mainAnimItems.push({
        mesh,
        axis: slideAxis,
        target: mesh.position[slideAxis] + slideDelta
      });
    });
  }
  registerDoor('main', mainAnimItems, mainColliderKeys);

  const dPra = addDynamicBox('Door_prasejarah', -2.05, -1.95, Z0, 2.98, -1.74, -0.46, toscaMat);
  doorColliders.prasejarah = new THREE.Box3().setFromObject(dPra);
  registerDoor('prasejarah', [{ mesh: dPra, axis: 'z', target: dPra.position.z - 1.30 }], ['prasejarah']);

  const dKer = addDynamicBox('Door_kerajaan', 1.95, 2.05, Z0, 2.98, -1.74, -0.46, toscaMat);
  doorColliders.kerajaan = new THREE.Box3().setFromObject(dKer);
  registerDoor('kerajaan', [{ mesh: dKer, axis: 'z', target: dKer.position.z - 1.30 }], ['kerajaan']);

  const dSut = addDynamicBox('Door_sutra', -0.67, 0.67, Z0, 2.98, -2.55, -2.45, toscaMat);
  doorColliders.sutra = new THREE.Box3().setFromObject(dSut);
  registerDoor('sutra', [{ mesh: dSut, axis: 'x', target: dSut.position.x + 1.36 }], ['sutra']);

  for (const [rid, room] of Object.entries(ROOMS)) {
    gameObjects.pedestals[rid] = room.pedestals.map(([px, pz]) => {
      const p = createPedestal(pbrAssets);
      p.position.set(px, Z0, pz);
      root.add(p);
      colliders.push(
        new THREE.Box3(
          new THREE.Vector3(px - 0.48, Z0, pz - 0.48),
          new THREE.Vector3(px + 0.48, Z0 + 1.55, pz + 0.48)
        )
      );
      return { x: px, z: pz, topY: Z0 + p.userData.topY, group: p };
    });
  }

  const cloth = createSilkCloth(1.5, 2.0);
  cloth.mesh.name = 'Kain_Sutra_Lipa_Sabbe';
  cloth.mesh.position.set(0.0, Z0 + 1.85, -5.50);
  root.add(cloth.mesh);
  addStaticBox('Cloth_Rod', -0.90, 0.90, Z0 + 2.85, Z0 + 2.90, -5.51, -5.45, boardWoodMat);
  gameObjects.cloth = cloth;

  gameObjects.createExhibit = (itemId, roomId, index) => {
    const ped = gameObjects.pedestals[roomId][index];
    const itemMesh = createItem(itemId, pbrAssets);
    const wrap = new THREE.Group();
    wrap.name = `Exhibit_${itemId}`;
    wrap.add(itemMesh);

    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 8, 6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    wrap.add(proxy);

    wrap.position.set(ped.x, ped.topY + 0.28, ped.z);
    wrap.scale.setScalar(1.22);
    root.add(wrap);

    const entry = { root: wrap, baseY: ped.topY + 0.28, phase: Math.random() * 6.28 };
    gameObjects.exhibits[itemId] = entry;
    return entry;
  };

  const bookTable = createGuestBookTable(pbrAssets);
  bookTable.name = 'Meja_Buku_Kuis_Budaya_Soppeng';
  bookTable.position.set(0.0, Z0, 1.80);
  root.add(bookTable);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(-0.62, Z0, 1.80 - 0.36),
      new THREE.Vector3(0.62, Z0 + 0.95, 1.80 + 0.36)
    )
  );
  gameObjects.bookTable = bookTable;

  const l2WoodMat = pbrAssets.pbr('wood', { color: 0x6b4528, repeat: [1, 1] });
  l2WoodMat.fog = false;
  const l2DarkWoodMat = pbrAssets.pbr('wood', { color: 0x452814, repeat: [1, 1] });
  l2DarkWoodMat.fog = false;
  const l2CarpetMat = new THREE.MeshLambertMaterial({ color: 0x6e1a22, fog: false });
  const l2CarpetTrimMat = new THREE.MeshLambertMaterial({ color: 0xd4a64a, fog: false });
  const l2ClothMat = new THREE.MeshLambertMaterial({ color: 0x165249, fog: false });
  const l2LampMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0, fog: false });

  addStaticBox('L2_Karpet_Lis', -2.55, 2.55, Z1 + 0.004, Z1 + 0.018, -4.50, 0.70, l2CarpetTrimMat, false, false, false, false);
  addStaticBox('L2_Karpet_Utama', -2.38, 2.38, Z1 + 0.008, Z1 + 0.023, -4.34, 0.54, l2CarpetMat, false, false, false, false);

  function addSecondFloorDisplayTable(name, cx, cz) {
    const tGroup = new THREE.Group();
    tGroup.name = name;
    tGroup.position.set(cx, Z1, cz);

    const top = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.08, 0.80), l2WoodMat);
    top.position.y = 0.84;
    top.castShadow = false;
    top.receiveShadow = false;
    tGroup.add(top);

    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.015, 0.82), l2ClothMat);
    runner.position.y = 0.885;
    runner.castShadow = false;
    runner.receiveShadow = false;
    tGroup.add(runner);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.12, 0.66), l2DarkWoodMat);
    apron.position.y = 0.74;
    apron.castShadow = false;
    apron.receiveShadow = false;
    tGroup.add(apron);

    for (const [lx, lz] of [[-0.46, -0.30], [0.46, -0.30], [-0.46, 0.30], [0.46, 0.30]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.80, 0.08), l2DarkWoodMat);
      leg.position.set(lx, 0.40, lz);
      leg.castShadow = false;
      leg.receiveShadow = false;
      tGroup.add(leg);
    }

    staticBatch.add(tGroup);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(cx - 0.56, Z1, cz - 0.39),
        new THREE.Vector3(cx + 0.56, Z1 + 0.95, cz + 0.39)
      )
    );
  }

  const bookRowMats = [0x8c2824, 0x1a5448, 0x7d5824, 0x2a3e63].map(
    (col) => new THREE.MeshLambertMaterial({ color: col, fog: false })
  );

  function addSecondFloorBookcase(name, cx, cz, faceDirX) {
    const bGroup = new THREE.Group();
    bGroup.name = name;
    bGroup.position.set(cx, Z1, cz);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.50, 2.25, 2.20), l2DarkWoodMat);
    frame.position.y = 1.125;
    frame.castShadow = false;
    frame.receiveShadow = false;
    bGroup.add(frame);

    for (let s = 0; s < 4; s++) {
      const sy = 0.38 + s * 0.48;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 2.12), l2WoodMat);
      shelf.position.y = sy;
      shelf.castShadow = false;
      shelf.receiveShadow = false;
      bGroup.add(shelf);

      const bookRow = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.30, 1.76),
        bookRowMats[(s + (faceDirX > 0 ? 0 : 2)) % bookRowMats.length]
      );
      bookRow.position.set(faceDirX * 0.13, sy + 0.17, 0);
      bookRow.castShadow = false;
      bookRow.receiveShadow = false;
      bGroup.add(bookRow);
    }

    staticBatch.add(bGroup);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(cx - 0.28, Z1, cz - 1.12),
        new THREE.Vector3(cx + 0.28, Z1 + 2.25, cz + 1.12)
      )
    );
  }

  addSecondFloorBookcase('L2_LemariArsip_Barat', -5.18, -3.40, 1);
  addSecondFloorBookcase('L2_LemariArsip_Timur', 5.18, -3.40, -1);

  function addWoodenBench(name, cx, cz, width = 1.50, rotY = 0) {
    const bench = new THREE.Group();
    bench.name = name;
    bench.position.set(cx, Z1, cz);
    bench.rotation.y = rotY;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.50), l2WoodMat);
    seat.position.y = 0.48;
    seat.castShadow = false;
    seat.receiveShadow = false;
    bench.add(seat);

    [-width * 0.40, width * 0.40].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.42), l2DarkWoodMat);
      leg.position.set(lx, 0.23, 0);
      leg.castShadow = false;
      leg.receiveShadow = false;
      bench.add(leg);
    });

    staticBatch.add(bench);
    bench.updateMatrixWorld(true);
    colliders.push(new THREE.Box3().setFromObject(bench));
  }

  addWoodenBench('L2_Bangku_Tengah', -0.65, -1.60, 1.45, 0);
  addSecondFloorDisplayTable('L2_MejaArsip_Dekoratif', 2.55, -2.90);
  addStaticBox('L2_BukuArsip_1', 2.25, 2.75, Z1 + 0.89, Z1 + 0.96, -3.10, -2.75, bookRowMats[0], false, false, false, false);
  addStaticBox('L2_BukuArsip_2', 2.30, 2.72, Z1 + 0.96, Z1 + 1.02, -3.06, -2.78, bookRowMats[2], false, false, false, false);
  addWoodenBench('L2_Bangku_Balkon', -4.95, 4.60, 1.30, Math.PI / 2);

  [
    { x: -3.2, variant: 'walanae' },
    { x: 0.0, variant: 'villa' },
    { x: 3.2, variant: 'lontara' }
  ].forEach(({ x, variant }) => {
    addStaticBox(`L2_Frame_${variant}`, x - 0.89, x + 0.89, Z1 + 1.05, Z1 + 2.39, -5.58, -5.50, l2DarkWoodMat, false, false, false, false);

    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 1.18),
      new THREE.MeshLambertMaterial({ map: createWallPaintingTexture(variant), fog: false })
    );
    art.castShadow = false;
    art.receiveShadow = false;
    art.position.set(x, Z1 + 1.72, -5.49);
    root.add(art);
  });

  [-0.9, -3.7].forEach((lz, i) => {
    addStaticBox(`L2_LampRod_${i}`, -0.025, 0.025, ZE - 0.46, ZE, lz - 0.025, lz + 0.025, l2DarkWoodMat, false, false, false, false);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), l2LampMat);
    globe.name = `L2_LampuGantung_${i + 1}`;
    globe.castShadow = false;
    globe.receiveShadow = false;
    globe.position.set(0.0, ZE - 0.58, lz);
    staticBatch.add(globe);
  });

  for (const id of ITEM_ORDER) {
    const def = ITEMS[id];
    const isFloor2 = def.floor === 2;

    if (isFloor2) {
      addSecondFloorDisplayTable(`L2_MejaDisplay_${id}`, def.pos[0], def.pos[1]);
    }

    const itemMesh = createItem(id, pbrAssets);
    if (isFloor2) {
      itemMesh.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = false;
          o.receiveShadow = false;
        }
      });
    }
    const wrap = new THREE.Group();
    wrap.name = `Loot_${id}`;
    wrap.add(itemMesh);

    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 8, 6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    wrap.add(proxy);

    const glow = makeGlow(id === 'kunci_villa' ? 0xfff2b0 : 0xffe08a, 1.05, 0.78);
    wrap.add(glow);

    wrap.scale.setScalar(isFloor2 ? 1.42 : 1.55);
    const baseY = isFloor2 ? Z1 + 1.24 : 0.68;
    wrap.position.set(def.pos[0], baseY, def.pos[1]);
    root.add(wrap);

    gameObjects.items[id] = {
      root: wrap,
      glow,
      baseY,
      phase: Math.random() * 6.28
    };
  }

  const torchPositions = [
    { x: -2.05, z: 7.55 },
    { x: 2.05, z: 7.55 }
  ];
  torchPositions.forEach((tp, idx) => {
    const stand = createTorchStand(pbrAssets);
    stand.name = `Obor_Pelataran_${idx + 1}`;
    stand.position.set(tp.x, 0.08, tp.z);
    root.add(stand);

    const flame = createFlame(0.62, 0.96);
    flame.mesh.position.set(tp.x, 0.08 + stand.userData.flameY, tp.z);
    root.add(flame.mesh);

    const light = new THREE.PointLight(0xff8c2b, 0.0, 14, 1.6);
    light.position.set(tp.x, 0.08 + stand.userData.flameY + 0.4, tp.z);
    light.visible = false;
    root.add(light);

    gameObjects.torches.push({
      index: idx,
      stand,
      flame,
      light,
      base: new THREE.Vector3(tp.x, 0.08, tp.z),
      lit: false
    });
  });

  function addWoodenInfoBoard(partId, entryData, opts) {
    const faceTex = createInfoBoardTexture(entryData);
    const faceMat = new THREE.MeshLambertMaterial({ map: faceTex });

    const {
      x, z,
      floorY = 0,
      boardCenterY = 1.48,
      width = 1.10,
      height = 0.82,
      depth = 0.075,
      rotY = 0,
      style = 'standing',
      withRoof = false
    } = opts;

    const group = new THREE.Group();
    group.name = `Board_${partId}`;
    group.position.set(x, floorY, z);
    group.rotation.y = rotY;

    const relBoardY = boardCenterY - floorY;

    const boardMats = [boardWoodMat, boardWoodMat, boardWoodMat, boardWoodMat, faceMat, faceMat];
    const board = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), boardMats);
    board.position.set(0, relBoardY, 0);
    board.castShadow = true;
    group.add(board);

    const frameThick = 0.055;
    const frameDepth = depth + 0.03;
    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(width + frameThick * 2, frameThick, frameDepth), boardTrimMat);
    topFrame.position.set(0, relBoardY + height / 2 + frameThick / 2, 0);
    group.add(topFrame);

    const botFrame = new THREE.Mesh(new THREE.BoxGeometry(width + frameThick * 2, frameThick, frameDepth), boardTrimMat);
    botFrame.position.set(0, relBoardY - height / 2 - frameThick / 2, 0);
    group.add(botFrame);

    [-1, 1].forEach((side) => {
      const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(frameThick, height, frameDepth), boardTrimMat);
      sideFrame.position.set(side * (width / 2 + frameThick / 2), relBoardY, 0);
      group.add(sideFrame);
    });

    if (style === 'standing' || style === 'balcony') {
      const postX = width / 2 + frameThick + 0.045;
      const postTopY = relBoardY + height / 2 + frameThick + (withRoof ? 0.16 : 0.05);

      [-postX, postX].forEach((px) => {
        const baseMesh = new THREE.Mesh(
          new THREE.BoxGeometry(style === 'standing' ? 0.22 : 0.18, 0.14, style === 'standing' ? 0.22 : 0.34),
          style === 'standing' ? boardStoneMat : boardTrimMat
        );
        baseMesh.position.set(px, 0.07, 0);
        group.add(baseMesh);

        const post = new THREE.Mesh(new THREE.BoxGeometry(0.095, postTopY, 0.095), boardWoodMat);
        post.position.set(px, postTopY / 2, 0);
        post.castShadow = true;
        group.add(post);
      });

      const brace = new THREE.Mesh(new THREE.BoxGeometry(postX * 2, 0.07, 0.07), boardWoodMat);
      brace.position.set(0, Math.max(0.32, relBoardY - height / 2 - 0.18), 0);
      group.add(brace);

      if (withRoof) {
        const roofW = postX * 2 + 0.36;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(roofW - 0.12, 0.08, 0.16), boardWoodMat);
        beam.position.set(0, postTopY + 0.03, 0);
        group.add(beam);

        [-1, 1].forEach((dir) => {
          const slope = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.045, 0.36), boardRoofMat);
          slope.position.set(0, postTopY + 0.15, dir * 0.13);
          slope.rotation.x = dir * 0.44;
          group.add(slope);
        });
      }

      group.updateMatrixWorld(true);
    }

    root.add(group);
    gameObjects.parts[partId] = group;
  }

  addWoodenInfoBoard(
    'kolong',
    { category: PARTS.kolong.category, title: PARTS.kolong.title, description: PARTS.kolong.body },
    { x: -7.5, z: 7.4, floorY: 0.0, boardCenterY: 1.44, width: 1.12, height: 0.82, rotY: 0.26, style: 'standing', withRoof: true }
  );
  addWoodenInfoBoard(
    'tangga',
    { category: PARTS.tangga.category, title: PARTS.tangga.title, description: PARTS.tangga.body },
    { x: -1.78, z: 5.95, floorY: Z0, boardCenterY: Z0 + 1.50, width: 0.84, height: 0.62, rotY: 0, style: 'wall' }
  );
  addWoodenInfoBoard(
    'teras',
    { category: PARTS.teras.category, title: PARTS.teras.title, description: PARTS.teras.body },
    { x: 2.02, z: 5.95, floorY: Z0, boardCenterY: Z0 + 1.50, width: 0.84, height: 0.62, rotY: 0, style: 'wall' }
  );
  addWoodenInfoBoard(
    'atap',
    { category: PARTS.atap.category, title: PARTS.atap.title, description: PARTS.atap.body },
    { x: 1.46, z: 3.52, floorY: Z1, boardCenterY: Z1 + 1.48, width: 0.86, height: 0.64, rotY: 0, style: 'wall' }
  );

  const signFaceMat = new THREE.MeshLambertMaterial({ map: textures.villaSignTex });
  const signGroup = new THREE.Group();
  signGroup.name = 'Papan_VillaYuliana_Group';
  signGroup.position.set(6.8, 0.0, 9.2);
  signGroup.rotation.y = -0.22;

  [-1.26, 1.26].forEach((ox) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), boardStoneMat);
    foot.position.set(ox, 0.11, 0);
    signGroup.add(foot);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.14), boardWoodMat);
    post.position.set(ox, 1.22, 0);
    post.castShadow = true;
    signGroup.add(post);
  });

  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.38, 0.90, 0.11),
    [boardWoodMat, boardWoodMat, boardWoodMat, boardWoodMat, signFaceMat, signFaceMat]
  );
  signBoard.name = 'Papan_VillaYuliana';
  signBoard.position.set(0, 1.62, 0);
  signBoard.castShadow = true;
  signGroup.add(signBoard);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.10, 0.22), boardWoodMat);
  topBar.position.set(0, 2.34, 0);
  signGroup.add(topBar);

  [-1, 1].forEach((dir) => {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(3.00, 0.06, 0.42), boardRoofMat);
    slope.position.set(0, 2.48, dir * 0.15);
    slope.rotation.x = dir * 0.42;
    signGroup.add(slope);
  });

  root.add(signGroup);

  const fencePostMap = new Map();
  const addFencePost = (x, z, h = 1.2) => {
    const key = `${Math.round(x * 100)}_${Math.round(z * 100)}`;
    const existing = fencePostMap.get(key);
    if (!existing || h > existing.h) {
      fencePostMap.set(key, { x, z, h });
    }
  };

  const addFenceSegmentX = (prefix, x0, x1, z, hStart = 1.2, hEnd = 1.2) => {
    const spans = Math.max(1, Math.round(Math.abs(x1 - x0) / 1.48));
    for (let i = 0; i <= spans; i++) {
      const px = x0 + ((x1 - x0) * i) / spans;
      const h = i === 0 ? hStart : i === spans ? hEnd : 1.2;
      addFencePost(px, z, h);
    }
    const rx0 = Math.min(x0, x1);
    const rx1 = Math.max(x0, x1);
    addStaticBox(`${prefix}_1`, rx0, rx1, 0.50, 0.58, z - 0.03, z + 0.03, toscaMat);
    addStaticBox(`${prefix}_2`, rx0, rx1, 0.95, 1.03, z - 0.03, z + 0.03, toscaMat);
  };

  const addFenceSegmentZ = (prefix, z0, z1, x, hStart = 1.2, hEnd = 1.2) => {
    const spans = Math.max(1, Math.round(Math.abs(z1 - z0) / 1.48));
    for (let i = 0; i <= spans; i++) {
      const pz = z0 + ((z1 - z0) * i) / spans;
      const h = i === 0 ? hStart : i === spans ? hEnd : 1.2;
      addFencePost(x, pz, h);
    }
    const rz0 = Math.min(z0, z1);
    const rz1 = Math.max(z0, z1);
    addStaticBox(`${prefix}_1`, x - 0.03, x + 0.03, 0.50, 0.58, rz0, rz1, toscaMat);
    addStaticBox(`${prefix}_2`, x - 0.03, x + 0.03, 0.95, 1.03, rz0, rz1, toscaMat);
  };

  const fMinX = -14.2, fMaxX = 13.2, fMinZ = -13.2, fMaxZ = 13.5;

  addFenceSegmentX('Pagar_Depan_L', fMinX, -2.4, fMaxZ, 1.32, 1.42);
  addFenceSegmentX('Pagar_Depan_R', 2.4, fMaxX, fMaxZ, 1.42, 1.32);

  addFenceSegmentX('Pagar_Belakang_L', fMinX, -2.4, fMinZ, 1.32, 1.36);
  addFenceSegmentX('Pagar_Belakang_R', 2.4, fMaxX, fMinZ, 1.36, 1.32);

  addFenceSegmentZ('Pagar_Kiri_A', fMinZ, 4.6, fMinX, 1.32, 1.36);
  addFenceSegmentZ('Pagar_Kiri_B', 7.6, fMaxZ, fMinX, 1.36, 1.32);

  addFenceSegmentZ('Pagar_Kanan_A', fMinZ, 4.6, fMaxX, 1.32, 1.36);
  addFenceSegmentZ('Pagar_Kanan_B', 7.6, fMaxZ, fMaxX, 1.36, 1.32);

  const fencePosts = Array.from(fencePostMap.values());
  const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 1.0, 0.22), fencePostMat, fencePosts.length);
  postInst.name = 'Tiang_Pagar_Keliling_Instanced';
  postInst.castShadow = true;
  postInst.receiveShadow = true;

  const postCapInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.27, 0.055, 0.27), toscaDarkMat, fencePosts.length);
  postCapInst.name = 'Topi_Tiang_Pagar_Instanced';
  postCapInst.castShadow = true;
  postCapInst.receiveShadow = true;

  const _pm = new THREE.Matrix4();
  const _pq = new THREE.Quaternion();
  const _pp = new THREE.Vector3();
  const _ps = new THREE.Vector3();
  fencePosts.forEach((p, idx) => {
    _pp.set(p.x, p.h / 2, p.z);
    _ps.set(1, p.h, 1);
    _pm.compose(_pp, _pq, _ps);
    postInst.setMatrixAt(idx, _pm);

    _pp.set(p.x, p.h + 0.0275, p.z);
    _ps.set(1, 1, 1);
    _pm.compose(_pp, _pq, _ps);
    postCapInst.setMatrixAt(idx, _pm);
  });
  postInst.instanceMatrix.needsUpdate = true;
  postCapInst.instanceMatrix.needsUpdate = true;
  root.add(postInst, postCapInst);

  mergeStaticChildMeshes(staticBatch, root);

  return gameObjects;
}

export function buildProceduralVilla(scene, pbrAssets, providedTextures = null) {
  const textures = providedTextures || createHeritageTextures();
  const root = new THREE.Group();
  root.name = 'VillaYuliana_Fallback';

  const colliders = [];
  const wallMeshes = [];
  const doorColliders = {};

  const grass = new THREE.Mesh(
    new THREE.BoxGeometry(60, 0.4, 60),
    new THREE.MeshLambertMaterial({ color: 0x224a16 })
  );
  grass.position.y = -0.2;
  grass.receiveShadow = true;
  root.add(grass);

  const gameObjects = attachMuseumGameplay(
    scene,
    root,
    pbrAssets,
    textures,
    null,
    null,
    [],
    colliders,
    wallMeshes,
    doorColliders
  );
  scene.add(root);

  return {
    source: 'Model Fallback Prosedural',
    root,
    colliders,
    wallMeshes,
    doorColliders,
    cullables: [],
    gameObjects
  };
}
