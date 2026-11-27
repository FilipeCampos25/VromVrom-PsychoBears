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
  check(game.scenes.currentName === "validation", "Boot termina na cena provisória");
  check(canvas.width === 960 && canvas.height === 540, "Resolução lógica 960 x 540");
  check(game.renderer.context.imageSmoothingEnabled === false, "Suavização configurável");
  let updates = 0;
  const scene = game.scenes.current;
  scene.update = () => updates++;
  game.start(); game.start();
  await new Promise((resolve) => setTimeout(resolve, 750));
  check(updates > 1 && game.loop.fps > 0, "requestAnimationFrame real atualiza e calcula FPS");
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
  game.render(); check(labels === 6, "Debug exibe seis indicadores");
  game.config = { ...game.config, debug: false }; labels = 0;
  game.render(); check(labels === 0, "Debug pode ser desativado");
  const pixel = game.renderer.context.getImageData(900, 500, 1, 1).data;
  check(pixel[0] === 255 && pixel[3] === 255, "Fundo configurado desenhado no Canvas real");
  const rect = canvas.getBoundingClientRect();
  check(Math.abs(rect.width / rect.height - 960 / 540) < 0.01, "Apresentação mantém proporção");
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
