import * as THREE from 'three';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function finalize(group) {
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

let inkTexture = null;
function getInkTexture() {
  if (inkTexture) return inkTexture;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(40,22,10,0.9)';
  g.fillStyle = 'rgba(40,22,10,0.9)';
  g.lineWidth = 4;
  g.lineCap = 'round';
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let row = 0; row < 4; row++) {
    let x = 20;
    while (x < c.width - 30) {
      const w = 12 + rnd() * 22;
      const y = 26 + row * 36;
      g.beginPath();
      if (rnd() < 0.5) {
        g.moveTo(x, y + 10);
        g.lineTo(x + w * 0.5, y - 10);
        g.lineTo(x + w, y + 10);
      } else {
        g.arc(x + w / 2, y, w / 3, 0, Math.PI * 2);
      }
      g.stroke();
      if (rnd() < 0.4) {
        g.beginPath();
        g.arc(x + w / 2, y - 16, 2.5, 0, Math.PI * 2);
        g.fill();
      }
      x += w + 10 + rnd() * 10;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  inkTexture = t;
  return t;
}

const banknoteTexCache = new Map();
function getBanknoteTexture(nominal, bgColor = '#d7c59c', accentColor = '#5e3d22') {
  const key = `${nominal}_${bgColor}_${accentColor}`;
  if (banknoteTexCache.has(key)) return banknoteTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');

  g.fillStyle = bgColor;
  g.fillRect(0, 0, c.width, c.height);

  g.fillStyle = 'rgba(70, 48, 22, 0.12)';
  g.fillRect(0, 0, c.width, 16);
  g.fillRect(0, c.height - 16, c.width, 16);

  g.strokeStyle = accentColor;
  g.lineWidth = 6;
  g.strokeRect(8, 8, c.width - 16, c.height - 16);
  g.lineWidth = 2;
  g.strokeRect(16, 16, c.width - 32, c.height - 32);

  g.beginPath();
  g.ellipse(c.width / 2, c.height / 2, 58, 34, 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255, 248, 225, 0.55)';
  g.fill();
  g.strokeStyle = accentColor;
  g.lineWidth = 2.5;
  g.stroke();

  g.fillStyle = accentColor;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 28px Georgia, serif';
  g.fillText(nominal, c.width / 2, c.height / 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  banknoteTexCache.set(key, tex);
  return tex;
}

let glowTexture = null;
export function makeGlow(color = 0xffe08a, size = 1.0, opacity = 0.65) {
  if (!glowTexture) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    glowTexture = new THREE.CanvasTexture(c);
    glowTexture.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  s.scale.set(size, size, 1);
  return s;
}

export function makeDoorSign(text, width = 1.85, height = 0.34) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * height) / width);
  const g = c.getContext('2d');
  g.fillStyle = '#4a2a13';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#e6c27a';
  g.lineWidth = 12;
  g.strokeRect(8, 8, c.width - 16, c.height - 16);
  g.fillStyle = '#fae7b8';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 52px Georgia, serif';
  g.fillText(text, c.width / 2, c.height / 2, c.width - 52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshLambertMaterial({ map: tex, roughness: 0.65 })
  );
  return mesh;
}

export function createItem(id, A) {
  const g = new THREE.Group();
  g.userData.itemId = id;
  const brass = A.pbr('metal', { color: 0xd8b25c, metalness: 0.92, roughness: 0.55 });
  const steel = A.pbr('metal', { color: 0xd3d6da, metalness: 0.95, roughness: 0.45 });
  const woodDark = A.pbr('wood', { color: 0x6b4a32, repeat: [1, 1] });

  switch (id) {
    case 'kunci_villa': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 12, 24), brass);
      ring.position.y = 0.13;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 12), brass);
      shaft.position.y = -0.02;
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.02), brass);
      t1.position.set(0.045, -0.1, 0);
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.02), brass);
      t2.position.set(0.034, -0.05, 0);
      g.add(ring, shaft, t1, t2);
      g.scale.setScalar(1.2);
      break;
    }
    case 'batu_serpih': {
      const stone = A.pbr('stone', { color: 0xb8ab94, flatShading: true });
      const a = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), stone);
      a.scale.set(1.2, 0.5, 0.85);
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), stone);
      b.position.set(0.15, -0.04, 0.05);
      b.scale.set(1, 0.5, 0.8);
      g.add(a, b);
      break;
    }
    case 'fosil_gading': {
      const ivory = A.pbr('stone', { color: 0xe3d6b8, roughness: 0.85 });
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * 2.1;
        pts.push(V3(Math.sin(a) * 0.26, (1 - Math.cos(a)) * 0.26 - 0.13, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 10, false), ivory);
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), ivory);
      base.position.copy(pts[0]);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 10), ivory);
      const end = pts[pts.length - 1];
      const tan = curve.getTangent(1);
      tip.position.copy(end).addScaledVector(tan, 0.04);
      tip.quaternion.setFromUnitVectors(V3(0, 1, 0), tan);
      g.add(tube, base, tip);
      g.position.x = -0.08;
      break;
    }
    case 'peta_walanae': {
      const paper = A.pbr('lontar', { color: 0xf3e6c0 });
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 16), paper);
      roll.rotation.z = Math.PI / 2;
      const rib = new THREE.MeshLambertMaterial({ color: 0x8c1c22, roughness: 0.7 });
      for (const x of [-0.1, 0.1]) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 18), rib);
        r.rotation.y = Math.PI / 2;
        r.position.x = x;
        g.add(r);
      }
      g.add(roll);
      break;
    }
    case 'lontara': {
      const leaf = A.pbr('lontar', { color: 0xffffff });
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.11), leaf);
      const ink = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.1),
        new THREE.MeshBasicMaterial({ map: getInkTexture(), transparent: true })
      );
      ink.rotation.x = -Math.PI / 2;
      ink.position.y = 0.0072;
      for (const x of [-0.185, 0.185]) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 10), woodDark);
        s.rotation.x = Math.PI / 2;
        s.position.x = x;
        g.add(s);
      }
      g.add(blade, ink);
      g.rotation.x = -0.35;
      break;
    }
    case 'badik': {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(0.036, 0.02);
      sh.lineTo(0.03, 0.2);
      sh.quadraticCurveTo(0.018, 0.27, 0, 0.31);
      sh.quadraticCurveTo(-0.026, 0.2, -0.03, 0.02);
      sh.lineTo(0, 0);
      const bgeo = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false });
      bgeo.translate(0, 0, -0.006);
      const blade = new THREE.Mesh(bgeo, steel);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.016, 0.034), brass);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.13, 12), woodDark);
      hilt.position.y = -0.073;
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), woodDark);
      pommel.position.set(0.012, -0.145, 0);
      pommel.scale.set(1.2, 0.9, 0.9);
      g.add(blade, guard, hilt, pommel);
      g.position.y = -0.08;
      g.rotation.z = -0.25;
      g.scale.setScalar(1.15);
      break;
    }
    case 'uang_kuno': {
      const feltGreen = new THREE.MeshLambertMaterial({ color: 0x16734e });
      const trayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.018, 0.28), woodDark);
      const trayFelt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.006, 0.24), feltGreen);
      trayFelt.position.y = 0.011;
      g.add(trayFrame, trayFelt);

      const notes = [
        { label: '1 GULDEN', bg: '#d9c89e', fg: '#4f3518', x: -0.11, z: 0.055, ry: 0.04 },
        { label: 'Rp 10', bg: '#cfa791', fg: '#6b2218', x: 0.0, z: 0.055, ry: -0.02 },
        { label: '5 PISO', bg: '#b9c2c9', fg: '#243a4d', x: 0.11, z: 0.055, ry: 0.03 }
      ];
      notes.forEach((n) => {
        const noteMat = new THREE.MeshLambertMaterial({ map: getBanknoteTexture(n.label, n.bg, n.fg) });
        const noteMesh = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.004, 0.052), noteMat);
        noteMesh.position.set(n.x, 0.017, n.z);
        noteMesh.rotation.y = n.ry;
        g.add(noteMesh);
      });

      const bronzeMat = A.pbr('metal', { color: 0xb87333, metalness: 0.85, roughness: 0.55 });
      const silverMat = A.pbr('metal', { color: 0xd8dce0, metalness: 0.90, roughness: 0.45 });
      const coins = [
        [-0.125, -0.052, 0.022, bronzeMat, 0.018],
        [-0.072, -0.064, 0.020, bronzeMat, 0.018],
        [-0.018, -0.048, 0.024, brass, 0.018],
        [0.036, -0.062, 0.021, silverMat, 0.018],
        [0.092, -0.050, 0.023, silverMat, 0.018],
        [0.132, -0.066, 0.019, bronzeMat, 0.024]
      ];
      coins.forEach(([cx, cz, r, mat, cy]) => {
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.007, 14), mat);
        coin.position.set(cx, cy, cz);
        g.add(coin);
      });

      g.rotation.x = -0.42;
      g.scale.setScalar(1.12);
      break;
    }
    case 'kepompong': {
      const silk = new THREE.MeshLambertMaterial({ color: 0xf2ead0, roughness: 0.75 });
      [
        [0, 0, 0, 0.3],
        [0.1, -0.03, 0.04, -0.6],
        [-0.09, -0.02, 0.05, 0.9],
        [0.02, 0.0, -0.09, 0.1]
      ].forEach(([x, y, z, r]) => {
        const c = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), silk);
        c.scale.set(0.045, 0.07, 0.045);
        c.position.set(x, y, z);
        c.rotation.z = r;
        g.add(c);
      });
      break;
    }
    case 'benang_sutra': {
      const thread = A.pbr('fabric', { repeat: [3, 1], color: 0xffffff });
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.15, 14), woodDark);
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.12, 20), thread);
      for (const y of [-0.075, 0.075]) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 20), woodDark);
        d.position.y = y;
        g.add(d);
      }
      g.add(core, wrap);
      g.rotation.z = 0.5;
      break;
    }
    case 'teropong': {
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), woodDark);
      body.scale.set(0.18, 0.034, 0.05);
      for (const s of [-1, 1]) {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 8), steel);
        tip.rotation.z = (-s * Math.PI) / 2;
        tip.position.x = s * 0.19;
        g.add(tip);
      }
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.01, 0.024),
        new THREE.MeshLambertMaterial({ color: 0x1b0f08, roughness: 1 })
      );
      slot.position.y = 0.03;
      g.add(body, slot);
      break;
    }
    default: {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), brass);
      g.add(b);
    }
  }
  return finalize(g);
}

export function createPedestal(A) {
  const g = new THREE.Group();
  const wood = A.pbr('wood', { color: 0x7a5a42, repeat: [1, 1] });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.9, 0.92), wood);
  base.position.y = 0.45;
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.06, 1.0),
    A.pbr('metal', { color: 0xc9a24b, metalness: 0.85, roughness: 0.45 })
  );
  top.position.y = 0.93;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.62, 0.84),
    new THREE.MeshLambertMaterial({
      color: 0xd6ecff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.05,
      metalness: 0,
      depthWrite: false
    })
  );
  glass.position.y = 0.96 + 0.31;
  glass.raycast = () => {};
  glass.castShadow = false;
  base.castShadow = base.receiveShadow = true;
  top.castShadow = top.receiveShadow = true;
  g.add(base, top, glass);
  g.userData.topY = 0.96;
  return g;
}

function createQuizBookPageTexture(side = 'left') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 680;
  const g = c.getContext('2d');

  const bg = g.createLinearGradient(0, 0, c.width, 0);
  if (side === 'left') {
    bg.addColorStop(0, '#f4ebd4');
    bg.addColorStop(0.88, '#f0e4c6');
    bg.addColorStop(1, '#d8c79f');
  } else {
    bg.addColorStop(0, '#d8c79f');
    bg.addColorStop(0.12, '#f0e4c6');
    bg.addColorStop(1, '#f4ebd4');
  }
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);

  g.strokeStyle = '#165e54';
  g.lineWidth = 8;
  g.strokeRect(26, 26, c.width - 52, c.height - 52);
  g.strokeStyle = '#c89b3c';
  g.lineWidth = 3;
  g.strokeRect(38, 38, c.width - 76, c.height - 76);

  g.textAlign = 'center';
  g.textBaseline = 'middle';

  if (side === 'left') {
    g.fillStyle = '#165e54';
    g.fillRect(62, 72, c.width - 124, 54);
    g.fillStyle = '#fbe3a4';
    g.font = 'bold 24px "Segoe UI", Arial, sans-serif';
    g.fillText('MUSEUM LATEMMAMALA', c.width / 2, 99);

    g.fillStyle = '#3c210e';
    g.font = 'bold 50px Georgia, serif';
    g.fillText('BUKU KUIS', c.width / 2, 206);
    g.fillStyle = '#12534a';
    g.font = 'bold 46px Georgia, serif';
    g.fillText('BUDAYA', c.width / 2, 268);
    g.fillText('SOPPENG', c.width / 2, 324);

    g.strokeStyle = '#c89b3c';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(100, 376);
    g.lineTo(c.width - 100, 376);
    g.stroke();

    g.fillStyle = '#4e331b';
    g.font = '600 24px "Segoe UI", Arial, sans-serif';
    g.fillText('Villa Yuliana • Watansoppeng', c.width / 2, 434);
    g.fillStyle = '#6c4d2e';
    g.font = 'italic 22px Georgia, serif';
    g.fillText('Uji wawasan sejarah,', c.width / 2, 492);
    g.fillText('arsitektur Indis, & aksara', c.width / 2, 526);
    g.fillText('Lontara Kabupaten Soppeng', c.width / 2, 560);
  } else {
    g.fillStyle = '#12534a';
    g.font = 'bold 30px Georgia, serif';
    g.fillText('SOAL KUIS BUDAYA', c.width / 2, 96);

    g.strokeStyle = '#c89b3c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(86, 128);
    g.lineTo(c.width - 86, 128);
    g.stroke();

    const rows = [
      '1. Arsitektur Villa Yuliana',
      '2. Museum Latemmamala',
      '3. Kota Watansoppeng',
      "4. Aksara Lontara' Bugis"
    ];
    g.textAlign = 'left';
    rows.forEach((label, idx) => {
      const y = 190 + idx * 92;
      g.fillStyle = '#3b2412';
      g.font = 'bold 24px "Segoe UI", Arial, sans-serif';
      g.fillText(label, 70, y);

      g.strokeStyle = '#8b6f47';
      g.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        g.strokeRect(74 + k * 92, y + 20, 22, 22);
        g.fillStyle = '#6e5233';
        g.font = '600 18px "Segoe UI", Arial, sans-serif';
        g.fillText(['A', 'B', 'C', 'D'][k], 104 + k * 92, y + 32);
      }
    });

    g.textAlign = 'center';
    g.fillStyle = '#165e54';
    g.font = 'bold 22px "Segoe UI", Arial, sans-serif';
    g.fillText('Tekan [E] untuk Memulai Kuis', c.width / 2, 594);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createGuestBookTable(A) {
  const table = new THREE.Group();
  const wood = A.pbr('wood', { color: 0x7a5238, repeat: [1, 1] });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.07, 0.72), wood);
  top.position.y = 0.78;
  table.add(top);
  for (const [lx, lz] of [[-0.54, -0.28], [0.54, -0.28], [-0.54, 0.28], [0.54, 0.28]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), wood);
    leg.position.set(lx, 0.39, lz);
    table.add(leg);
  }
  const pageMat = new THREE.MeshLambertMaterial({ color: 0xf4ebd4 });
  const coverMat = new THREE.MeshLambertMaterial({ color: 0x165e54 });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xd4a442 });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.025, 0.42), coverMat);
  cover.position.set(0, 0.835, 0);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.40), goldMat);
  spine.position.set(0, 0.848, 0);
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.22), new THREE.MeshLambertMaterial({ color: 0xa61c24 }));
  ribbon.position.set(0, 0.856, 0.14);

  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.36), pageMat);
  pL.position.set(-0.14, 0.86, 0);
  pL.rotation.z = 0.06;
  const faceL = new THREE.Mesh(
    new THREE.PlaneGeometry(0.252, 0.352),
    new THREE.MeshLambertMaterial({ map: createQuizBookPageTexture('left') })
  );
  faceL.rotation.x = -Math.PI / 2;
  faceL.position.y = 0.0165;
  pL.add(faceL);

  const pR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.36), pageMat);
  pR.position.set(0.14, 0.86, 0);
  pR.rotation.z = -0.06;
  const faceR = new THREE.Mesh(
    new THREE.PlaneGeometry(0.252, 0.352),
    new THREE.MeshLambertMaterial({ map: createQuizBookPageTexture('right') })
  );
  faceR.rotation.x = -Math.PI / 2;
  faceR.position.y = 0.0165;
  pR.add(faceR);

  table.add(cover, spine, ribbon, pL, pR);
  return finalize(table);
}

export function createTorchStand(A) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.05, 1.9, 10),
    A.pbr('wood', { color: 0x5a3b26, repeat: [1, 2] })
  );
  pole.position.y = 0.95;
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.07, 0.2, 14, 1, true),
    A.pbr('metal', { color: 0x4a4a4a, metalness: 0.9, roughness: 0.6, side: THREE.DoubleSide })
  );
  bowl.position.y = 1.95;
  const fuel = new THREE.Mesh(
    new THREE.CircleGeometry(0.13, 14),
    new THREE.MeshLambertMaterial({ color: 0x120804, roughness: 1 })
  );
  fuel.rotation.x = -Math.PI / 2;
  fuel.position.y = 1.93;
  g.add(pole, bowl, fuel);
  g.userData.flameY = 1.95;
  return finalize(g);
}
