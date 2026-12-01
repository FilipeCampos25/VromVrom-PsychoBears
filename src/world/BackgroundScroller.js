const modulo = (value, size) => ((value % size) + size) % size;

/** Repeats whole images, never mirrored or cropped at the source. */
export class BackgroundScroller {
  update(layer, deltaTime, multiplier = 1) {
    layer.offsetX += layer.speedX * deltaTime * multiplier;
    layer.offsetY += layer.speedY * deltaTime * multiplier;
    if (layer.repeatX) layer.offsetX = modulo(layer.offsetX, layer.width);
    if (layer.repeatY) layer.offsetY = modulo(layer.offsetY, layer.height);
  }

  render(layer, renderer) {
    if (!layer.visible || layer.opacity === 0) return;
    const { width, height } = renderer.canvas;
    const startX = layer.repeatX ? modulo(layer.x + layer.offsetX, layer.width) - layer.width : layer.x + layer.offsetX;
    const startY = layer.repeatY ? modulo(layer.y + layer.offsetY, layer.height) - layer.height : layer.y + layer.offsetY;
    const columns = layer.repeatX ? Math.ceil((width - startX) / layer.width) : 1;
    const rows = layer.repeatY ? Math.ceil((height - startY) / layer.height) : 1;
    renderer.context.save();
    renderer.context.globalAlpha *= layer.opacity;
    try {
      for (let row = 0; row < rows; row++) {
        const top = Math.round(startY + row * layer.height);
        const bottom = Math.round(startY + (row + 1) * layer.height);
        for (let column = 0; column < columns; column++) {
          // Adjacent tiles share the same rounded edge: no subpixel cracks or overlaps.
          const left = Math.round(startX + column * layer.width);
          const right = Math.round(startX + (column + 1) * layer.width);
          renderer.drawImage(layer.image, left, top, right - left, bottom - top);
        }
      }
    } finally { renderer.context.restore(); }
  }
}
