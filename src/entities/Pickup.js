// One heart crosses the road during even-wave pit stops.
const heart = [
  ".rr..rr.", "rwwrrrrr", "rwrrrrrr", "rrrrrrrr",
  ".rrrrrd.", "..rrdd..", "...dd...",
];

export class Pickup {
  constructor(width, y) {
    this.x = width + 40;
    this.y = y;
    this.age = 0;
  }

  update(dt, box) {
    const previous = this.x;
    this.age += dt;
    this.x -= 840 * dt;
    return this.x - 40 <= box.right && previous + 40 >= box.x &&
      this.y - 40 < box.bottom && this.y + 40 > box.y;
  }

  render(renderer) {
    const x = Math.round(this.x) - 40, y = this.y - 35 + Math.round(Math.sin(this.age * 9) * 7);
    for (const outline of [true, false]) {
      heart.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === ".") continue;
          const color = { r: "#fe3757", w: "#fff9d7", d: "#bd1541" }[row[i]];
          const pad = outline ? 5 : 0;
          renderer.fillRect(x + i * 10 - pad, y + j * 10 - pad, 10 + pad * 2, 10 + pad * 2,
            outline ? "#280c26" : color);
        }
      });
    }
  }
}
