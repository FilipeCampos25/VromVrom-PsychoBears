// Half-resolution pixel effects, anchored to the 1536 × 864 window of Menu.png.
// Keeping the illustration still avoids resampling the lettering on every frame.
const stars = [
  [227, 96], [673, 38], [1115, 188], [386, 479], [989, 80],
  [834, 187], [1396, 608], [567, 704], [939, 71], [690, 376],
];
const wrap = (n, period) => ((n % period) + period) % period;

export class TitleEffects {
  constructor(button) {
    const canvas = button.ownerDocument.createElement("canvas");
    canvas.className = "title-fx";
    canvas.width = 768;
    canvas.height = 432;
    canvas.setAttribute("aria-hidden", "true");
    button.append(canvas);
    this.ctx = canvas.getContext("2d");
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)");
    this.time = 0;
    this.frame = -1;
  }

  update(dt) {
    const ctx = this.ctx;
    if (this.reduced.matches) {
      if (this.frame !== -1) ctx.clearRect(0, 0, 768, 432);
      this.frame = -1;
      return;
    }
    this.time += dt;
    const frame = Math.floor(this.time * 24);
    if (frame === this.frame) return;
    this.frame = frame;
    const t = frame / 24;
    ctx.clearRect(0, 0, 768, 432);
    this.wheel(t);
    this.wind(t);
    this.sparks(t);
    this.tears(t);
    this.glints(t);
  }

  // Project five spinning spokes onto the oblique, partially covered rear rim.
  // Rasterize in 4px blocks to match the car, retaining the original tire.
  wheel(t) {
    const ctx = this.ctx;
    const spin = t * Math.PI * 2.65;
    for (let y = 536; y < 700; y += 4) {
      const v = (y - 610) / 85;
      for (let x = 96; x < 210; x += 4) {
        const u = (x - 149 + v * 17) / 46;
        const r = Math.hypot(u, v);
        if (r > 1) continue;
        const angle = Math.atan2(v, u);
        const spoke = Math.cos(5 * (angle - spin + .14 * r));
        const bright = u * .8 + v * .3 < -.12;
        let color;
        if (r < .132) color = bright ? "#fff19b" : "#d0923c";
        else if (r < .235) color = bright ? "#985047" : "#4c1a2c";
        else if (r > .84) color = bright ? "#fff2d1" : "#d68678";
        else if (spoke > .25) color = bright ? "#ffdfc0" : "#f4ac94";
        else if (spoke > -.6) color = "#a45655";
        else color = bright ? "#5b222b" : "#300f1e";
        ctx.fillStyle = color;
        ctx.fillRect(x / 2, y / 2, 2, 2);
      }
    }
  }

  wind(t) {
    const ctx = this.ctx;
    for (let i = 0; i < 44; i++) {
      const near = i % 4 === 0;
      const speed = near ? 625 : 175 + (i % 6) * 48;
      const x = Math.floor(wrap(i * 211 - speed * t, 860)) - 62;
      const y = Math.floor(wrap(i * 53 + t * speed * .16, 460)) - 14;
      // Leave the title and start prompt clear of drifting snow.
      if ((x < 370 && y < 259) || (x > 225 && x < 515 && y > 332)) continue;
      ctx.fillStyle = near ? "#ddfaffb5" : "#edffff90";
      ctx.fillRect(x, y, near ? 7 : 3, near ? 2 : 1);
      ctx.fillStyle = "#c5eaff61";
      ctx.fillRect(x + (near ? 7 : 3), y - 1, near ? 9 : 4, 1);
    }
    // Passing lights in the black space above the windshield.
    for (let i = 0; i < 7; i++) {
      const x = Math.floor(wrap(i * 51 - t * 416, 296)) + 510;
      const y = 8 + (i * 41) % 152;
      if (x < 553 + y * .85) continue;
      ctx.fillStyle = i % 3 ? "#6b98ff67" : "#fd633f9c";
      ctx.fillRect(x, y, 22 + i * 4, 2);
      ctx.fillStyle = "#ffffff88";
      ctx.fillRect(x, y, 6, 2);
    }
  }

  sparks(t) {
    const ctx = this.ctx;
    for (let i = 0; i < 38; i++) {
      const life = wrap(t * (1.25 + i % 3 * .2) + i * .618, 1);
      const x = Math.round(53 - life * (85 + i % 7 * 15));
      const y = Math.round(367 - (48 + i % 9 * 12) * life + 156 * life ** 2);
      ctx.fillStyle = life < .23 ? "#fff5a5" : life < .55 ? "#ffa527" : "#ff4719";
      ctx.fillRect(x, y, life > .7 ? 2 : 5, 2);
      ctx.fillStyle = "#ff480b86";
      ctx.fillRect(x + 4, y + 1, 6, 1);
    }
  }

  tears(t) {
    const ctx = this.ctx;
    for (const [x, y, offset] of [[648, 407, 0], [682, 400, .64]]) {
      const age = wrap(t + offset, 1.25);
      if (age > .64) continue;
      const top = y + Math.floor(121 * age * age);
      const left = x - Math.floor(age * 12);
      ctx.fillStyle = "#008bdf";
      ctx.fillRect(left, top, 3, 5);
      ctx.fillRect(left - 1, top + 3, 5, 4);
      ctx.fillStyle = "#85edff";
      ctx.fillRect(left, top + 3, 2, 2);
    }
  }

  glints(t) {
    const ctx = this.ctx;
    stars.forEach(([x, y], i) => {
      const age = wrap(t - i * .39, 3.9);
      if (age > .6) return;
      const r = Math.round(12 * Math.sin(age * Math.PI / .6) ** 2);
      if (!r) return;
      const cx = Math.round(x / 2), cy = Math.round(y / 2);
      ctx.fillStyle = "#ffdf5e";
      ctx.fillRect(cx - r, cy - 1, 2 * r, 2);
      ctx.fillRect(cx - 1, cy - r, 2, 2 * r);
      ctx.fillStyle = "#fffedf";
      for (let j = -r; j <= r; j++) {
        const half = Math.floor(r * .38 / (1 + Math.abs(j) * .55));
        ctx.fillRect(cx - half, cy + j, 1 + half * 2, 1);
      }
      ctx.fillRect(cx - r + 1, cy, 2 * r - 1, 1);
    });
  }
}
