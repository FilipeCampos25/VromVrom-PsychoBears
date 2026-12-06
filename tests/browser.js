import { Game } from "../src/core/Game.js";
import { gameConfig } from "../src/config/gameConfig.js";

const results = document.querySelector("#results");
const canvas = document.querySelector("canvas");
const checks = [];
function check(condition, description) {
  if (!condition) throw new Error(description);
  checks.push(`PASS: ${description}`);
}
const game = new Game(canvas, { ...gameConfig, debug: true });
try {
  const first = game.initialize();
  check(first === game.initialize(), "Inicialização concorrente compartilha a mesma promessa");
  await first;
  check(game.scenes.currentName === "play" && game.boot.status === "ready", "Boot carrega antes de entrar em PlayScene");
  check(canvas.width === 1920 && canvas.height === 1080, "Resolução lógica 1920 x 1080");
  check(game.renderer.context.imageSmoothingEnabled === false, "Suavização configurável");
  check(game.assets.count === 21, "21 imagens reais pré-carregadas (ambiente e jogador)");
  const environment = game.scenes.current.environment;
  check(environment.layers[1].image === environment.layers[3].image, "Neve compartilha a mesma referência");
  const probe = document.createElement("canvas"); probe.width = 1920; probe.height = 1080;
  const ctx = probe.getContext("2d");
  ctx.drawImage(game.assets.getImage("road"), 0, 0);
  check(ctx.getImageData(300, 0, 1, 1).data[3] === 0 && ctx.getImageData(300, 900, 1, 1).data[3] === 253,
    "Estrada preserva transparência superior e alpha original do asfalto (253)");
  ctx.clearRect(0, 0, 1920, 1080); ctx.drawImage(game.assets.getImage("snow"), 0, 0);
  const pixels = ctx.getImageData(0, 0, 1672, 941).data;
  let transparent = false, partial = false;
  for (let i = 3; i < pixels.length; i += 4) { transparent ||= pixels[i] === 0; partial ||= pixels[i] > 0 && pixels[i] < 255; }
  check(transparent && partial, "Neve preserva alpha transparente e parcial");
  const requestsBefore = performance.getEntriesByType("resource").filter((r) => r.initiatorType === "img").length;
  const initialOffset = environment.road.layer.offsetX;
  let updates = 0;
  const scene = game.scenes.current;
  const originalUpdate = scene.update.bind(scene);
  scene.update = (dt) => { updates++; originalUpdate(dt); };
  game.start(); game.start();
  await new Promise((resolve) => setTimeout(resolve, 750));
  check(updates > 1 && game.loop.fps > 0, "requestAnimationFrame real atualiza e calcula FPS");
  check(environment.road.layer.offsetX !== initialOffset, "Ambiente se move no loop real");
  check(performance.getEntriesByType("resource").filter((r) => r.initiatorType === "img").length === requestsBefore,
    "Nenhuma requisição de imagem adicional durante o loop");
  check(game.input.enabled, "PlayScene captura movimentação");
  const event = new KeyboardEvent("keydown", { code: "KeyW", bubbles: true, cancelable: true });
  document.body.dispatchEvent(event);
  check(event.defaultPrevented && game.input.isDown("moveUp"), "Teclado real reconhece ação e bloqueia padrão");
  const player = scene.player;
  const startY = player.y;
  game.update(0.1);
  check(Math.abs(player.y - (startY - 48)) < 0.001, "W movimenta jogador usando deltaTime");
  document.body.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW", bubbles: true }));
  for (const [code, axis, sign] of [["KeyS", "y", 1], ["KeyA", "x", -1], ["KeyD", "x", 1],
    ["ArrowUp", "y", -1], ["ArrowDown", "y", 1], ["ArrowLeft", "x", -1], ["ArrowRight", "x", 1]]) {
    const before = player[axis];
    const beforeFPS = player.currentWheelFPS;
    document.body.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true, cancelable: true }));
    game.update(0.1);
    document.body.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }));
    check(Math.abs(player[axis] - before - sign * 48) < 0.001, `${code} movimenta eixo correto`);
    if (axis === "x") {
      const target = sign > 0 ? 45 : 15;
      check(player.targetWheelFPS === target &&
        Math.abs(player.currentWheelFPS - target) < Math.abs(beforeFPS - target) &&
        player.currentWheelFPS !== target, `${code}: rodas transitam suavemente para ${target} FPS`);
    }
  }
  game.update(0.08);
  const drawCalls = [];
  player.render({ drawImage: (...args) => drawCalls.push(args) });
  check(JSON.stringify(drawCalls[0].slice(1)) === JSON.stringify(drawCalls[1].slice(1)) &&
    drawCalls[1][0] === game.assets.getImage("player-jester-neutral-1"), "Camadas usam mesmo destino, carro antes do repouso");
  ctx.clearRect(0, 0, 1920, 1080);
  ctx.drawImage(game.assets.getImage("player-car-neutral-1"), 0, 0);
  check(ctx.getImageData(0, 164, 1, 1).data[3] === 0 && ctx.getImageData(170, 110, 1, 1).data[3] > 0,
    "Sprite preserva margem transparente e carro visível");
  const indices = new Set();
  for (let i = 0; i < 10; i++) { game.update(1 / 30); indices.add(player.animator.frameIndex); }
  check(indices.size === 3 && player.jesterState === 0, "Three frames animam mantendo personagem em repouso");
  const origin = { x: player.x, y: player.y };
  for (const code of ["KeyD", "KeyS"]) document.body.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true }));
  game.update(0.1);
  check(Math.abs(Math.hypot(player.x - origin.x, player.y - origin.y) - 48) < 0.001, "Diagonal real normalizada");
  game.update(100);
  check(Math.abs(player.hitbox.right - player.bounds.right) < 0.001 &&
    Math.abs(player.hitbox.bottom - player.bounds.bottom) < 0.001, "Hitbox respeita limites no navegador");
  game.update(.1);
  check(player.horizontalDisplacement === 0 && player.targetWheelFPS === 30 && player.currentWheelFPS < 45,
    "Tecla mantida no limite horizontal retorna suavemente ao cruzeiro");
  game.input.clear();
  Object.assign(player.transform, origin);
  const key = (type, repeat = false) => document.body.dispatchEvent(new KeyboardEvent(type, { code: "Space", repeat, bubbles: true, cancelable: true }));
  key("keydown"); key("keyup"); game.update(0.016);
  check(scene.combat.bullets.length === 1 && player.jesterState === 1, "Toque entre frames gera projétil e mostra sprite 2");
  game.update(0.06); check(player.jesterState === 1, "Disparo rápido mantém quadro visível");
  game.update(0.06); check(player.jesterState === 0, "Disparo único retorna ao repouso");
  key("keydown"); game.update(0);
  const wheelBefore = player.animator.elapsed, roadBefore = environment.road.layer.offsetX;
  const shotFrames = [player.jesterState];
  for (let i = 0; i < 4; i++) { key("keydown", true); game.update(0.08); shotFrames.push(player.jesterState); }
  check(shotFrames.join() === "1,2,1,2,1", "Disparo contínuo alterna exclusivamente sprites 2 e 3 apesar de key repeat");
  check(player.animator.elapsed !== wheelBefore && environment.road.layer.offsetX !== roadBefore, "Rodas e estrada continuam durante disparos");
  const spawnBefore = scene.combat.getSpawnPoint();
  document.body.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyD", bubbles: true }));
  game.update(0.1);
  check(Math.abs(scene.combat.getSpawnPoint().x - spawnBefore.x - 48) < 0.001, "Origem acompanha movimentação durante disparo");
  document.body.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyD", bubbles: true }));
  key("keyup"); game.update(0.001); check(player.jesterState === 0, "Soltar disparo contínuo retorna ao repouso");
  key("keydown"); game.update(0); window.dispatchEvent(new Event("blur")); game.update(0);
  check(!game.input.isDown("shoot") && player.jesterState === 0, "Perda de foco limpa disparos e animação");
  game.update(1.1); check(scene.combat.bullets.length === 0, "Projéteis são removidos automaticamente");
  const bulletPixels = game.renderer.context;
  game.renderer.drawBullet(100, 100, scene.combat.config.bullet);
  check([...bulletPixels.getImageData(100, 99, 1, 1).data].join() === "235,165,40,255" &&
    [...bulletPixels.getImageData(111, 99, 1, 1).data].join() === "255,244,161,255", "Canvas desenha traseira e ponta com paleta exata");
  check(performance.getEntriesByType("resource").filter((r) => r.initiatorType === "img").length === requestsBefore, "Disparos não carregam imagens");
  document.body.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", bubbles: true }));
  game.input.clear();
  const gallery = document.createElement("canvas"); gallery.id = "direction-gallery";
  gallery.width = 1059; gallery.height = 555;
  const gc = gallery.getContext("2d"); gc.fillStyle = "#555"; gc.fillRect(0, 0, 1059, 555);
  for (const [row, direction, code] of [[0, "neutral", null], [1, "up", "KeyW"], [2, "down", "KeyS"]]) {
    game.input.clear(); Object.assign(player.transform, origin);
    if (code) document.body.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true }));
    game.update(.08);
    check(player.visualDirection === direction, `Effective direction ${direction}`);
    key("keydown"); key("keyup"); game.update(.001);
    check(player.jesterState === 1, `Single shot ${direction}`);
    game.update(.12); check(player.jesterState === 0, `Single returns idle ${direction}`);
    key("keydown"); game.update(0); game.update(.08);
    check(player.jesterState === 2, `Continuous alternate ${direction}`);
    const elapsed = scene.combat.elapsed;
    if (code) document.body.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }));
    const nextCode = direction === "up" ? "KeyS" : "KeyW";
    document.body.dispatchEvent(new KeyboardEvent("keydown", { code: nextCode, bubbles: true }));
    game.update(.001);
    check(player.jesterState === 2 && scene.combat.elapsed > elapsed, `Burst survives direction switch ${direction}`);
    for (let frame = 0; frame < 3; frame++) {
      gc.drawImage(player.layers.car[direction][frame], frame * 353, row * 185, 353, 165);
      gc.drawImage(player.layers.jester[direction][frame], frame * 353, row * 185, 353, 165);
      gc.fillStyle = "white"; gc.fillText(`${direction} / ${frame + 1}`, frame * 353 + 10, row * 185 + 178);
    }
  }
  document.body.append(gallery);
  game.input.clear();
  check(performance.getEntriesByType("resource").filter(r => r.initiatorType === "img").length === requestsBefore,
    "Directional transitions use cached images only");
  document.body.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", bubbles: true }));
  let observed = false;
  scene.update = () => { updates++; observed = game.input.wasPressed("moveUp"); };
  game.update(0.016);
  check(observed && !game.input.wasPressed("moveUp"), "Cena recebe borda antes da limpeza ao final do update");
  const field = document.createElement("input"); document.body.append(field); field.focus();
  const formEvent = new KeyboardEvent("keydown", { code: "Space", bubbles: true, cancelable: true });
  field.dispatchEvent(formEvent);
  check(!formEvent.defaultPrevented && !game.input.isDown("shoot") && !game.input.isDown("moveUp"), "Formulários preservados e foco limpa teclas");
  field.remove();
  game.stop();
  const stopped = updates;
  await new Promise((resolve) => setTimeout(resolve, 50));
  check(!game.loop.running && updates === stopped && !game.input.enabled, "Interrupção cancela loop e captura");
  game.resume(); check(game.loop.running, "Retomada disponível"); game.stop();
  let labels = 0;
  const debugLines = [];
  const drawText = game.renderer.drawText.bind(game.renderer);
  game.renderer.drawText = (...args) => { labels++; debugLines.push(args[0]); drawText(...args); };
  game.render(); check(labels === 23, "Debug exibe núcleo, ambiente, jogador, hitbox, limites e disparos");
  check(debugLines.some(line => line.includes("wheels:") && line.includes("FPS")) &&
    debugLines.some(line => ["alvo=", "multiplicador=", "sprite=", "estado=", "delta X="].every(field => line.includes(field))),
    "Debug inclui frequência atual, alvo, multiplicador, sprite, estado e deslocamento efetivo");
  game.config = { ...game.config, debug: false }; labels = 0;
  game.render(); check(labels === 0, "Debug pode ser desativado");
  const pixel = game.renderer.context.getImageData(900, 500, 1, 1).data;
  check(pixel[3] === 255 && pixel[0] !== 255, "Ambiente composto no Canvas real");
  const rect = canvas.getBoundingClientRect();
  check(Math.abs(rect.width / rect.height - 16 / 9) < 0.01, "Apresentação mantém proporção");
  game.destroy(); game.destroy();
  check(!game.input.attached && game.scenes.current === null, "Destruição remove listeners e cena");
  const invalid = new Game(document.createElement("canvas"), { ...gameConfig, canvas: { width: 0, height: 1 } });
  let rejected = false;
  try { await invalid.initialize(); } catch { rejected = true; }
  check(rejected && invalid.destroyed && !invalid.input.attached, "Falha de inicialização limpa recursos");
  results.textContent = `${checks.join("\n")}\n${checks.length} verificações passaram.`;
  document.documentElement.dataset.result = "pass";
} catch (error) {
  game.destroy();
  results.textContent = `${checks.join("\n")}\nFAIL: ${error.stack}`;
  document.documentElement.dataset.result = "fail";
  console.error(error);
}
