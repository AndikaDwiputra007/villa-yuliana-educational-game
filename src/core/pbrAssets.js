import * as THREE from 'three';

const TEXTURE_SETS = ['metal', 'stone', 'lontar', 'wood', 'fabric'];

export class PBRAssets {
  constructor(renderer) {
    this.texLoader = new THREE.TextureLoader();
    this.base = {};
    this.cache = new Map();
    this.aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  }

  async loadAll() {
    const jobs = TEXTURE_SETS.map((s) => {
      const url = `/textures/${s}_color.jpg`;
      return this.texLoader
        .loadAsync(url)
        .then((t) => {
          this.base[`${s}_color`] = t;
        })
        .catch(() => {
          this.base[`${s}_color`] = null;
        });
    });
    await Promise.all(jobs);
  }

  tex(set, kind = 'color', repeat = [1, 1]) {
    const src = this.base[`${set}_color`];
    if (!src) return null;
    const key = `${set}_${kind}_${repeat[0]}_${repeat[1]}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const t = src.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = this.aniso;
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    this.cache.set(key, t);
    return t;
  }

  pbr(set, o = {}) {
    const rep = o.repeat || [1, 1];
    const map = this.tex(set, 'color', rep);
    const isMetal = set === 'metal' || (o.metalness && o.metalness > 0.5);

    if (isMetal) {
      return new THREE.MeshPhongMaterial({
        map: map || undefined,
        color: o.color ?? 0xffffff,
        specular: new THREE.Color(0xfff0c8),
        shininess: 55,
        side: o.side ?? THREE.FrontSide,
        flatShading: o.flatShading ?? false
      });
    }

    return new THREE.MeshLambertMaterial({
      map: map || undefined,
      color: o.color ?? 0xffffff,
      side: o.side ?? THREE.FrontSide,
      flatShading: o.flatShading ?? false
    });
  }
}
