const OPTIMAL_CONFIG = {
  label: '45m',
  distance: 45,
  fogDay: 0.0085,
  fogNight: 0.0068,
  pixelRatio: 1.0
};

export class RenderDistanceManager {
  constructor(camera, renderer, scene, skyMesh, lighting, streetLamps = null) {
    this.camera = camera;
    this.renderer = renderer;
    this.scene = scene;
    this.skyMesh = skyMesh;
    this.lighting = lighting;
    this.streetLamps = streetLamps;

    this.cullables = [];
    this.frameCounter = 0;

    this.applyOptimalSettings();
  }

  setCullables(list) {
    this.cullables = list || [];
    this.cullObjects(true);
  }

  setStreetLamps(streetLamps) {
    this.streetLamps = streetLamps;
  }

  getCurrentPreset() {
    return OPTIMAL_CONFIG;
  }

  syncFogWithAtmosphere() {
    if (this.scene.fog && this.scene.fog.isFogExp2) {
      this.scene.fog.density = this.lighting?.isDuskMode
        ? OPTIMAL_CONFIG.fogNight
        : OPTIMAL_CONFIG.fogDay;
    }
  }

  applyOptimalSettings() {
    this.camera.far = 150;
    this.camera.updateProjectionMatrix();

    if (this.skyMesh) {
      this.skyMesh.scale.setScalar(0.92);
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, OPTIMAL_CONFIG.pixelRatio));
    this.syncFogWithAtmosphere();

    if (this.lighting && this.lighting.updateMoonDistance) {
      this.lighting.updateMoonDistance(this.camera.far);
    }
  }

  cullObjects(force = false) {
    if (!force) {
      this.frameCounter++;
      if (this.frameCounter % 6 !== 0) return;
    }

    const camPos = this.camera.position;
    const maxDist = OPTIMAL_CONFIG.distance;

    for (const item of this.cullables) {
      if (!item || !item.object) continue;
      const pad = Math.min(item.radius || 0, 2.5);
      const limit = maxDist + pad;
      item.object.visible = item.center.distanceToSquared(camPos) <= limit * limit;
    }

    if (this.streetLamps) {
      this.streetLamps.updateByDistance(camPos, maxDist);
    }
  }

  update() {
    if (this.skyMesh) {
      this.skyMesh.position.copy(this.camera.position);
    }
    this.cullObjects(false);
  }
}
