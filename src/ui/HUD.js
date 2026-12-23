import { rampageAssets } from "../config/rampageConfig.js";

/** Presents match state with the same image nodes that boot preloaded. */
export class HUD {
  constructor(canvas, assets) {
    this.canvas = canvas;
    const document = canvas.ownerDocument;
    this.stage = document.createElement("div");
    this.stage.className = "game-stage";

    this.root = document.createElement("div");
    this.root.className = "rampage-hud";
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="rampage-portrait"></div>
      <div class="rampage-track" role="meter" aria-label="Rampage" aria-valuemin="0">
        <div class="rampage-fill"></div>
      </div>
      <span class="rampage-score" aria-label="Pontuação"></span>
      <span class="rampage-multiplier" aria-label="Multiplicador"></span>
    `;
    const frame = assets.getImage(rampageAssets.frame.id);
    frame.className = "rampage-frame";
    frame.alt = "";
    this.root.prepend(frame);
    this.portraits = rampageAssets.portraits.map(({ id }) => {
      const portrait = assets.getImage(id);
      portrait.alt = "";
      portrait.hidden = true;
      return portrait;
    });
    this.root.querySelector(".rampage-portrait").append(...this.portraits);
    this.track = this.root.querySelector(".rampage-track");
    this.fill = this.root.querySelector(".rampage-fill");
    this.score = this.root.querySelector(".rampage-score");
    this.multiplier = this.root.querySelector(".rampage-multiplier");
    this.pauseLabel = document.createElement("section");
    this.pauseLabel.className = "game-overlay game-paused";
    this.pauseLabel.hidden = true;
    this.pauseButton = document.createElement("button");
    this.pauseButton.className = "pause-button";
    this.pauseButton.hidden = true;
    this.pauseButton.setAttribute("aria-label", "Pausar (Esc)");
    this.pauseButton.textContent = "Ⅱ";

    this.livesRoot = document.createElement("div");
    this.livesRoot.className = "lives-hud";
    this.livesRoot.hidden = true;
    this.livesStatus = document.createElement("span");
    this.livesStatus.className = "lives-status";
    this.livesStatus.setAttribute("role", "status");
    this.hearts = [];
    this.livesRoot.append(this.livesStatus);

    canvas.replaceWith(this.stage);
    this.stage.append(canvas, this.root, this.livesRoot, this.pauseButton, this.pauseLabel);
  }

  show(rampage, score, lives, maxLives) {
    if (this.hearts.length !== maxLives) {
      this.hearts = Array.from({ length: maxLives }, () => {
        const heart = this.canvas.ownerDocument.createElement("span");
        heart.className = "life-heart";
        heart.setAttribute("aria-hidden", "true");
        return heart;
      });
      this.livesRoot.replaceChildren(this.livesStatus, ...this.hearts);
    }
    for (const heart of this.hearts) heart.removeAttribute("data-lost");
    this.currentLives = null;
    this.updateLives(lives);
    this.track.setAttribute("aria-valuemax", rampage.config.maxPoints);
    this.update(rampage, score, false);
    this.pauseButton.hidden = false;
    this.root.hidden = false;
    this.livesRoot.hidden = false;
  }

  updateLives(lives) {
    this.hearts.forEach((heart, index) => {
      heart.toggleAttribute("data-filled", index < lives);
      if (this.currentLives !== null && index >= lives && index < this.currentLives) {
        heart.setAttribute("data-lost", "");
      }
    });
    this.livesStatus.textContent = `Vidas: ${lives} de ${this.hearts.length}`;
    this.currentLives = lives;
  }

  update(rampage, score, paused, finished = false) {
    const { level, portrait, fill } = rampage;
    if (this.currentLevel !== level) {
      this.multiplier.textContent = level.multiplier;
      this.root.dataset.level = level.multiplier;
      this.currentLevel = level;
    }
    if (this.currentPortrait !== portrait) {
      if (this.currentPortrait) this.portraits[this.currentPortrait - 1].hidden = true;
      this.portraits[portrait - 1].hidden = false;
      this.currentPortrait = portrait;
    }
    const points = Math.floor(rampage.points);
    if (this.currentFill !== fill) {
      this.fill.style.setProperty("--rampage-fill", fill);
      this.currentFill = fill;
    }
    if (this.currentPoints !== points) {
      this.track.setAttribute("aria-valuenow", points);
      this.currentPoints = points;
    }
    if (this.currentScore !== score) {
      this.score.textContent = score;
      this.currentScore = score;
    }
    if (this.paused !== paused) {
      this.pauseLabel.hidden = !paused;
      this.livesRoot.toggleAttribute("data-paused", paused);
      this.paused = paused;
    }
    if (this.rampagePaused !== (paused || finished)) {
      this.rampagePaused = paused || finished;
      this.root.toggleAttribute("data-paused", this.rampagePaused);
    }
  }

  hide() {
    this.pauseButton.hidden = true;
    this.root.hidden = true;
    this.livesRoot.hidden = true;
    this.pauseLabel.hidden = true;
  }

  destroy() { this.stage.replaceWith(this.canvas); }
}
