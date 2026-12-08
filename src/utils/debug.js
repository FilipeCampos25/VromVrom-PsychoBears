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
    const segments = environment.road.getDebugSegments();
    lines.push(`Segmentos (esquerda -> direita): ${segments.length ? segments.map((s) =>
      `#${s.number} ${s.id} [${s.assetId}] X=${s.x.toFixed(1)}`).join(" | ") : "standard (variacoes desativadas)"}`);
    lines.push(`Camadas: ${environment.layers.length} | Multiplicador: ${environment.speedMultiplier} | Neve: ${environment.snowEnabled}`);
    for (const layer of environment.layers) {
      const pace = layer === environment.road.layer ? (scenes.current.waves?.paceMultiplier ?? 1) : 1;
      const speed = environment.speedMultiplier * pace;
      lines.push(`${layer.id}: v=(${layer.speedX * speed}, ${layer.speedY * speed}) px/s | offset=(${layer.offsetX.toFixed(2)}, ${layer.offsetY.toFixed(2)})`);
    }
  }
  const player = scenes.current?.player;
  if (player) {
    const { hitbox, bounds, visual, velocity } = player;
    lines.push(`Jogador: (${player.x.toFixed(1)}, ${player.y.toFixed(1)}) | v=(${velocity.x.toFixed(1)}, ${velocity.y.toFixed(1)}) px/s`);
    lines.push(`Visual: ${visual.width.toFixed(1)} x ${visual.height.toFixed(1)} | Hitbox: (${hitbox.x.toFixed(1)}, ${hitbox.y.toFixed(1)}) ${hitbox.width.toFixed(1)} x ${hitbox.height.toFixed(1)}`);
    lines.push(`Carro: quadro ${player.animator.frameIndex} | Personagem: ${player.shootingState} (${player.jesterState})`);
    lines.push(`Direction: ${player.visualDirection} | delta Y: ${player.verticalDisplacement.toFixed(3)} px | wheels: ${player.currentWheelFPS.toFixed(2)} FPS`);
    lines.push(`Rodas: alvo=${player.targetWheelFPS.toFixed(2)} FPS | multiplicador=${(player.currentWheelFPS / player.config.wheelAnimation.baseFPS).toFixed(3)} | sprite=${player.animator.frameIndex} | estado=${player.wheelState} | delta X=${player.horizontalDisplacement.toFixed(3)} px`);
    lines.push(`Car: ${player.config.carFrames[player.visualDirection][player.animator.frameIndex].src}`);
    lines.push(`Jester: ${player.config.jesterFrames[player.visualDirection][player.jesterState].src}`);
    lines.push(`Estrada: X=${bounds.left}…${bounds.right} Y=${bounds.top}…${bounds.bottom}`);
    const ctx = renderer.context;
    ctx.save(); ctx.lineWidth = 3;
    ctx.strokeStyle = "#00dfff";
    ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
    ctx.strokeStyle = "#ffff00";
    ctx.strokeRect(hitbox.x, hitbox.y, hitbox.width, hitbox.height);
    ctx.restore();
    const combat = scenes.current?.combat;
    if (combat) {
      const { spawn, bullet } = combat.config;
      const point = combat.getSpawnPoint();
      lines.push(`Origem local: (${(spawn.offsetX * player.config.sourceSize.width).toFixed(1)}, ${(spawn.offsetY * player.config.sourceSize.height).toFixed(1)}) px do sprite | normalizada: (${spawn.offsetX.toFixed(4)}, ${spawn.offsetY.toFixed(4)})`);
      lines.push(`Origem na tela: (${point.x.toFixed(1)}, ${point.y.toFixed(1)}) px`);
      lines.push(`Projéteis: ${combat.bullets.length} | velocidade: ${bullet.speed} px/s | Espaço: ${input.isDown("shoot") ? "pressionado" : "solto"}`);
      renderer.fillRect(Math.round(point.x) - 5, Math.round(point.y), 11, 1, "#00ff88");
      renderer.fillRect(Math.round(point.x), Math.round(point.y) - 5, 1, 11, "#00ff88");
    }
  }
  const enemies = scenes.current?.enemies;
  const waves = scenes.current?.waves;
  if (enemies) {
    lines.push(`Inimigos: ${enemies.enemies.length} | Eliminados: ${waves.kills} | Pontos: ${waves.score} | Onda: ${waves.currentWave} | Spawn: ${enemies.spawn.remaining.toFixed(2)} s`);
    const ctx = renderer.context;
    ctx.save(); ctx.strokeStyle = "#ff3355"; ctx.lineWidth = 2;
    for (const enemy of enemies.enemies) {
      const box = enemy.hitbox;
      ctx.strokeRect(box.x, box.y, box.width, box.height);
      renderer.drawText(`#${enemy.id} HP ${enemy.hp}/${enemy.maxHP} | ${enemy.speed} px/s | quadro ${enemy.animator.frameIndex} | onda ${enemy.wave}`,
        enemy.x, enemy.y - 20, { color: "#a00020", font: "13px monospace" });
    }
    ctx.restore();
  }
  const panelHeight = lines.length * 24 + 24;
  const panelTop = Math.max(54, renderer.canvas.height - panelHeight - 12);
  renderer.fillRect(12, panelTop, 1400, panelHeight, "rgba(255, 255, 255, 0.9)");
  lines.forEach((line, index) => renderer.drawText(line, 24, panelTop + 12 + index * 24));
}
