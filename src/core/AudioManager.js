// Original 16th-note patterns. Bass roots and melody pitches use MIDI numbers.
const roots = [38, 38, 34, 36, 38, 41, 36, 33];
const riffs = [
  [74, 0, 77, 0, 81, 0, 0, 79, 0, 77, 0, 74, 72, 0, 69, 0],
  [0, 0, 69, 72, 74, 0, 0, 0, 0, 0, 77, 76, 74, 0, 0, 0],
  [74, 0, 77, 0, 82, 0, 0, 81, 0, 77, 0, 74, 70, 0, 0, 0],
  [72, 0, 0, 76, 79, 0, 76, 0, 0, 0, 72, 0, 69, 0, 72, 0],
  [74, 0, 81, 0, 86, 0, 0, 84, 0, 81, 0, 77, 74, 0, 0, 0],
  [0, 0, 77, 79, 81, 0, 0, 0, 0, 0, 84, 81, 77, 0, 0, 0],
  [76, 0, 79, 0, 84, 0, 0, 82, 0, 79, 0, 76, 72, 0, 0, 0],
  [69, 0, 0, 73, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 73, 0],
];
const hz = note => 440 * 2 ** ((note - 69) / 12);
const cues = {
  start: [62, 69, 74], wave: [69, 74], level: [74, 77, 81],
  heal: [77, 81, 86, 89], warning: [49, 49], turbo: [50, 57, 62, 69],
  defeat: [62, 60, 57, 53, 49, 38], win: [62, 66, 69, 74, 81, 78, 81, 86],
};

/** One audio clock, with short lookahead so music stays in time across slow frames. */
export class AudioManager {
  constructor(storage) {
    this.storage = storage;
    this.track = "menu";
    this.step = 0;
  }

  unlock() {
    if (this.storage.muted || !globalThis.AudioContext) return;
    try {
      if (!this.ctx) {
        const ctx = this.ctx = new AudioContext();
        this.master = ctx.createGain();
        this.master.gain.value = .48;
        this.master.connect(ctx.destination);
        this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .3), ctx.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        this.next = ctx.currentTime;
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    } catch { this.ctx = null; }
  }

  setTrack(name) {
    if (this.track === name) return;
    this.track = name;
    this.step = 0;
    this.next = this.ctx?.currentTime ?? 0;
  }

  toggle() {
    this.storage.muted = !this.storage.muted;
    this.storage.save();
    this.unlock();
    this.silence(false);
    if (!this.storage.muted) this.play("wave");
  }

  silence(hidden) {
    if (this.ctx) this.master.gain.setTargetAtTime(
      hidden || this.storage.muted ? 0 : .48, this.ctx.currentTime, .012);
  }

  voice(type, frequency, time, duration, volume, end = frequency) {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    const source = frequency ? ctx.createOscillator() : ctx.createBufferSource();
    if (frequency) {
      source.type = type;
      source.frequency.setValueAtTime(frequency, time);
      source.frequency.exponentialRampToValueAtTime(end, time + duration);
    } else {
      source.buffer = this.noise;
    }
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + .004);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    source.connect(gain).connect(this.master);
    source.start(time);
    source.stop(time + duration);
  }

  play(name) {
    if (!this.ctx || this.storage.muted) return;
    const t = this.ctx.currentTime;
    if (name === "shot") {
      this.voice("triangle", 270, t, .07, .16, 56);
      this.voice(null, 0, t, .043, .075);
    } else if (name === "kill" || name === "damage") {
      const hit = name === "damage";
      this.voice(null, 0, t, hit ? .28 : .12, hit ? .46 : .23);
      this.voice("sawtooth", hit ? 133 : 355, t, hit ? .42 : .15, .16, 36);
    } else {
      const slow = name === "defeat" || name === "win";
      cues[name]?.forEach((note, i) => {
        this.voice("square", hz(note), t + i * (slow ? .16 : .073), slow ? .55 : .23, .105);
      });
    }
  }

  update() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || this.storage.muted || !this.track) return;
    const boss = this.track === "boss", intro = this.track === "menu";
    const beat = 15 / (boss ? 164 : intro ? 104 : 138);
    this.next = Math.max(ctx.currentTime, this.next);
    while (this.next < ctx.currentTime + .12) {
      const t = this.next, i = this.step % 16, bar = (this.step >> 4) % 8;
      const root = roots[bar], lead = riffs[bar][i];
      if (!(i % 2) || (boss && i === 13)) {
        const bass = root + (i === 6 ? 7 : i === 10 || i === 14 ? 12 : 0);
        this.voice("triangle", hz(bass), t, beat * 3, .32);
        if (boss) this.voice("sawtooth", hz(bass), t, beat * 1.6, .07);
      }
      if (lead && (intro || boss || (this.step % 512) < 384)) {
        this.voice(intro ? "triangle" : "square", hz(lead), t, beat * 2.7, intro ? .2 : .069);
        this.voice("triangle", hz(lead - 12), t + beat * 1.5, beat * 2, .055);
      }
      if (!intro) {
        if ([0, 6, 8, boss ? 11 : 14].includes(i)) this.voice("sine", 159, t, .21, .58, 37);
        if (i === 4 || i === 12) {
          this.voice(null, 0, t, .155, .21);
          this.voice("triangle", 201, t, .127, .23, 112);
        }
        if (i % 2 || bar === 7) this.voice(null, 0, t, .043, .049);
      }
      this.next += beat;
      this.step++;
    }
  }

  destroy() { this.ctx?.close().catch(() => {}); }
}
