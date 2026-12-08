export class PerformanceMonitor {
  constructor(renderer, hud) {
    this.renderer = renderer;
    this.hud = hud;
    this.frames = 0;
    this.lastTime = performance.now();
    this.totalFrames = 0;
    this.totalTimeMs = 0;
  }

  tick() {
    this.frames++;
    const now = performance.now();
    const elapsed = now - this.lastTime;
    if (elapsed >= 500) {
      if (elapsed <= 2000) {
        this.totalFrames += this.frames;
        this.totalTimeMs += elapsed;
      }
      const fps = Math.round((this.frames * 1000) / elapsed);
      const avgFps = this.totalTimeMs > 0
        ? Math.round((this.totalFrames * 1000) / this.totalTimeMs)
        : fps;
      const { calls, triangles } = this.renderer.info.render;
      this.hud.updatePerformance(fps, avgFps, calls, triangles);
      this.frames = 0;
      this.lastTime = now;
    }
  }
}
