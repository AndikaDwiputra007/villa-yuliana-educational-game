import * as THREE from 'three';

function makeCanvasTexture(drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVillaSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#5a3519');
  grad.addColorStop(0.5, '#4b2a13');
  grad.addColorStop(1, '#3c200d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 6; i++) {
    const y = (i * canvas.height) / 6;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,215,160,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, canvas.width, canvas.height / 6);
    ctx.fillStyle = 'rgba(20, 10, 3, 0.45)';
    ctx.fillRect(0, y, canvas.width, 3);
  }
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,175,0.035)' : 'rgba(20,8,0,0.05)';
    ctx.fillRect(0, (i * 19) % canvas.height, canvas.width, 2);
  }

  ctx.strokeStyle = '#e6c27a';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.strokeStyle = 'rgba(230, 194, 122, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

  [
    [56, 56], [canvas.width - 56, 56],
    [56, canvas.height - 56], [canvas.width - 56, canvas.height - 56]
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#e6c27a';
    ctx.fill();
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 88px Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(15, 6, 0, 0.85)';
  ctx.fillText('VILLA YULIANA', canvas.width / 2 + 4, canvas.height * 0.51 + 4);
  ctx.fillStyle = '#f8e5b5';
  ctx.fillText('VILLA YULIANA', canvas.width / 2, canvas.height * 0.51);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function wrapCanvasLines(ctx, text, maxWidth) {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function createInfoBoardTexture(entry) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#5d371a');
  grad.addColorStop(0.5, '#4b2a13');
  grad.addColorStop(1, '#3a1f0c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 8; i++) {
    const y = (i * canvas.height) / 8;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 218, 168, 0.04)' : 'rgba(0, 0, 0, 0.06)';
    ctx.fillRect(0, y, canvas.width, canvas.height / 8);
    ctx.fillStyle = 'rgba(20, 10, 3, 0.42)';
    ctx.fillRect(0, y, canvas.width, 3);
  }
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 180, 0.03)' : 'rgba(18, 7, 0, 0.05)';
    ctx.fillRect(0, (i * 23) % canvas.height, canvas.width, 2);
  }

  ctx.strokeStyle = '#e6c27a';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.strokeStyle = 'rgba(230, 194, 122, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

  [
    [58, 58], [canvas.width - 58, 58],
    [58, canvas.height - 58], [canvas.width - 58, canvas.height - 58]
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#e6c27a';
    ctx.fill();
  });

  const categoryText = (entry?.category || 'INFORMASI WARISAN BUDAYA').toUpperCase();
  ctx.font = '700 24px "Segoe UI", Arial, sans-serif';
  const badgeW = Math.min(canvas.width - 140, ctx.measureText(categoryText).width + 64);
  const badgeX = (canvas.width - badgeW) / 2;
  const badgeY = 74;
  ctx.fillStyle = 'rgba(10, 74, 65, 0.92)';
  ctx.fillRect(badgeX, badgeY, badgeW, 46);
  ctx.strokeStyle = '#e6c27a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(badgeX, badgeY, badgeW, 46);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8e3a8';
  ctx.fillText(categoryText, canvas.width / 2, badgeY + 24);

  ctx.font = 'bold 46px Georgia, "Times New Roman", serif';
  const titleLines = wrapCanvasLines(ctx, entry?.title || 'Informasi Budaya', canvas.width - 150).slice(0, 2);
  let curY = 178;
  titleLines.forEach((line) => {
    ctx.fillStyle = 'rgba(12, 5, 0, 0.85)';
    ctx.fillText(line, canvas.width / 2 + 3, curY + 3);
    ctx.fillStyle = '#fae7b8';
    ctx.fillText(line, canvas.width / 2, curY);
    curY += 56;
  });

  const divY = curY + 6;
  ctx.strokeStyle = '#d9b05f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(110, divY);
  ctx.lineTo(canvas.width - 110, divY);
  ctx.stroke();

  const descBoxX = 78;
  const descBoxY = divY + 24;
  const descBoxW = canvas.width - 156;
  const descBoxH = canvas.height - descBoxY - 108;

  ctx.fillStyle = 'rgba(24, 13, 6, 0.52)';
  ctx.fillRect(descBoxX, descBoxY, descBoxW, descBoxH);
  ctx.strokeStyle = 'rgba(230, 194, 122, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(descBoxX, descBoxY, descBoxW, descBoxH);

  ctx.font = '500 31px "Segoe UI", Arial, sans-serif';
  const descLines = wrapCanvasLines(ctx, entry?.description || '', descBoxW - 60);
  const lineH = 44;
  const totalTextH = descLines.length * lineH;
  let textY = descBoxY + Math.max(38, (descBoxH - totalTextH) / 2 + 20);

  ctx.fillStyle = '#f5eedc';
  descLines.forEach((line) => {
    if (textY < descBoxY + descBoxH - 16) {
      ctx.fillText(line, canvas.width / 2, textY);
      textY += lineH;
    }
  });

  ctx.font = '600 23px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#e8cb84';
  ctx.fillText('✦  Tekan [E] untuk mencatat progres Side Quest  ✦', canvas.width / 2, canvas.height - 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createWallPaintingTexture(variant = 'villa') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, c.height);
  bg.addColorStop(0, '#efe3c6');
  bg.addColorStop(1, '#d4be92');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#6e4c28';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, c.width - 32, c.height - 32);

  if (variant === 'villa') {
    ctx.fillStyle = '#c2aa7c';
    ctx.fillRect(36, 238, 440, 96);
    ctx.fillStyle = '#4e341c';
    ctx.fillRect(128, 172, 256, 84);
    ctx.beginPath();
    ctx.moveTo(106, 174);
    ctx.lineTo(256, 92);
    ctx.lineTo(406, 174);
    ctx.closePath();
    ctx.fillStyle = '#332011';
    ctx.fill();
    ctx.fillRect(298, 72, 46, 56);
    ctx.beginPath();
    ctx.moveTo(288, 74);
    ctx.lineTo(321, 36);
    ctx.lineTo(354, 74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#efe3c6';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(166 + i * 56, 224, 18, Math.PI, 0);
      ctx.fillRect(148 + i * 56, 224, 36, 32);
      ctx.fill();
    }
    ctx.fillStyle = '#3a2210';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('VILLA YULIANA • WATANSOPPENG 1905', c.width / 2, 348);
  } else if (variant === 'lontara') {
    ctx.fillStyle = '#c8af7c';
    ctx.fillRect(62, 62, 388, 224);
    ctx.strokeStyle = '#4f3116';
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 62, 388, 224);
    ctx.lineWidth = 4;
    for (let r = 0; r < 5; r++) {
      const y = 96 + r * 38;
      for (let k = 0; k < 10; k++) {
        const x = 86 + k * 35;
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.lineTo(x + 11, y - 8);
        ctx.lineTo(x + 22, y + 10);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#3a2210';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText("ARSIP NASKAH LONTARA' BUGIS", c.width / 2, 348);
  } else {
    ctx.strokeStyle = '#3b6478';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(64, 286);
    ctx.bezierCurveTo(150, 220, 190, 120, 275, 165);
    ctx.bezierCurveTo(340, 200, 395, 100, 450, 74);
    ctx.stroke();
    ctx.fillStyle = '#8a2318';
    [[188, 172], [294, 168], [374, 122]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#3a2210';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SITUS PRASEJARAH LEMBAH WALANAE', c.width / 2, 348);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createHeritageTextures() {
  const tileTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#ccb380';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8c3824';
    ctx.fillRect(0, 0, w / 2, h / 2);
    ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
    ctx.strokeStyle = '#5c2618';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w / 2 - 8, h / 2 - 8);
    ctx.strokeRect(w / 2 + 4, h / 2 + 4, w / 2 - 8, h / 2 - 8);
  }, 1.5, 1.5);

  const woodPlankTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#573317';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const rh = h / rows;
    for (let i = 0; i < rows; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#4d2b12' : '#633b1c';
      ctx.fillRect(0, i * rh + 1, w, rh - 2);
      ctx.fillStyle = '#291507';
      ctx.fillRect(0, i * rh, w, 2);
    }
  }, 0.5, 1.0);

  const roofSirapTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#1f1916';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const cols = 4;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#2b221e' : '#1a1512';
        ctx.fillRect(c * cw + offset + 1, r * rh + 1, cw - 2, rh - 2);
      }
    }
  }, 0.8, 0.8);

  const pavingTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#2e1f1a';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const cols = 3;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#573024' : '#6b3b2d';
        ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
  }, 1.0, 1.0);

  const villaSignTex = createVillaSignTexture();

  return { tileTex, woodPlankTex, roofSirapTex, pavingTex, villaSignTex };
}
