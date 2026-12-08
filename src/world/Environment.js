import { environmentConfig } from "../config/environmentConfig.js";
import { ScrollingLayer } from "../components/ScrollingLayer.js";
import { BackgroundScroller } from "./BackgroundScroller.js";
import { Road } from "./Road.js";

/** Coordinates the environment only. Snow layers share a single cached image. */
export class Environment {
  constructor(assets, config = environmentConfig, random = Math.random) {
    this.layers = config.layers.map((layer) => new ScrollingLayer(assets.getImage(layer.assetId), layer))
      .sort((a, b) => a.order - b.order);
    this.scroller = new BackgroundScroller();
    this.entityOrder = config.entityOrder;
    this.road = new Road(this.layers.find((layer) => layer.id === "road"), config.roadBounds,
      assets, config.roadVariants, random);
    this.setSpeedMultiplier(config.speedMultiplier);
    this.setSnowEnabled(config.snowEnabled);
  }

  setSpeedMultiplier(value) {
    if (!Number.isFinite(value) || value < 0) throw new Error("Environment speed multiplier must be finite and nonnegative.");
    this.speedMultiplier = value;
  }
  setSnowEnabled(enabled) { this.snowEnabled = Boolean(enabled); }

  update(deltaTime, roadPaceMultiplier = 1) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) throw new Error("Environment deltaTime must be finite seconds >= 0.");
    const roadSpeed = this.speedMultiplier * roadPaceMultiplier;
    for (const layer of this.layers) {
      this.scroller.update(layer, deltaTime, layer === this.road.layer ? roadSpeed : this.speedMultiplier);
    }
    this.road.update(deltaTime, roadSpeed);
  }

  renderRange(renderer, minimum, maximum) {
    for (const layer of this.layers) {
      if (layer.order >= minimum && layer.order < maximum && (!layer.weather || this.snowEnabled)) {
        if (layer === this.road.layer) this.road.render(renderer, this.scroller);
        else this.scroller.render(layer, renderer);
      }
    }
  }
  renderBehindEntities(renderer) { this.renderRange(renderer, -Infinity, this.entityOrder); }
  renderInFrontOfEntities(renderer) { this.renderRange(renderer, this.entityOrder, Infinity); }
}
