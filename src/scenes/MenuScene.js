export class MenuScene {
  constructor(stage, onPlay) {
    this.root = stage.ownerDocument.createElement("section");
    this.root.className = "game-overlay main-menu";
    this.root.hidden = true;
    this.root.setAttribute("aria-labelledby", "main-menu-title");
    this.root.innerHTML = `
      <div class="game-overlay-panel">
        <h1 id="main-menu-title">Vrom Vrom Psycho Bears</h1>
        <div class="game-overlay-actions"><button type="button">Jogar</button></div>
      </div>
    `;
    this.playButton = this.root.querySelector("button");
    this.playButton.addEventListener("click", onPlay);
    stage.append(this.root);
  }

  enter() {
    this.root.hidden = false;
    this.playButton.focus();
  }
  exit() { this.root.hidden = true; }
  update() {}
  render() {}
}
