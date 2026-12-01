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
  const player = scenes.current?.player;
  if (player) {
    const { hitbox, bounds, visual, velocity } = player;
    lines.push(`Jogador: (${player.x.toFixed(1)}, ${player.y.toFixed(1)}) | v=(${velocity.x.toFixed(1)}, ${velocity.y.toFixed(1)}) px/s`);
    lines.push(`Visual: ${visual.width.toFixed(1)} x ${visual.height.toFixed(1)} | Hitbox: (${hitbox.x.toFixed(1)}, ${hitbox.y.toFixed(1)}) ${hitbox.width.toFixed(1)} x ${hitbox.height.toFixed(1)}`);
    lines.push(`Carro: quadro ${player.animator.frameIndex} | Personagem: repouso (${player.jesterState})`);
    lines.push(`Estrada: X=${bounds.left}…${bounds.right} Y=${bounds.top}…${bounds.bottom}`);
    const ctx = renderer.context;
    ctx.save(); ctx.lineWidth = 3;
    ctx.strokeStyle = "#00dfff";
    ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
    ctx.strokeStyle = "#ffff00";
    ctx.strokeRect(hitbox.x, hitbox.y, hitbox.width, hitbox.height);
    ctx.restore();
  }
  renderer.fillRect(12, 12, 1400, lines.length * 24 + 24, "rgba(255, 255, 255, 0.9)");
  lines.forEach((line, index) => renderer.drawText(line, 24, 24 + index * 24));
}
