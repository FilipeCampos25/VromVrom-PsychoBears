// Shift the ambient light over the course of the run, leaving sprites untouched.
const skies = [
  ["#721d76", "#42215a", "#33133b"],
  ["#1648ac", "#164077", "#103170"],
  ["#bd1741", "#8e1438", "#621429"],
  ["#ffc370", "#f59970", "#ca635a"],
];

export class NightRide {
  constructor() {
    this.opacity = 0;
    this.index = -1;
  }

  update(dt, wave, escaped) {
    const next = escaped ? 3 : wave > 10 ? 2 : wave >= 7 ? 1 : wave >= 4 ? 0 : -1;
    if (next !== this.index) {
      this.index = next;
      this.gradient = null;
      this.opacity = 0;
    }
    this.opacity = Math.min(1, this.opacity + dt * (escaped ? 1.5 : .65));
  }

  render({ context: ctx }) {
    if (this.index < 0) return;
    if (!this.gradient) {
      const [sky, horizon, street] = skies[this.index];
      this.gradient = ctx.createLinearGradient(0, 0, 0, 1080);
      this.gradient.addColorStop(0, sky + "9a");
      this.gradient.addColorStop(.36, horizon + "72");
      this.gradient.addColorStop(.5, street + "44");
      this.gradient.addColorStop(1, street + "66");
    }
    ctx.save();
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.gradient;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.restore();
  }
}
