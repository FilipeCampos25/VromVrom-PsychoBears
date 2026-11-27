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
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.fillRect(0, 0, this.canvas.width, this.canvas.height, this.backgroundColor);
  }

  fillRect(x, y, width, height, color) {
    this.context.save();
    this.context.fillStyle = color;
    this.context.fillRect(x, y, width, height);
    this.context.restore();
  }

  drawText(text, x, y, { color = "#202020", font = "16px monospace" } = {}) {
    this.context.save();
    this.context.fillStyle = color;
    this.context.font = font;
    this.context.textBaseline = "top";
    this.context.fillText(text, x, y);
    this.context.restore();
  }

  drawImage(image, x, y, width = image.naturalWidth, height = image.naturalHeight) {
    // Canvas source-over compositing preserves PNG/WebP alpha automatically.
    this.context.drawImage(image, x, y, width, height);
  }
}
