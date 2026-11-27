/** Variable-step timing in seconds. Future updates must scale rates by deltaTime. */
export class GameLoop {
  constructor({ update, render, maxDeltaTime = 0.1,
    requestFrame = (callback) => requestAnimationFrame(callback),
    cancelFrame = (id) => cancelAnimationFrame(id), onError = console.error }) {
    if (!Number.isFinite(maxDeltaTime) || maxDeltaTime <= 0) {
      throw new Error("maxDeltaTime must be a positive number of seconds.");
    }
    Object.assign(this, { update, render, maxDeltaTime, requestFrame, cancelFrame, onError });
    this.running = false;
    this.frameId = null;
    this.generation = 0;
    this.resetTiming();
  }

  resetTiming() {
    this.previousTime = null;
    this.deltaTime = 0;
    this.fps = 0;
    this.sampleTime = 0;
    this.sampleFrames = 0;
  }

  start() {
    if (this.running) return;
    this.resetTiming();
    this.running = true;
    const generation = ++this.generation;
    const frame = (timestamp) => {
      if (!this.running || generation !== this.generation) return;
      this.frameId = null;
      const elapsed = this.previousTime === null ? 0 : Math.max(0, (timestamp - this.previousTime) / 1000);
      this.previousTime = timestamp;
      this.deltaTime = Math.min(elapsed, this.maxDeltaTime);
      if (elapsed > 0) {
        this.sampleTime += elapsed;
        this.sampleFrames += 1;
        if (this.sampleTime >= 0.5) {
          this.fps = this.sampleFrames / this.sampleTime;
          this.sampleTime = 0;
          this.sampleFrames = 0;
        }
      }
      try {
        this.update(this.deltaTime);
        if (!this.running || generation !== this.generation) return;
        this.render();
        if (this.running && generation === this.generation) this.frameId = this.requestFrame(frame);
      } catch (error) {
        this.stop();
        this.onError(error);
      }
    };
    this.frameId = this.requestFrame(frame);
  }

  stop() {
    this.running = false;
    this.generation += 1;
    if (this.frameId !== null) this.cancelFrame(this.frameId);
    this.frameId = null;
    this.resetTiming();
  }
}
