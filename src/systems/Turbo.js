export class Turbo {
  constructor() {
    this.remaining = 0;
    this.cooldown = 0;
    this.recharge = 4.5;
  }

  get active() { return this.remaining > 0; }

  update(dt, pressed) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.remaining = Math.max(0, this.remaining - dt);
    if (pressed && this.cooldown < 1e-9) {
      this.cooldown = this.recharge;
      this.remaining = .58;
      return true;
    }
    return false;
  }
}
