import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  buildProceduralVilla,
  attachMuseumGameplay
} from './villaFallbackBuilder.js';
import { createHeritageTextures } from './proceduralTextures.js';

function getWorldBBox(obj) {
  obj.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(obj);
}

function toLightweightMaterial(mat, cache, hasVertexColor = false) {
  if (!mat) return mat;
  const key = `${mat.uuid}_${hasVertexColor ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);

  const mName = mat.name || '';
  const isGlass = Boolean(mat.transparent || mName.includes('Kaca'));
  const isRoof = mName.includes('Atap') || mName.includes('Sirap');

  const lightMat = new THREE.MeshLambertMaterial({
    name: mName,
    color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
    map: mat.map || null,
    vertexColors: Boolean(mat.vertexColors || hasVertexColor),
    transparent: isGlass,
    opacity: isGlass ? (mName.includes('Kaca') ? 0.34 : mat.opacity) : 1.0,
    depthWrite: !isGlass,
    side: isRoof ? THREE.DoubleSide : mat.side
  });

  cache.set(key, lightMat);
  return lightMat;
}

function normalizeGeometryForMerge(srcGeo, worldMatrix, keepColor) {
  let g = srcGeo.clone();
  if (g.index) g = g.toNonIndexed();
  g.applyMatrix4(worldMatrix);

  const count = g.attributes.position.count;
  const out = new THREE.BufferGeometry();

  const posArr = new Float32Array(count * 3);
  const srcPos = g.attributes.position;
  for (let i = 0; i < count; i++) {
    posArr[i * 3] = srcPos.getX(i);
    posArr[i * 3 + 1] = srcPos.getY(i);
    posArr[i * 3 + 2] = srcPos.getZ(i);
  }
  out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));

  if (!g.attributes.normal) g.computeVertexNormals();
  const normArr = new Float32Array(count * 3);
  const srcNorm = g.attributes.normal;
  for (let i = 0; i < count; i++) {
    normArr[i * 3] = srcNorm.getX(i);
    normArr[i * 3 + 1] = srcNorm.getY(i);
    normArr[i * 3 + 2] = srcNorm.getZ(i);
  }
  out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));

  const uvArr = new Float32Array(count * 2);
  const srcUv = g.attributes.uv;
  if (srcUv) {
    for (let i = 0; i < count; i++) {
      uvArr[i * 2] = srcUv.getX(i);
      uvArr[i * 2 + 1] = srcUv.getY(i);
    }
  }
  out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  if (keepColor && g.attributes.color) {
    const colArr = new Float32Array(count * 3);
    const srcCol = g.attributes.color;
    for (let i = 0; i < count; i++) {
      colArr[i * 3] = srcCol.getX(i);
      colArr[i * 3 + 1] = srcCol.getY(i);
      colArr[i * 3 + 2] = srcCol.getZ(i);
    }
    out.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  }

  g.dispose();
  return out;
}

export function mergeStaticMeshesInGroup(root, excludedSet, wallMeshesOut = null, groupName = 'StaticMerged') {
  const buckets = new Map();

  root.updateMatrixWorld(true);
  root.traverse((child) => {
    if (!child.isMesh || !child.visible || child.isInstancedMesh) return;
    if (excludedSet && excludedSet.has(child)) return;
    if (Array.isArray(child.material)) return;
    const mat = child.material;
    if (!mat || mat.visible === false || !child.geometry || !child.geometry.attributes.position) return;

    const hasColor = Boolean(child.geometry.attributes.color);
    const key = `${mat.uuid}__vc_${hasColor ? 1 : 0}`;
    if (!buckets.has(key)) {
      const mName = mat.name || '';
      const isGlass = Boolean(mat.transparent || mName.includes('Kaca'));
      const isGround = mName.includes('Rumput') || mName.includes('Paving') || mName.includes('Apron');
      buckets.set(key, { material: mat, geos: [], meshes: [], isGlass, isGround, hasColor });
    }

    const normGeo = normalizeGeometryForMerge(child.geometry, child.matrixWorld, hasColor);
    const b = buckets.get(key);
    b.geos.push(normGeo);
    b.meshes.push(child);
  });

  const mergedGroup = new THREE.Group();
  mergedGroup.name = groupName;

  for (const bucket of buckets.values()) {
    if (bucket.geos.length < 2) {
      bucket.geos.forEach((g) => g.dispose());
      continue;
    }
    try {
      const mergedGeo = mergeGeometries(bucket.geos, false);
      bucket.geos.forEach((g) => g.dispose());
      if (!mergedGeo) continue;

      if (bucket.hasColor) {
        bucket.material.vertexColors = true;
        bucket.material.needsUpdate = true;
      }

      const mesh = new THREE.Mesh(mergedGeo, bucket.material);
      mesh.name = `Merged_${bucket.material.name || 'Mat'}`;
      mesh.castShadow = !bucket.isGlass && !bucket.isGround;
      mesh.receiveShadow = !bucket.isGlass;
      mergedGroup.add(mesh);

      bucket.meshes.forEach((m) => {
        m.visible = false;
      });

    } catch (_) {
      bucket.geos.forEach((g) => g.dispose());
    }
  }

  if (mergedGroup.children.length > 0) {
    root.add(mergedGroup);
  }
}

export function processVillaGLTF(gltf, scene, pbrAssets, textures, sourceLabel) {
  const root = gltf.scene;
  root.updateMatrixWorld(true);

  const colliders = [];
  const wallMeshes = [];
  const doorColliders = {};
  const excludedFromMerge = new Set();
  const outerMainDoorParts = [];
  const lightMatCache = new Map();

  let exteriorWallMat = null;
  let balconyFloorMat = null;

  const hideSubtree = (obj) => {
    if (!obj) return;
    obj.visible = false;
    obj.traverse((c) => {
      c.visible = false;
    });
  };

  hideSubtree(root.getObjectByName('Tangga_Kayu_Tosca_Serambi'));

  hideSubtree(root.getObjectByName('Pintu_Balkon_L2_1'));

  const balkonGroup = root.getObjectByName('Balkon_Veranda_Kayu_Tosca');
  if (balkonGroup && balkonGroup.children.length > 0 && balkonGroup.children[0].isMesh) {
    balconyFloorMat = toLightweightMaterial(balkonGroup.children[0].material, lightMatCache, false);
    balkonGroup.children[0].visible = false;
  }

  const lantai2Group = root.getObjectByName('Lantai_2_Balkon');
  if (lantai2Group) {
    lantai2Group.children.forEach((ch) => {
      if (!ch.isMesh) return;
      if (ch.name === 'Kornis_Pemisah_Lantai') {
        if (!balconyFloorMat) balconyFloorMat = toLightweightMaterial(ch.material, lightMatCache, false);
        ch.visible = false;
        return;
      }
      const bb = getWorldBBox(ch);
      if (bb.max.x - bb.min.x > 10.5 && bb.max.z - bb.min.z > 10.5 && bb.min.y > 4.0 && bb.max.y < 4.55) {
        ch.visible = false;
      }
    });
  }

  const loggiaL2 = root.getObjectByName('Loggia_Menara_Lantai_2');
  if (loggiaL2) {
    loggiaL2.children.forEach((ch) => {
      if (ch.isMesh && (ch.material?.name || '').includes('Interior_Bayangan')) {
        ch.visible = false;
      }
    });
  }

  const pintuKananGroup = root.getObjectByName('Pintu_Utama_Kayu_Tosca');
  if (pintuKananGroup) {
    pintuKananGroup.children.forEach((ch) => {
      if (!ch.isMesh) return;
      const mName = ch.material?.name || '';
      if (mName.includes('Interior_Bayangan')) {
        ch.visible = false;
        return;
      }
      if (Math.abs(Math.abs(ch.position.x) - 0.27) < 0.08 && ch.position.y < 2.2) {
        ch.visible = false;
      }
    });
  }

  root.traverse((child) => {
    if (!child.isMesh || !child.visible) return;
    const nm = child.name || '';

    if (nm === 'Massa_Utama_L1' || nm === 'Massa_Utama_L2') {
      if (!exteriorWallMat && child.material) {
        exteriorWallMat = toLightweightMaterial(child.material, lightMatCache, false);
      }
      child.visible = false;
      return;
    }

    const hasVC = Boolean(child.geometry && child.geometry.attributes.color);
    if (child.material && !Array.isArray(child.material)) {
      child.material = toLightweightMaterial(child.material, lightMatCache, hasVC);
    }

    const mName = child.material?.name || '';
    child.castShadow = !mName.includes('Rumput') && !mName.includes('Paving') && !mName.includes('Apron') && !mName.includes('Kaca');
    child.receiveShadow = !mName.includes('Kaca');

    if (
      nm.startsWith('Pilar_Depan_') ||
      nm === 'Massa_Sayap_Belakang' ||
      nm === 'Tiang_Balkon_1' ||
      nm === 'Tiang_Balkon_2' ||
      nm === 'Tiang_Balkon_3'
    ) {
      colliders.push(getWorldBBox(child));
    }
  });

  colliders.push(
    new THREE.Box3(new THREE.Vector3(5.20, 0.36, 2.25), new THREE.Vector3(5.68, 3.80, 3.45)),
    new THREE.Box3(new THREE.Vector3(5.20, 0.36, 4.60), new THREE.Vector3(5.68, 3.80, 5.80))
  );

  mergeStaticMeshesInGroup(root, excludedFromMerge, wallMeshes, 'Villa_GLB_StaticMerged');

  const gameObjects = attachMuseumGameplay(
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
  );

  scene.add(root);
  return {
    source: sourceLabel,
    root,
    colliders,
    wallMeshes,
    doorColliders,
    cullables: [],
    gameObjects
  };
}

export async function loadVillaEnvironment(scene, pbrAssets, uploadedFile = null) {
  const loader = new GLTFLoader();
  const textures = createHeritageTextures();

  if (uploadedFile) {
    const url = URL.createObjectURL(uploadedFile);
    try {
      const gltf = await loader.loadAsync(url);
      return processVillaGLTF(gltf, scene, pbrAssets, textures, `Upload GLB (${uploadedFile.name})`);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  try {
    const gltf = await loader.loadAsync('/models/villa_yuliana.glb');
    return processVillaGLTF(gltf, scene, pbrAssets, textures, 'Model 3D Villa Yuliana Soppeng (GLB)');
  } catch (err) {
    console.warn('Fallback ke model prosedural:', err);
    return buildProceduralVilla(scene, pbrAssets, textures);
  }
}
