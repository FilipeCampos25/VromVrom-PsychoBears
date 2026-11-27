/** Owns the Canvas 2D context and logical resolution, independent of game rules. */
export class Renderer {
  constructor(canvas) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("A canvas element is required to initialize the renderer.");
    }
    this.canvas = canvas;
    this.context = null;
  }

  initialize({ width, height }) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.context = this.canvas.getContext("2d");
    if (!this.context) {
      throw new Error("Canvas 2D is not supported by this browser.");
    }
  }
}
