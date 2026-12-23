import { rampageAssets } from "../config/rampageConfig.js";

/** Presents match state with the same image nodes that boot preloaded. */
export class HUD {
  constructor(canvas, assets) {
    this.canvas = canvas;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    this.tips = [
      "", touch ? "Arraste para dirigir e atirar" : "WASD para dirigir   •   Espaço para atirar",
      touch ? "Toque no turbo para atropelar" : "Shift para atropelar com o turbo",
      "Pegue o coração!", "Meia-noite na avenida", "Vida cheia? O coração vale 750 pontos",
      "Os ursos perderam a linha", "Frente fria", "Quase lá. Pé embaixo!",
      "Última saída antes do castelo", "A guarda real", "Desvie das faixas vermelhas",
    ];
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

    this.route = document.createElement("div");
    this.route.className = "route";
    this.route.hidden = true;
    this.route.innerHTML = '<div class="objective"><span></span><i></i></div><button class="turbo">Turbo</button><div class="tip"></div>';
    this.objective = this.route.querySelector(".objective");
    this.count = this.route.querySelector("span");
    this.tip = this.route.querySelector(".tip");
    this.turbo = this.route.querySelector("button");
    canvas.replaceWith(this.stage);
    this.stage.append(canvas, this.route, this.root, this.livesRoot, this.pauseButton, this.pauseLabel);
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
    this.route.hidden = false;
    this.pauseButton.hidden = false;
    this.root.hidden = false;
    this.livesRoot.hidden = false;
  }

  updateRoute(waves, turbo, boss) {
    const wave = waves.banner ? waves.announcedWave : waves.currentWave;
    const kills = waves.banner ? 0 : waves.kills;
    const goal = waves.config.waves[wave - 1]?.requiredKills;
    const number = String(wave).padStart(2, "0");
    const label = boss ? "REI RETALHO   " + Math.ceil(100 * boss.hp / boss.maxHP) + "%" :
      goal ? "ONDA " + number + "   •   " + kills + "/" + goal : "CHEFE FINAL";
    if (this.count.textContent !== label) {
      this.objective.toggleAttribute("data-boss", Boolean(boss));
      this.count.textContent = label;
      this.objective.style.setProperty("--progress", boss ? boss.hp / boss.maxHP : Math.min(1, kills / goal || 0));
    }
    const tip = waves.banner && this.tips[wave];
    if (this.tip.textContent !== tip) this.tip.textContent = tip;
    const cooldown = Math.ceil(Math.max(0, turbo.cooldown - 1e-9) * 10);
    if (cooldown !== this.cooldown) {
      this.cooldown = cooldown;
      this.turbo.style.setProperty("--charge", (1 - turbo.cooldown / turbo.recharge) * 100 + "%");
      this.turbo.textContent = turbo.active ? "VROM!" : cooldown ? "TURBO " + Math.ceil(cooldown / 10) : "TURBO";
    }
  }

  updateLives(lives) {
    this.hearts.forEach((heart, index) => {
      if (index < lives) heart.removeAttribute("data-lost");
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
      this.route.inert = this.rampagePaused;
      this.root.toggleAttribute("data-paused", this.rampagePaused);
    }
  }

  hide() {
    this.pauseButton.hidden = true;
    this.route.hidden = true;
    this.root.hidden = true;
    this.livesRoot.hidden = true;
    this.pauseLabel.hidden = true;
  }

  destroy() { this.stage.replaceWith(this.canvas); }
}
