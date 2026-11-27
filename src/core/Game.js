import { gameConfig } from "../config/gameConfig.js";
import { Renderer } from "./Renderer.js";

/** Coordinates startup. Gameplay and scene flow are future work. */
export class Game {
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
  }

  initialize() {
    this.renderer.initialize(gameConfig.canvas);
  }
}
