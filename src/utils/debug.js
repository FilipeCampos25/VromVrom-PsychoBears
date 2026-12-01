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
  lines.push(`Carregamento: ${game.boot?.status ?? "pending"}`);
  const environment = scenes.current?.environment;
  if (environment) {
    lines.push(`Camadas: ${environment.layers.length} | Multiplicador: ${environment.speedMultiplier} | Neve: ${environment.snowEnabled}`);
    for (const layer of environment.layers) {
      lines.push(`${layer.id}: v=(${layer.speedX * environment.speedMultiplier}, ${layer.speedY * environment.speedMultiplier}) px/s | offset=(${layer.offsetX.toFixed(2)}, ${layer.offsetY.toFixed(2)})`);
    }
  }
  renderer.fillRect(12, 12, 1050, lines.length * 24 + 24, "rgba(255, 255, 255, 0.9)");
  lines.forEach((line, index) => renderer.drawText(line, 24, 24 + index * 24));
}
