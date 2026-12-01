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
  check(game.assets.count === 3, "Três imagens reais carregadas");
  const environment = game.scenes.current.environment;
  check(environment.layers[1].image === environment.layers[3].image, "Neve compartilha a mesma referência");
  const probe = document.createElement("canvas"); probe.width = 1920; probe.height = 1080;
  const ctx = probe.getContext("2d");
  ctx.drawImage(game.assets.getImage("road"), 0, 0);
  check(ctx.getImageData(300, 0, 1, 1).data[3] === 0 && ctx.getImageData(300, 1000, 1, 1).data[3] === 255,
    "Estrada preserva transparência superior e asfalto opaco");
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
  // Exercise the existing keyboard infrastructure without adding input capture to the preview.
  check(!game.input.enabled, "Prévia do ambiente não captura ações de gameplay");
  game.input.setEnabled(true);
  const event = new KeyboardEvent("keydown", { code: "KeyW", bubbles: true, cancelable: true });
  document.body.dispatchEvent(event);
  check(event.defaultPrevented && game.input.isDown("moveUp"), "Teclado real reconhece ação e bloqueia padrão");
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
  const drawText = game.renderer.drawText.bind(game.renderer);
  game.renderer.drawText = (...args) => { labels++; drawText(...args); };
  game.render(); check(labels === 12, "Debug exibe núcleo, carregamento e quatro camadas");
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
