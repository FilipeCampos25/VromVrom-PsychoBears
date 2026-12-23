/** Activate audio only from a user gesture, including the title's Enter key. */
export class SoundControls {
  constructor(stage, audio) {
    this.events = new AbortController();
    const options = { signal: this.events.signal, capture: true };
    const buttons = [".title-tools", ".game-paused .game-overlay-actions"].map(selector => {
      const button = document.createElement("button");
      stage.querySelector(selector).append(button);
      button.onclick = () => toggle();
      return button;
    });
    const refresh = () => {
      for (const button of buttons) {
        button.textContent = audio.storage.muted ? "Som off" : "Som on";
        button.setAttribute("aria-pressed", String(!audio.storage.muted));
        button.title = "Alternar som (M)";
      }
    };
    const toggle = () => { audio.toggle(); refresh(); };
    refresh();
    stage.addEventListener("pointerdown", () => audio.unlock(), options);
    window.addEventListener("keydown", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (!stage.contains(event.target) && event.target !== document.body) return;
      if (event.code === "KeyM") toggle();
      else audio.unlock();
    }, options);
  }
  destroy() { this.events.abort(); }
}
