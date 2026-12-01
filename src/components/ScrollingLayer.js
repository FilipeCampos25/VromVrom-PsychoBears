/** Data for one visual tile. The image reference is owned by AssetManager. */
export class ScrollingLayer {
  constructor(image, { id, assetId, x = 0, y = 0, scale = 1, speedX = 0, speedY = 0,
    opacity = 1, visible = true, order = 0, offsetX = 0, offsetY = 0,
    repeatX = true, repeatY = false, weather = false }) {
    if (!image || !(image.naturalWidth > 0) || !(image.naturalHeight > 0)) {
      throw new Error(`Invalid environment image '${assetId}' for layer '${id}'.`);
    }
    if (!Number.isFinite(scale) || scale <= 0 ||
        ![x, y, speedX, speedY, offsetX, offsetY, order, opacity].every(Number.isFinite) ||
        opacity < 0 || opacity > 1) throw new Error(`Invalid configuration for layer '${id}'.`);
    Object.assign(this, { id, assetId, image, x, y, scale, speedX, speedY, opacity,
      visible, order, offsetX, offsetY, repeatX, repeatY, weather });
    this.width = image.naturalWidth * scale;
    this.height = image.naturalHeight * scale;
  }
}
