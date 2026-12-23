import { Game } from "../src/core/Game.js";
import { Renderer } from "../src/core/Renderer.js";
import { gameConfig } from "../src/config/gameConfig.js";
import { Bullet } from "../src/entities/Bullet.js";
import { enemyConfig } from "../src/config/enemyConfig.js";
import { rampageAssets } from "../src/config/rampageConfig.js";
import { Environment } from "../src/world/Environment.js";

async function snapshot(name) {
  if (!location.search.includes("capture")) return;
  game.render();
  await document.fonts.ready;
  window.scrollTo(0, 0);
  document.documentElement.dataset.snapshot = name;
  await new Promise(resolve => {
    const timeout = setTimeout(resolve, 5000);
    window.nextCapture = () => { clearTimeout(timeout); resolve(); };
  });
  delete document.documentElement.dataset.snapshot;
}

const results = document.querySelector("#results");
const canvas = document.querySelector("canvas");
const checks = [];
function check(condition, description) {
  if (!condition) throw new Error(description);
  checks.push(`PASS: ${description}`);
}
const game = new Game(canvas, { ...gameConfig, debug: true });
// Running the harness on the published site must never replace a real high score.
game.storage.save = () => {};
game.storage.best = 0;
game.storage.muted = false;
try {
  const first = game.initialize();
  check(first === game.initialize(), "Inicialização concorrente compartilha a mesma promessa");
  await first;
  check(game.scenes.currentName === "menu" && document.activeElement.matches(".start"), "Menu abre com Jogar em foco");
  document.querySelector(".help").click();
  check(!document.querySelector(".instructions").hidden, "Instruções abrem antes de jogar");
  document.querySelector(".instructions button").click();
  document.querySelector(".start").click();
  check(game.scenes.currentName === "play" && game.boot.status === "ready", "Boot carrega antes de entrar em PlayScene");
  check(canvas.width === 1920 && canvas.height === 1080, "Resolução lógica 1920 x 1080");
  check(game.renderer.context.imageSmoothingEnabled === false, "Suavização configurável");
  check(game.assets.count === 35, "35 imagens reais pré-carregadas, incluindo os cinco assets da Rampage");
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
  game.config = { ...game.config, debug: false };
  await snapshot("opening");
  game.config = { ...game.config, debug: true };
  const initialOffset = environment.road.layer.offsetX;
  let updates = 0;
  const scene = game.scenes.current;
  const originalUpdate = scene.update.bind(scene);
  scene.update = (dt) => { updates++; originalUpdate(dt); };
  game.start(); game.start();
  if (location.search.includes("capture")) {
    await snapshot("audio");
    const { ctx, master } = game.audio;
    check(ctx?.state === "running", "Interação libera Web Audio");
    const analyser = ctx.createAnalyser();
    master.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let peak = 0;
    for (let i = 0; i < 15; i++) {
      await new Promise(resolve => setTimeout(resolve, 30));
      analyser.getFloatTimeDomainData(samples);
      peak = Math.max(peak, ...samples.map(Math.abs));
    }
    check(peak > .001 && peak < 1 && game.audio.step > 0, "Trilha ativa com sinal abaixo da saturação");
    master.disconnect(analyser);
  }
  await new Promise((resolve) => setTimeout(resolve, 750));
  document.documentElement.dataset.fps = game.loop.fps.toFixed(1);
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
  check(scene.paused, "Perda de foco pausa a partida");
  document.querySelector(".game-paused button").click();
  check(!scene.paused && document.activeElement === canvas, "Retomar devolve o foco ao jogo");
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
  game.render(); check(labels === 25 + scene.enemies.enemies.length + Number(Boolean(scene.waves.banner)),
    "Debug exibe núcleo, ambiente, jogador, hitbox, limites e disparos");
  check(debugLines.some(line => line.includes("Segmentos (esquerda -> direita):") && line.includes("[road")),
    "Debug identifica variantes, ordem, número e posição dos segmentos");
  check(debugLines.some(line => line.includes("wheels:") && line.includes("FPS")) &&
    debugLines.some(line => ["alvo=", "multiplicador=", "sprite=", "estado=", "delta X="].every(field => line.includes(field))),
    "Debug inclui frequência atual, alvo, multiplicador, sprite, estado e deslocamento efetivo");
  game.config = { ...game.config, debug: false }; labels = 0;
  game.render(); check(labels === Number(Boolean(scene.waves.banner)), "Debug pode ser desativado");
  const pixel = game.renderer.context.getImageData(900, 500, 1, 1).data;
  check(pixel[3] === 255 && pixel[0] !== 255, "Ambiente composto no Canvas real");
  const rect = canvas.getBoundingClientRect();
  check(Math.abs(rect.width / rect.height - 16 / 9) < 0.01, "Apresentação mantém proporção");
  const roadEnvironment = new Environment(game.assets);
  roadEnvironment.setSnowEnabled(false);
  const roadGallery = document.createElement("canvas");
  roadGallery.id = "road-gallery"; roadGallery.width = 1920; roadGallery.height = 720;
  document.body.append(roadGallery);
  const galleryContext = roadGallery.getContext("2d");
  let pairIndex = 0;
  for (const a of roadEnvironment.road.options) for (const b of roadEnvironment.road.options) {
    if (a === b) continue;
    roadEnvironment.road.segments = [a, b];
    roadEnvironment.road.distance = a.width / 2;
    game.renderer.beginFrame();
    roadEnvironment.renderBehindEntities(game.renderer);
    const x = (pairIndex % 3) * 640, y = Math.floor(pairIndex / 3) * 360;
    galleryContext.drawImage(canvas, x, y, 640, 360);
    galleryContext.fillStyle = "white"; galleryContext.font = "20px sans-serif";
    galleryContext.fillText(`${a.id} -> ${b.id}`, x + 12, y + 24);
    pairIndex++;
  }
  check(pairIndex === 6, "Seis transições entre variantes reais renderizadas para inspeção");
  for (let i = 0; i < 100; i++) {
    roadEnvironment.update(3);
    check(roadEnvironment.road.segments[0].id !== roadEnvironment.road.segments[1].id,
      `Transição ${i + 1} sem repetição imediata`);
  }
  check(performance.getEntriesByType("resource").filter((r) => r.initiatorType === "img").length === requestsBefore,
    "Transições reutilizam exclusivamente as imagens pré-carregadas");
  scene.restart();
  for (const { id } of enemyConfig.assets) {
    const image = game.assets.getImage(id);
    check(image.complete && image.naturalWidth === 165 && image.naturalHeight === 165, `Enemy loaded: ${id}`);
  }
  const enemyGallery = document.createElement("canvas");
  enemyGallery.id = "enemy-gallery"; enemyGallery.width = 990; enemyGallery.height = 210;
  const eg = enemyGallery.getContext("2d");
  eg.fillStyle = "#d4d9df"; eg.fillRect(0, 0, 990, 210);
  enemyConfig.assets.forEach(({id}, index) => {
    eg.drawImage(game.assets.getImage(id), index * 165, 0);
    eg.fillStyle = "#202020"; eg.font = "15px monospace"; eg.fillText(id, index * 165 + 8, 190);
  });
  document.body.append(enemyGallery);
  check(scene.waves.banner === "WAVE 01" && !scene.enemies.create(), "WAVE 01 bloqueia geração durante o aviso");
  debugLines.length = 0;
  game.render();
  const bannerOnly = debugLines.length === 1 && debugLines[0] === "ONDA 01";
  originalUpdate(2);
  debugLines.length = 0;
  game.render();
  check(bannerOnly && debugLines.length === 0, "Aviso de wave temporário sem contador fixo no Canvas");
  const target = scene.enemies.create();
  check(target.x > 1920 && target.y >= 510 && target.y + 165 <= 1056, "Enemy spawns outside viewport inside road");
  for (let i = 0; i < 5; i++) {
    target.transform.x = 600; target.transform.y = 600;
    target.update(.1); target.stepDuration = .1;
    const bullet = new Bullet(400, 650, scene.combat.config.bullet); bullet.update(.1);
    scene.combat.bullets = [bullet]; scene.combat.resolveHits([target], scene.waves, 1920);
    check(target.hp === 250 - 50 * (i + 1) && !bullet.active, `Real scene hit ${i + 1}`);
  }
  scene.enemies.cleanup();
  check(scene.waves.score === 100 && scene.waves.kills === 1 && scene.enemies.enemies.length === 0, "One kill awards 100 and removes target");
  check(scene.rampage.points === 25, "A eliminação real alimenta a Rampage como Tier 1");
  const reachKillLimit = () => {
    const pending = scene.waves.definition.requiredKills - scene.waves.kills;
    for (let i = 0; i < pending; i++) {
      const enemy = scene.enemies.create();
      enemy.takeDamage(enemy.hp);
      scene.waves.recordKill(enemy);
      scene.enemies.cleanup();
    }
    originalUpdate(0);
  };
  reachKillLimit();
  check(scene.waves.banner === "WAVE 02" && scene.waves.currentWave === 1, "Próxima wave aparece após a última eliminação");
  originalUpdate(2);
  const originalRandom = scene.enemies.random;
  scene.enemies.random = () => .9;
  const wave2 = scene.enemies.create();
  scene.enemies.random = originalRandom;
  check(wave2.wave === 2 && wave2.tier === 2 && wave2.animator.frames[0] === game.assets.getImage("enemy-2-1"),
    "Wave 02 pode gerar um Tier 2 com as imagens pré-carregadas");
  wave2.takeDamage(wave2.hp);
  scene.waves.recordKill(wave2);
  scene.enemies.cleanup();

  const filtered = new Renderer(document.createElement("canvas"));
  filtered.initialize({ width: 2, height: 1 });
  const swatch = document.createElement("canvas");
  swatch.width = swatch.height = 1;
  const swatchContext = swatch.getContext("2d");
  swatchContext.fillStyle = "#f00";
  swatchContext.fillRect(0, 0, 1, 1);
  filtered.drawImage(swatch, 0, 0, 1, 1, "grayscale(1)");
  filtered.drawImage(swatch, 1, 0, 1, 1);
  const filteredPixels = filtered.context.getImageData(0, 0, 2, 1).data;
  check(filteredPixels[0] === filteredPixels[1] && filteredPixels[1] === filteredPixels[2] &&
    filteredPixels[4] === 255 && filteredPixels[5] === 0,
    "Filtro do inimigo preserva as cores do desenho seguinte");

  const completions = [];
  canvas.addEventListener("wavescomplete", ({ detail }) => completions.push(detail));
  for (let wave = 2; wave <= 10; wave++) {
    reachKillLimit();
    if (wave < 10) originalUpdate(2);
  }
  check(scene.waves.banner === "BOSS FIGHT" && completions.length === 0, "BOSS FIGHT aparece antes do evento");
  originalUpdate(2);
  originalUpdate(3);
  check(completions.length === 1 && completions[0].wave === 10 && completions[0].score === scene.waves.score,
    "O Canvas emite um único wavescomplete após a décima wave");
  const victories = [];
  canvas.addEventListener("victory", e => victories.push(e.detail));
  originalUpdate(1.8);
  originalUpdate(.5);
  check(scene.boss.state === "warn" && game.audio.track === "boss", "Chefe anuncia o ataque e troca de música");
  await snapshot("boss");
  scene.boss.takeDamage(scene.boss.hp);
  originalUpdate(0);
  originalUpdate(2);
  game.render();
  check(victories.length === 1 && victories[0].won && !document.querySelector(".game-over").hidden,
    "Vitória mostra resultado distinto e dispara evento uma vez");
  check(game.storage.best >= victories[0].score, "Recorde atualizado na vitória");
  await snapshot("victory");
  document.querySelector('[data-action="restart"]').click();
  check(!scene.boss && !scene.result && scene.lives === 3, "Reinício após a vitória descarta o chefe");
  check(scene.waves.score === 0 && scene.waves.currentWave === 1 && scene.enemies.enemies.length === 0 && scene.combat.bullets.length === 0, "Restart resets entire match");
  const hud = document.querySelector(".rampage-hud");
  const frame = hud.querySelector(".rampage-frame");
  check(frame === game.assets.getImage(rampageAssets.frame.id) && getComputedStyle(frame).imageRendering === "pixelated",
    "HUD usa a moldura pré-carregada e preserva o pixel art");
  const box = (node) => node.getBoundingClientRect().toJSON();
  const sameBox = (a, b) => ["x", "y", "width", "height"].every(key => a[key] === b[key]);
  const frameBox = box(frame);
  const firstPortraitBox = box(hud.querySelector(".rampage-portrait img:not([hidden])"));
  const canvasBox = box(canvas);
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.right <= b.right && a.bottom <= b.bottom;
  check(within(frameBox, canvasBox) && Math.abs(frameBox.width / frameBox.height - 3) < 0.01 &&
    Math.abs(firstPortraitBox.width - firstPortraitBox.height) < 0.05, "Moldura fica sobre o Canvas e o retrato ocupa um quadrado");
  for (const [selector, left, top] of [
    [".rampage-portrait", .067, .322], [".rampage-track", .236, .582],
    [".rampage-score", .646, .572], [".rampage-multiplier", .896, .55],
  ]) {
    const overlay = box(hud.querySelector(selector));
    check(within(overlay, frameBox) && Math.abs((overlay.x - frameBox.x) / frameBox.width - left) < .001 &&
      Math.abs((overlay.y - frameBox.y) / frameBox.height - top) < .001, `Sobreposição proporcional ${selector}`);
  }
  const colors = new Set();
  for (const [index, level] of scene.rampage.config.levels.entries()) {
    scene.rampage.points = level.minPoints;
    game.render();
    check(hud.querySelector(".rampage-multiplier").textContent === String(index + 1), `HUD exibe multiplicador ${index + 1}`);
    colors.add(getComputedStyle(hud).getPropertyValue("--rampage-color"));
  }
  for (const [points, portraitIndex] of [[219, 1], [220, 2], [384, 2], [385, 3], [549.99, 3], [550, 4]]) {
    scene.rampage.points = points;
    game.render();
    const portrait = hud.querySelector(".rampage-portrait img:not([hidden])");
    check(portrait === game.assets.getImage(rampageAssets.portraits[portraitIndex - 1].id) &&
      sameBox(box(portrait), firstPortraitBox) && sameBox(box(frame), frameBox),
      `HUD exibe retrato ${portraitIndex} aos ${points} pontos`);
  }
  scene.waves.score = 12345;
  game.render();
  const fill = hud.querySelector(".rampage-fill");
  check(colors.size === 5, "Cada nível define sua cor de preenchimento");
  check(hud.querySelector(".rampage-score").textContent === "12345", "HUD exibe a pontuação total");
  check(fill.style.getPropertyValue("--rampage-fill") === "1", "A barra fica cheia aos 550 pontos");
  check(getComputedStyle(fill).animationName === "rampage-pulse", "O nível máximo ativa a animação");
  const observer = new MutationObserver(() => {});
  observer.observe(hud, { subtree: true, attributes: true, childList: true, characterData: true });
  game.render();
  check(observer.takeRecords().length === 0, "Renderizar o mesmo estado não escreve no DOM");
  observer.disconnect();

  scene.update = originalUpdate;
  originalUpdate(2);
  game.start();
  const togglePause = () => {
    for (const type of ["keydown", "keyup"]) {
      document.body.dispatchEvent(new KeyboardEvent(type, { code: "Escape", bubbles: true }));
    }
    game.update(0);
    game.render();
  };
  togglePause();
  await snapshot("pause");
  const pausedRoad = scene.environment.road.layer.offsetX;
  game.update(1);
  check(scene.rampage.points === 550 && scene.environment.road.layer.offsetX === pausedRoad &&
    !document.querySelector(".game-paused").hidden &&
    getComputedStyle(fill).animationPlayState === "paused", "Escape pausa a pista e o efeito visual");
  togglePause();
  game.update(.1);
  check(scene.rampage.points === 550 && scene.environment.road.layer.offsetX !== pausedRoad &&
    document.querySelector(".game-paused").hidden, "Escape retoma a partida com a Rampage intacta");
  game.stop();
  scene.restart();
  check(scene.rampage.points === 0 && hud.dataset.level === "1" && fill.style.getPropertyValue("--rampage-fill") === "0",
    "Reiniciar também limpa imediatamente o HUD da Rampage");

  const hearts = [...document.querySelectorAll(".life-heart")];
  const visibleHearts = () => hearts.filter(heart => heart.hasAttribute("data-filled")).length;
  const heartBounds = () => JSON.stringify(hearts.map(heart => heart.getBoundingClientRect().toJSON()));
  const initialHeartBounds = heartBounds();
  check(hearts.length === 3 && visibleHearts() === 3, "HUD inicia com três corações");
  const overlay = document.querySelector(".game-over");
  const menu = document.querySelector(".main-menu");
  const deathResults = [];
  canvas.addEventListener("playerdeath", ({ detail }) => deathResults.push(detail));
  game.start();
  game.update(2);
  const firstContact = scene.enemies.create();
  firstContact.speed = 0;
  firstContact.transform.x = scene.player.hitbox.x - firstContact.config.hitbox.offsetX;
  firstContact.transform.y = scene.player.hitbox.y - firstContact.config.hitbox.offsetY;
  game.update(0);
  check(visibleHearts() === 2 && heartBounds() === initialHeartBounds &&
    getComputedStyle(hearts[2], "::before").animationName === "heart-lost",
  "Contato escurece e anima somente o coração perdido sem mudar sua posição");
  game.update(.125);
  const blinkDraws = [];
  scene.player.render({ drawImage: (...args) => blinkDraws.push(args) }, scene.playerOpacity);
  check(blinkDraws.every(args => args[6] > 0 && args[6] < 1 && args[6] === blinkDraws[0][6]),
    "Carro e personagem piscam juntos durante a invulnerabilidade");
  filtered.context.clearRect(0, 0, 2, 1);
  filtered.drawImage(swatch, 0, 0, 1, 1, "none", 0.5);
  filtered.drawImage(swatch, 1, 0, 1, 1);
  const blinkPixels = filtered.context.getImageData(0, 0, 2, 1).data;
  check(blinkPixels[3] === 128 && blinkPixels[7] === 255, "Opacidade do jogador não afeta desenhos posteriores");

  const finishMatch = () => {
    const lives = scene.lives;
    for (let i = 0; i < lives; i++) {
      game.update(scene.invulnerabilityRemaining);
      scene.takeDamage();
    }
  };
  finishMatch();
  check(visibleHearts() === 0 && !overlay.hidden && overlay.querySelector("h1").textContent === "GAME OVER" &&
    overlay.querySelector('[data-stat="score"]').textContent === "0" &&
    overlay.querySelector('[data-stat="wave"]').textContent === "1" &&
    overlay.querySelector('[data-stat="totalKills"]').textContent === "0" &&
    overlay.querySelector('[data-stat="highestMultiplier"]').textContent === "1×",
  "Game Over mostra os quatro valores finais");
  const overlayBounds = overlay.getBoundingClientRect();
  const restart = overlay.querySelector('[data-action="restart"]');
  const menuButton = overlay.querySelector('[data-action="menu"]');
  check([restart, menuButton].every(button => {
    const box = button.getBoundingClientRect();
    return box.top >= overlayBounds.top && box.bottom <= overlayBounds.bottom;
  }), "As duas ações do Game Over cabem na área de jogo");
  scene.takeDamage();
  const endKey = new KeyboardEvent("keydown", { code: "Space", bubbles: true, cancelable: true });
  canvas.dispatchEvent(endKey);
  check(deathResults.length === 1 && !game.input.enabled && !endKey.defaultPrevented &&
    document.activeElement === restart, "Game Over dispara uma vez, bloqueia disparos e foca Reiniciar");
  const generation = game.loop.generation;
  restart.click();
  check(overlay.hidden && visibleHearts() === 3 && hearts.every(heart => !heart.hasAttribute("data-lost")) &&
    game.loop.generation === generation && game.input.enabled && document.activeElement === canvas,
  "Reiniciar repõe corações e controles no mesmo loop");
  finishMatch();
  menuButton.click();
  check(deathResults.length === 2 && overlay.hidden && !menu.hidden && hud.hidden &&
    game.scenes.currentName === "menu" && !game.input.enabled, "Menu principal descarta a partida encerrada");
  menu.querySelector("button").click();
  check(menu.hidden && !hud.hidden && visibleHearts() === 3 && game.scenes.currentName === "play" &&
    game.loop.generation === generation && game.input.enabled && !scene.result && scene.waves.currentWave === 1,
  "Jogar no menu inicia uma partida limpa com o mesmo loop");
  game.stop();
  check(performance.getEntriesByType("resource").filter(r => r.initiatorType === "img").length === requestsBefore, "Enemy animation and waves issue no new image requests");
  if (location.search.includes("capture") && innerWidth === 1280) {
    const { drive } = await import("./drive.mjs");
    const captured = new Set();
    const sample = (run, frame) => {
      const key = run.boss?.buttons.length ? "buttons" :
        run.pickup ? "heart" : run.turbo.active ? "turbo" : run.waves.currentWave;
      if (frame % 30 || captured.has(key) || run.waves.banner && !run.pickup) return;
      if (key === "heart" && run.pickup.x > 1550) return;
      if (typeof key === "number" && run.enemies.enemies.length === 0) return;
      game.renderer.beginFrame();
      run.render(game.renderer);
      captured.add(key);
    };
    const run = drive(2, .15, 60, { assets: game.assets, sample });
    check(run.won && captured.has("buttons") && captured.has("heart") && captured.has("turbo") &&
      captured.has(1) && captured.has(10), "Simulação completa com amostras reais de todas as mecânicas");
  }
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
