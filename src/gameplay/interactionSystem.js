import * as THREE from 'three';

export class InteractionSystem {
  constructor(camera, wallMeshes, onShadowDirty = null) {
    this.camera = camera;
    this.wallMeshes = wallMeshes || [];
    this.onShadowDirty = onShadowDirty;

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 28;
    this.center = new THREE.Vector2(0, 0);

    this.entries = new Map();
    this.meshes = [];
    this.dirty = true;
    this.current = null;
    this.openingDoors = [];
  }

  reset(wallMeshes) {
    this.wallMeshes = wallMeshes || [];
    this.entries.clear();
    this.meshes = [];
    this.dirty = true;
    this.current = null;
    this.openingDoors = [];
  }

  register(entry) {
    this.entries.set(entry.id, entry);
    entry.root.traverse((o) => {
      if (o.isMesh) o.userData.interactId = entry.id;
    });
    this.dirty = true;
  }

  unregister(id) {
    this.entries.delete(id);
    if (this.current && this.current.id === id) this.current = null;
    this.dirty = true;
  }

  animateDoorOpen(doorObj) {
    if (!doorObj || doorObj.isOpen) return;
    doorObj.isOpen = true;
    if (doorObj.animItems && doorObj.animItems.length) {
      doorObj.animItems.forEach((item) => {
        this.openingDoors.push({
          mesh: item.mesh,
          axis: item.axis,
          target: item.target
        });
      });
    }
  }

  _rebuild() {
    this.meshes = [];
    for (const e of this.entries.values()) {
      e.root.traverse((o) => {
        if (o.isMesh && o.userData.interactId === e.id && o.visible) {
          this.meshes.push(o);
        }
      });
    }
    this.dirty = false;
  }

  update(delta) {
    for (let i = this.openingDoors.length - 1; i >= 0; i--) {
      const anim = this.openingDoors[i];
      const cur = anim.mesh.position[anim.axis];
      anim.mesh.position[anim.axis] = THREE.MathUtils.lerp(cur, anim.target, delta * 3.8);
      if (Math.abs(anim.mesh.position[anim.axis] - anim.target) < 0.02) {
        anim.mesh.position[anim.axis] = anim.target;
        this.openingDoors.splice(i, 1);
        if (this.onShadowDirty) this.onShadowDirty();
      }
    }

    if (this.dirty) this._rebuild();
    this.raycaster.setFromCamera(this.center, this.camera);
    const hits = this.raycaster.intersectObjects(this.meshes, false);

    let found = null;
    if (hits.length) {
      const h = hits[0];
      const e = this.entries.get(h.object.userData.interactId);
      if (e && h.distance <= (e.range || 3.8)) {
        if (!this.wallMeshes.length) {
          found = e;
        } else {
          const occ = this.raycaster.intersectObjects(this.wallMeshes, false);
          if (!occ.length || occ[0].distance > h.distance - 0.12) {
            found = e;
          }
        }
      }
    }

    this.current = found;
    return found;
  }
}
