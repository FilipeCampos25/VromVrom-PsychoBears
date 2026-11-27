/** Diagnostic presentation is independent from scenes and gameplay. */
export function renderDebug(game) {
  if (!game.config.debug) return;
  const { renderer, loop, scenes, input, assets } = game;
  const lines = [
    `FPS: ${loop.fps.toFixed(1)}`,
    `Delta time: ${loop.deltaTime.toFixed(4)} s`,
    `Canvas: ${renderer.canvas.width} x ${renderer.canvas.height}`,
    `Cena: ${scenes.currentName ?? "nenhuma"}`,
    `Ações: ${input.getPressedActions().join(", ") || "nenhuma"}`,
    `Imagens: ${assets.count}`,
  ];
  renderer.fillRect(12, 12, 620, 156, "rgba(255, 255, 255, 0.9)");
  lines.forEach((line, index) => renderer.drawText(line, 24, 24 + index * 24));
}
