/** Cached image references with per-frame durations in seconds. */
export class Animator {
  constructor(frames, { fps = 10, frameDurations = null } = {}) {
    if (!frames.length || frames.some((frame) => !frame)) throw new Error("Animation requires loaded frames.");
    if (!Number.isFinite(fps) || fps <= 0) throw new Error("Animation FPS must be positive.");
    this.frames = [...frames];
    this.durations = frameDurations ? [...frameDurations] : frames.map(() => 1 / fps);
    if (this.durations.length !== frames.length || this.durations.some((n) => !Number.isFinite(n) || n <= 0)) {
      throw new Error("Animation needs one positive duration per frame.");
    }
    this.cycleDuration = this.durations.reduce((sum, n) => sum + n, 0);
    this.elapsed = 0;
    this.frameIndex = 0;
  }
  get currentFrame() { return this.frames[this.frameIndex]; }
}
