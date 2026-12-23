/** Displays the result over the frozen match. */
export class GameOverScene {
  constructor(stage, { onRestart, onMenu, storage }) {
    this.storage = storage;
    this.root = stage.ownerDocument.createElement("section");
    this.root.className = "game-overlay game-over";
    this.root.hidden = true;
    this.root.setAttribute("aria-labelledby", "game-over-title");
    this.root.innerHTML = `
      <div class="game-overlay-panel">
        <h1 id="game-over-title">GAME OVER</h1>
        <p class="ending" hidden></p>
        <p class="record"></p>
        <dl class="game-over-stats">
          <div><dt>Pontuação final</dt><dd data-stat="score"></dd></div>
          <div><dt>Onda alcançada</dt><dd data-stat="wave"></dd></div>
          <div><dt>Inimigos eliminados</dt><dd data-stat="totalKills"></dd></div>
          <div><dt>Maior Rampage</dt><dd data-stat="highestMultiplier"></dd></div>
        </dl>
        <div class="game-overlay-actions">
          <button type="button" data-action="restart">Reiniciar</button>
          <button type="button" data-action="menu">Menu principal</button>
        </div>
      </div>
    `;
    // Holding fire during defeat must not activate the focused restart button.
    this.root.onkeydown = event => {
      if (event.repeat && (event.code === "Space" || event.code === "Enter")) event.preventDefault();
    };
    this.stats = this.root.querySelectorAll("[data-stat]");
    this.restartButton = this.root.querySelector('[data-action="restart"]');
    this.restartButton.addEventListener("click", onRestart);
    this.root.querySelector('[data-action="menu"]').addEventListener("click", onMenu);
    stage.append(this.root);
  }

  show(result) {
    this.root.querySelector("h1").textContent = result.won ? "VITÓRIA!" : "GAME OVER";
    const ending = this.root.querySelector(".ending");
    ending.hidden = !result.won;
    if (result.won) ending.textContent = "Sobrou só o enchimento. Bônus de fuga +" + result.bonus;
    const best = this.storage.record(result.score);
    this.root.querySelector(".record").textContent = (best ? "NOVO RECORDE  " : "RECORDE  ") + this.storage.best;
    for (const stat of this.stats) {
      const key = stat.dataset.stat;
      stat.textContent = key === "highestMultiplier" ? `${result[key]}×` : result[key];
    }
    this.root.hidden = false;
    this.restartButton.focus({ preventScroll: true });
  }

  hide() { this.root.hidden = true; }
}
