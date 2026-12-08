import * as THREE from 'three';
import { ITEMS, ITEM_ORDER } from '../data/culturalData.js';

const MAP_BOUNDS = {
  minX: -39,
  maxX: 39,
  minZ: -33,
  maxZ: 42
};

const GROUP_COLORS = {
  kunci: '#ffe066',
  prasejarah: '#4be3f0',
  kerajaan: '#ffa94d',
  sutra: '#ff78b8'
};

export class Minimap {
  constructor() {
    this.wrapEl = document.getElementById('minimap-wrap');
    this.canvas = document.getElementById('minimap-canvas');
    this.floorBadge = document.getElementById('minimap-floor');
    this.countBadge = document.getElementById('minimap-count');
    this.toggleBtn = document.getElementById('btn-minimap-toggle');

    this.visible = true;
    this.frameTick = 0;
    this._dir = new THREE.Vector3();

    if (!this.canvas) return;
    this.size = 196;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(this.size * this.dpr);
    this.canvas.height = Math.round(this.size * this.dpr);
    this.ctx = this.canvas.getContext('2d');

    this.bgCanvas = document.createElement('canvas');
    this.bgCanvas.width = this.canvas.width;
    this.bgCanvas.height = this.canvas.height;
    this._renderStaticBackground();

    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggle());
    }
  }

  _wx(x) {
    return ((x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * this.size;
  }

  _wz(z) {
    return ((z - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ)) * this.size;
  }

  _rect(ctx, x0, x1, z0, z1, fill, stroke = null, lineW = 1) {
    const px = this._wx(x0);
    const py = this._wz(z0);
    const pw = this._wx(x1) - px;
    const ph = this._wz(z1) - py;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(px, py, pw, ph);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW;
      ctx.strokeRect(px, py, pw, ph);
    }
  }

  _renderStaticBackground() {
    const ctx = this.bgCanvas.getContext('2d');
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    ctx.fillStyle = '#183024';
    ctx.fillRect(0, 0, this.size, this.size);

    this._rect(ctx, -40, 40, 14.4, 20.6, '#333942');
    this._rect(ctx, -20.5, -15.2, -24, 43, '#2d323b');
    this._rect(ctx, 16.2, 21.4, -24, 43, '#2d323b');
    this._rect(ctx, -20.5, 21.4, -20.0, -15.2, '#2d323b');

    ctx.strokeStyle = 'rgba(235, 230, 210, 0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, this._wz(17.5));
    ctx.lineTo(this.size, this._wz(17.5));
    ctx.stroke();
    ctx.setLineDash([]);

    this._rect(ctx, -14.2, 13.2, -13.2, 13.5, '#3b332c', 'rgba(76, 224, 179, 0.45)', 1);

    this._rect(ctx, -14.6, 15.6, 21.5, 39.0, '#1e4a27', 'rgba(130, 205, 140, 0.35)', 1);
    this._rect(ctx, -1.8, 1.8, 21.5, 39.0, '#5a5547');
    this._rect(ctx, -14.6, 15.6, 28.4, 31.6, '#5a5547');
    ctx.beginPath();
    ctx.arc(this._wx(0), this._wz(30.0), 8.2, 0, Math.PI * 2);
    ctx.fillStyle = '#38a7cc';
    ctx.fill();
    ctx.strokeStyle = '#c9efff';
    ctx.lineWidth = 1;
    ctx.stroke();

    this._rect(ctx, -34.2, -21.8, 24.3, 34.7, '#4d5c66', '#89b4ad', 1);
    this._rect(ctx, 23.5, 35.5, 25.0, 34.0, '#575249', '#b89f6b', 1);
    this._rect(ctx, 25.9, 33.1, -2.0, 7.0, '#5a4638', '#a17c5b', 1);
    this._rect(ctx, 25.7, 33.3, -15.5, -5.5, '#575249', '#998b73', 1);
    this._rect(ctx, -32.8, -25.2, -0.8, 8.8, '#575249', '#998b73', 1);
    this._rect(ctx, -32.5, -25.5, -13.8, -5.2, '#5a4638', '#a17c5b', 1);
    this._rect(ctx, -13.1, -3.9, -29.9, -23.1, '#5a4638', '#a17c5b', 1);
    this._rect(ctx, 1.4, 11.6, -30.2, -22.8, '#575249', '#998b73', 1);

    this._rect(ctx, -3.2, 4.3, -8.9, -5.8, '#7c7669', '#d9ccb2', 0.8);
    this._rect(ctx, -5.7, 5.7, -5.8, 5.8, '#cfc4aa', '#f2c96b', 1.4);
    ctx.strokeStyle = 'rgba(20, 65, 58, 0.75)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(this._wx(-5.7), this._wz(3.4));
    ctx.lineTo(this._wx(5.7), this._wz(3.4));
    ctx.moveTo(this._wx(-2.0), this._wz(-5.8));
    ctx.lineTo(this._wx(-2.0), this._wz(0.4));
    ctx.moveTo(this._wx(2.0), this._wz(-5.8));
    ctx.lineTo(this._wx(2.0), this._wz(0.4));
    ctx.moveTo(this._wx(-2.0), this._wz(-2.5));
    ctx.lineTo(this._wx(2.0), this._wz(-2.5));
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f2c96b';
    ctx.font = '800 9px "Segoe UI", Arial, sans-serif';
    ctx.fillText('U', this.size - 10, 11);

    ctx.restore();
  }

  toggle() {
    this.visible = !this.visible;
    if (this.wrapEl) {
      this.wrapEl.classList.toggle('collapsed', !this.visible);
    }
    return this.visible;
  }

  update(camera, state, playerFloorY, elapsed) {
    if (!this.ctx || !this.visible) return;

    this.frameTick++;
    if (this.frameTick % 3 !== 0) return;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.bgCanvas, 0, 0);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.0);

    const doorX = this._wx(3.92);
    const doorZ = this._wz(3.4);
    ctx.fillStyle = state.unlocked.has('main') ? '#5ce09e' : '#ff6b6b';
    ctx.fillRect(doorX - 3, doorZ - 1.8, 6, 3.6);

    let remainingCount = 0;
    for (const id of ITEM_ORDER) {
      if (state.has(id)) continue;
      remainingCount++;

      const def = ITEMS[id];
      const ix = this._wx(def.pos[0]);
      const iz = this._wz(def.pos[1]);
      const color = GROUP_COLORS[def.group] || '#ffe066';

      ctx.beginPath();
      ctx.arc(ix, iz, 5.2 + pulse * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = def.floor === 2 ? 'rgba(94, 240, 180, 0.28)' : 'rgba(255, 224, 102, 0.24)';
      ctx.fill();

      if (def.floor === 2) {
        ctx.beginPath();
        ctx.moveTo(ix, iz - 5.2);
        ctx.lineTo(ix + 4.6, iz + 3.6);
        ctx.lineTo(ix - 4.6, iz + 3.6);
        ctx.closePath();
        ctx.fillStyle = '#5ee6b5';
        ctx.fill();
        ctx.strokeStyle = '#0d151c';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = '800 7.5px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#a8ffe0';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('L2', ix + 5.5, iz);
      } else if (def.group === 'kunci') {
        ctx.beginPath();
        ctx.moveTo(ix, iz - 4.8);
        ctx.lineTo(ix + 4.2, iz);
        ctx.lineTo(ix, iz + 4.8);
        ctx.lineTo(ix - 4.2, iz);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#18140b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(ix, iz, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#0d141b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    const px = THREE.MathUtils.clamp(this._wx(camera.position.x), 5, this.size - 5);
    const pz = THREE.MathUtils.clamp(this._wz(camera.position.z), 5, this.size - 5);

    camera.getWorldDirection(this._dir);
    const yaw = Math.atan2(this._dir.z, this._dir.x);

    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(yaw);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 17, -0.48, 0.48);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 240, 170, 0.22)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(6.5, 0);
    ctx.lineTo(-4.5, -4.2);
    ctx.lineTo(-2.2, 0);
    ctx.lineTo(-4.5, 4.2);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#141923';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    if (this.floorBadge) {
      const onL2 = playerFloorY >= 3.4;
      this.floorBadge.textContent = onL2 ? 'LT. 2' : 'LT. 1';
      this.floorBadge.classList.toggle('is-l2', onL2);
    }
    if (this.countBadge) {
      this.countBadge.textContent = remainingCount > 0 ? `${remainingCount} item` : 'Lengkap ✓';
    }
  }
}
