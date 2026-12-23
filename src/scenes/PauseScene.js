import { guide } from "./MenuScene.js";

export class PauseScene {
  constructor(hud, play, actions) {
    const { pauseLabel, canvas } = hud;
    pauseLabel.innerHTML = `
      <div class="game-overlay-panel">
        <h1>Pausa</h1>
        ${guide}
        <div class="game-overlay-actions">
          <button>Continuar</button>
          <button>Reiniciar</button>
          <button>Menu</button>
        </div>
      </div>`;
    const [resume, restart, menu] = pauseLabel.querySelectorAll("button");
    resume.onclick = () => play.setPaused(false);
    restart.onclick = actions.onRestart;
    menu.onclick = actions.onMenu;
    pauseLabel.onkeydown = (event) => {
      if (event.repeat && event.code === "Space") event.preventDefault();
      if (event.code === "Escape") {
        event.stopPropagation();
        if (!event.repeat) resume.click();
      }
    };
    hud.pauseButton.onclick = () => play.setPaused(true);
    play.onPause = (paused) => {
      hud.update(play.rampage, play.waves.score, paused);
      (paused ? resume : canvas).focus({ preventScroll: true });
    };
  }
}
