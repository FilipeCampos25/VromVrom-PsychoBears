/** Short-lived particles and point labels advance only on the match clock. */
export class RoadEffects {
  constructor() {
    this.sparks = [];
    this.labels = [];
    this.time = 0;
    this.hurt = 0;
  }

  burst(x, y, count, color) {
    for (let i = 0; i < count && this.sparks.length < 100; i++) {
      const angle = i * 2.4;
      const speed = 110 + (i % 5) * 65;
      this.sparks.push({ x, y, vx: Math.cos(angle) * speed - 120, vy: Math.sin(angle) * speed - 140,
        life: .15 + i % 7 * .035, color: i % 3 ? color : "#fff1c1" });
    }
  }

  label(x, y, text, color = "#ffe462") {
    this.labels.push({ x: Math.max(95, Math.min(x, 1810)), y, text, color, life: .69 });
  }

  update(dt) {
    this.time += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    for (const p of this.sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 960 * dt;
      p.life -= dt;
    }
    for (const l of this.labels) { l.y -= dt * 112; l.life -= dt; }
    if (this.sparks.length) this.sparks = this.sparks.filter(p => p.life > 0);
    if (this.labels.length) this.labels = this.labels.filter(l => l.life > 0);
  }

  render(renderer, player, turbo) {
    if (turbo) {
      const box = player.hitbox;
      for (let i = 0; i < 6; i++) {
        const length = 80 + (i * 47 + Math.floor(this.time * 28) * 51) % 120;
        renderer.fillRect(box.x - length + 12, box.y + i * 13, length, 7,
          i % 2 ? "#66eaff" : "#fffabc");
      }
      renderer.fillRect(box.x, box.bottom, box.width, 6, "#7effff");
    }
    for (const p of this.sparks) renderer.fillRect(Math.round(p.x), Math.round(p.y), 9, 8, p.color);
    for (const l of this.labels) renderer.drawText(l.text, l.x, l.y, {
      font: "700 44px Pixelify, monospace", align: "center", color: l.color, outline: "#1b091f",
    });
    if (this.hurt > 0) {
      const ctx = renderer.context;
      ctx.save();
      ctx.strokeStyle = "#ff314b";
      ctx.globalAlpha = this.hurt * 3;
      ctx.lineWidth = 48;
      ctx.strokeRect(0, 0, 1920, 1080);
      ctx.restore();
    }
  }
}
