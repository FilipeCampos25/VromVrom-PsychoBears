import { Game } from "./core/Game.js";

try {
  const game = new Game(document.querySelector("#game-canvas"));
  await game.initialize();
  game.start();
} catch (error) {
  console.error("Não foi possível inicializar o jogo:", error);
  const message = document.createElement("p");
  message.setAttribute("role", "alert");
  message.textContent = `Não foi possível carregar o ambiente: ${error.message}`;
  document.querySelector(".game-container").replaceChildren(message);
}
