/** Owns the Canvas 2D context and logical resolution, independent of game rules. */
export class Renderer {
  constructor(canvas) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("A canvas element is required to initialize the renderer.");
    }
    this.canvas = canvas;
    this.context = null;
  }

  initialize({ width, height, backgroundColor = "#ffffff", imageSmoothingEnabled = false }) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
      throw new Error("Canvas logical dimensions must be positive integers.");
    }
    this.canvas.width = width;
    this.canvas.height = height;
    this.context = this.canvas.getContext("2d");
    if (!this.context) {
      throw new Error("Canvas 2D is not supported by this browser.");
    }
    this.backgroundColor = backgroundColor;
    this.context.imageSmoothingEnabled = imageSmoothingEnabled;
    // CSS scales presentation only; drawing coordinates remain logical pixels.
    this.canvas.style.aspectRatio = `${width} / ${height}`;
  }

  beginFrame() {
    if (!/^#[0-9a-f]{6}$/i.test(this.backgroundColor)) {
      this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.fillRect(0, 0, this.canvas.width, this.canvas.height, this.backgroundColor);
  }

  fillRect(x, y, width, height, color) {
    this.context.save();
    this.context.fillStyle = color;
    this.context.fillRect(x, y, width, height);
    this.context.restore();
  }

  drawText(text, x, y, { color = "#202020", font = "16px monospace", align = "start", outline } = {}) {
    this.context.save();
    this.context.fillStyle = color;
    this.context.font = font;
    this.context.textBaseline = "top";
    this.context.textAlign = align;
    if (outline) {
      this.context.strokeStyle = outline;
      this.context.lineWidth = 5;
      this.context.lineJoin = "round";
      this.context.strokeText(text, x, y);
    }
    this.context.fillText(text, x, y);
    this.context.restore();
  }

  drawShadow(entity) {
    const { width, height } = entity.visual;
    const x = entity.x + width / 2, y = entity.y + height - 10;
    this.fillRect(x - width * .38, y - 5, width * .76, 12, "#0a051088");
    this.fillRect(x - width * .28, y + 7, width * .56, 5, "#0a051077");
  }

  drawBullet(x, y, { length, thickness, colors }) {
    // Integer adjacent rectangles: one shared drawing routine, no graphic allocations.
    const left = Math.round(x), top = Math.round(y - thickness / 2);
    const width = Math.max(3, Math.round(length)), height = Math.round(thickness);
    const tail = Math.round(width / 3), center = Math.round(width / 3);
    this.fillRect(left, top, tail, height, colors.tail);
    this.fillRect(left + tail, top, center, height, colors.center);
    this.fillRect(left + tail + center, top, width - tail - center, height, colors.tip);
  }

  drawImage(image, x, y, width = image.naturalWidth, height = image.naturalHeight, filter = "none", opacity = 1) {
    // Canvas source-over compositing preserves PNG/WebP alpha automatically.
    const ctx = this.context;
    if (filter === "none" && opacity === 1) {
      ctx.drawImage(image, x, y, width, height);
      return;
    }
    ctx.save();
    try {
      if (filter !== "none") ctx.filter = filter;
      ctx.globalAlpha *= opacity;
      ctx.drawImage(image, x, y, width, height);
    } finally {
      ctx.restore();
    }
  }
}
