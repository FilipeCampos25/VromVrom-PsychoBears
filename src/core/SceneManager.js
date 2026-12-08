/** Scene hooks are synchronous. Scenes own listener cleanup in exit(). */
export class SceneManager {
  constructor(onChange = () => {}) {
    this.scenes = new Map();
    this.current = null;
    this.currentName = null;
    this.transitioning = false;
    this.onChange = onChange;
  }

  register(name, scene) {
    if (this.scenes.has(name)) throw new Error(`Scene already registered: ${name}`);
    if (!name || !scene || ["enter", "exit", "update", "render"].some((hook) => typeof scene[hook] !== "function")) {
      throw new Error(`Invalid scene lifecycle: ${name}`);
    }
    this.scenes.set(name, scene);
  }

  change(name) {
    if (!this.scenes.has(name)) throw new Error(`Unknown scene: ${name}`);
    if (this.transitioning) throw new Error("Nested scene transitions are not supported.");
    if (this.currentName === name) return;
    this.transitioning = true;
    try {
      this.clear();
      const next = this.scenes.get(name);
      try { next.enter(); }
      catch (error) { next.exit(); throw error; }
      this.current = next;
      this.currentName = name;
      this.onChange(next);
    } finally {
      this.transitioning = false;
    }
  }

  update(deltaTime) { if (!this.transitioning) this.current?.update(deltaTime); }
  render(renderer) { this.current?.render(renderer); }

  clear() {
    const previous = this.current;
    this.current = null;
    this.currentName = null;
    this.onChange(null);
    previous?.exit();
  }
}
