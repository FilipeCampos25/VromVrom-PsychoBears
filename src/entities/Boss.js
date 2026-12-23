import { Hitbox } from "../components/Hitbox.js";

// The crown and stitched mantle are drawn in logical pixels over the existing bear.
const crown = [
  "........g........",
  "g......ggg......g",
  "gg....gwwwg....gg",
  "ggg..ggwrwgg..ggg",
  "gwwggggwrwggggwwg",
  ".gwgggggwgggggwg.",
  ".gggrgggggggrggg.",
  ".booooooooooooob.",
  ".gwwwwwwwwwwwwwg.",
  ".bbbbbbbbbbbbbbb.",
];
const colors = { g: "#ffc424", w: "#fffaad", b: "#76242b", o: "#e97321", r: "#fb1439" };
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

export class Boss {
  constructor(assets, onWarning) {
    this.frames = [1, 2].map(i => assets.getImage("enemy-3-" + i));
    this.visual = { width: 330, height: 330 };
    this.x = 1930;
    this.y = 610;
    this.hitbox = new Hitbox(this, { offsetX: 77, offsetY: 45, width: 176, height: 245 });
    this.hp = this.maxHP = 10800;
    this.active = true;
    this.onWarning = onWarning;
    this.age = this.cycle = this.flash = this.speed = this.stepDuration = 0;
    this.buttons = [];
    this.begin("enter", .8);
  }

  get furious() { return this.hp <= this.maxHP / 2; }

  begin(state, duration) {
    this.state = state;
    this.remaining = this.duration = duration;
  }

  takeDamage(amount) {
    if (!this.active) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.flash = .065;
    this.active = this.hp > 0;
    return !this.active;
  }

  update(dt, player) {
    this.age += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.stepDuration = dt;
    const oldX = this.x;
    for (const button of this.buttons) button.x -= dt * button.speed;
    this.buttons = this.buttons.filter(b => b.x > -100);
    this.remaining -= dt;
    const t = 1 - Math.max(0, this.remaining / this.duration);
    switch (this.state) {
      case "enter":
        this.x = 1480 + 450 * (1 - t) ** 2;
        if (this.remaining <= 0) this.begin("stalk", 1.8);
        break;
      case "stalk": {
        const target = 615 + Math.sin(this.age * 2.6) * 126;
        this.y += clamp(target - this.y, -270 * dt, 270 * dt);
        if (this.remaining > 0) break;
        this.cast = this.cycle++ % 2 === 1;
        this.lock = clamp(player.y + player.height / 2, 630, 912);
        this.initialY = this.y;
        this.begin("warn", this.furious ? .86 : 1.15);
        this.onWarning?.();
        break;
      }
      case "warn":
        this.y = this.initialY + (this.lock - 167 - this.initialY) * Math.min(1, 3 * t);
        if (this.remaining > 0) break;
        if (this.cast) {
          for (const center of this.lanes) {
            this.buttons.push({ x: this.hitbox.x, y: center - 44, width: 88, height: 88,
              speed: this.furious ? 1350 : 1060 });
          }
          this.begin("stalk", this.furious ? 1.35 : 1.9);
        } else this.begin("charge", this.furious ? .8 : 1.05);
        break;
      case "charge":
        this.x = 1480 - 1820 * t;
        if (this.remaining <= 0) this.begin("return", .35);
        break;
      case "return":
        if (this.remaining <= 0) {
          this.x = 1930;
          this.stepDuration = 0; // Never sweep the off-screen reset across the road.
          this.begin("enter", .65);
        }
    }
    this.speed = this.stepDuration ? (oldX - this.x) / dt : 0;
  }

  get lanes() {
    if (!this.cast || !this.furious) return [this.lock];
    return [this.lock, this.lock < 770 ? this.lock + 215 : this.lock - 215];
  }

  checkButtons(box, onHit) {
    this.buttons = this.buttons.filter(b => {
      if (b.x >= box.right || b.x + b.width <= box.x || b.y >= box.bottom || b.y + b.height <= box.y) return true;
      onHit();
      return false;
    });
  }

  drawWarning(renderer) {
    if (this.state !== "warn") return;
    const height = this.cast ? 88 : this.hitbox.height;
    for (const center of this.lanes) {
      const y = Math.round(center - height / 2);
      renderer.fillRect(0, y, 1630, height, "#ff103345");
      for (const edge of [y, y + height]) {
        renderer.fillRect(0, edge, 1630, 5, "#fc4750");
        for (let x = -Math.floor(this.age * 260) % 80; x < 1600; x += 80) {
          renderer.fillRect(x, edge, 36, 5, "#fff0b0");
        }
      }
      renderer.drawText(this.cast ? "BOTÃO!" : "SAIA DA FAIXA!", 1080, center - 24,
        { align: "center", font: "700 46px Pixelify, monospace", color: "#fff7b5", outline: "#3c0e21" });
    }
  }

  render(renderer) {
    if (!this.active) return;
    const ctx = renderer.context;
    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));
    // A ragged cape that spreads as the king accelerates.
    for (let i = 0; i < 17; i++) {
      const spread = i * (this.state === "charge" ? 9 : 4);
      renderer.fillRect(118 - i * 3, 69 + i * 12, 104 + i * 9 + spread, 13, "#670e2f");
      renderer.fillRect(128 - i * 3, 69 + i * 12, 78 + i * 9 + spread, 13, this.furious ? "#f12a32" : "#b41642");
      renderer.fillRect(210 + i * 6 + spread, 69 + i * 12, 9, 13, "#ffb437");
    }
    const frame = Math.floor(this.age * (this.furious ? 8 : 5)) % 2;
    renderer.drawImage(this.frames[frame], 0, 0, 330, 330);
    ctx.translate(frame ? 17 : -12, 0);
    for (const x of [143, 184]) {
      renderer.fillRect(x, 26, 16, 16, "#370a23");
      renderer.fillRect(x + 3, 29, 10, 10, this.furious ? "#ff1a35" : "#ffa928");
    }
    crown.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== ".") renderer.fillRect(99 + i * 8, -63 + j * 8, 8, 8, colors[row[i]]);
      }
    });
    ctx.restore();
    for (const b of this.buttons) {
      ctx.save();
      ctx.translate(Math.round(b.x + 44), Math.round(b.y + 44));
      ctx.rotate(Math.floor(this.age * 12) * Math.PI / 8);
      renderer.fillRect(-39, -39, 78, 78, "#ffb438");
      renderer.fillRect(-46, -29, 92, 58, "#ffb438");
      renderer.fillRect(-29, -46, 58, 92, "#ffb438");
      renderer.fillRect(-32, -32, 64, 64, "#b91742");
      for (const x of [-21, 7]) for (const y of [-21, 7]) renderer.fillRect(x, y, 14, 14, "#240d26");
      ctx.restore();
    }
  }
}
