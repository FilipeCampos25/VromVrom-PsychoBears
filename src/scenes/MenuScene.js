import { TitleEffects } from "../ui/TitleEffects.js";

export const titleAsset = { id: "title", src: "./assets/sprites/environment/menu_start/Menu.png" };

export const guide = `
  <p>Sobreviva a 10 ondas e enfrente o Rei Retalho.</p>
  <p><kbd>WASD</kbd> ou <kbd>← ↑ ↓ →</kbd> para dirigir<br>
  Segure <kbd>Espaço</kbd> para atirar • <kbd>Esc</kbd> para pausar</p>
  <p><kbd>Shift</kbd> ativa o turbo para atropelar os ursos.<br>No celular, arraste para dirigir e atirar.</p>
  <p>Alinhe a janela com os ursos. A Rampage multiplica seus pontos. No nível 5×, você atira mais rápido.</p>`;

export class MenuScene {
  constructor(stage, image, storage, onPlay) {
    this.storage = storage;
    this.root = stage.ownerDocument.createElement("section");
    this.root.className = "main-menu";
    this.root.hidden = true;
    this.root.setAttribute("aria-label", "Vrom Vrom • Psycho Bears");
    this.root.innerHTML = `
      <button class="start" aria-label="Jogar (Enter)">
        <svg class="title-filter" aria-hidden="true" width="0" height="0">
          <filter id="title-ink" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
            <feConvolveMatrix order="3" kernelMatrix="0 -1 0 -1 11 -1 0 -1 0" divisor="7" preserveAlpha="true"/>
          </filter>
        </svg>
        <span class="title-shine"></span>
      </button>
      <div class="title-tools">
        <div class="record">RECORDE <b></b></div>
        <button class="help">Como jogar</button>
      </div>
      <div class="game-overlay instructions" hidden>
        <div class="game-overlay-panel">
          <h1>Como jogar</h1>
          ${guide}
          <button>Voltar</button>
        </div>
      </div>`;
    this.playButton = this.root.querySelector(".start");
    image.alt = "";
    this.playButton.prepend(image);
    this.effects = new TitleEffects(this.playButton);
    this.playButton.addEventListener("click", onPlay);
    this.playButton.onkeydown = event => { if (event.repeat && ["Enter", "Space"].includes(event.code)) event.preventDefault(); };
    const help = this.root.querySelector(".help");
    const back = this.root.querySelector(".instructions button");
    const toggle = (show) => {
      this.root.querySelector(".instructions").hidden = !show;
      this.root.querySelector(".title-tools").inert = show;
      this.playButton.inert = show;
      (show ? back : this.playButton).focus({ preventScroll: true });
    };
    help.onclick = () => toggle(true);
    back.onclick = () => toggle(false);
    this.root.onkeydown = (event) => {
      if (event.code === "Escape") toggle(false);
    };
    stage.append(this.root);
  }

  enter() {
    this.root.querySelector(".record b").textContent = String(this.storage.best).padStart(6, "0");
    this.root.hidden = false;
    this.playButton.focus({ preventScroll: true });
  }
  exit() { this.root.hidden = true; }
  update(dt) {
    if (!this.playButton.inert) this.effects.update(dt);
  }
  render() {}
}
