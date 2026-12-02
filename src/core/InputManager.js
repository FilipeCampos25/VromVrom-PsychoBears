import { keybindings } from "../config/keybindings.js";

/** Keyboard state only; action edges describe aggregate bindings, not key repeats. */
export class InputManager {
  constructor({ bindings = keybindings, target = window, surface = null } = {}) {
    this.bindings = bindings;
    this.target = target;
    this.surface = surface;
    this.codes = new Set(Object.values(bindings).flat());
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.clearVersion = 0;
    this.enabled = false;
    this.attached = false;
    this.onKeyDown = (event) => this.handleKey(event, true);
    this.onKeyUp = (event) => this.handleKey(event, false);
    this.onBlur = () => this.clear();
    this.onFocus = (event) => { if (!this.acceptsTarget(event.target)) this.clear(); };
  }

  attach() {
    if (this.attached) return;
    this.target.addEventListener("keydown", this.onKeyDown);
    this.target.addEventListener("keyup", this.onKeyUp);
    this.target.addEventListener("blur", this.onBlur);
    this.target.addEventListener("focusin", this.onFocus);
    this.attached = true;
  }

  acceptsTarget(target) {
    return target === this.target || target === this.surface ||
      target === this.target.document || target === this.target.document?.body;
  }

  handleKey(event, isDown) {
    if (!this.enabled || !this.codes.has(event.code)) return;
    const accepted = this.acceptsTarget(event.target) && !event.isComposing &&
      !event.ctrlKey && !event.metaKey && !event.altKey;
    if (isDown && !accepted) return;
    if (accepted) event.preventDefault();
    const before = new Set(this.getPressedActions());
    if (isDown) this.down.add(event.code);
    else this.down.delete(event.code);
    for (const action of Object.keys(this.bindings)) {
      const after = this.isDown(action);
      if (!before.has(action) && after) this.pressed.add(action);
      if (before.has(action) && !after) this.released.add(action);
    }
  }

  isDown(action) { return this.bindings[action]?.some((code) => this.down.has(code)) ?? false; }
  wasPressed(action) { return this.pressed.has(action); }
  wasReleased(action) { return this.released.has(action); }
  getPressedActions() { return Object.keys(this.bindings).filter((action) => this.isDown(action)); }
  endFrame() { this.pressed.clear(); this.released.clear(); }
  clear() { this.down.clear(); this.endFrame(); this.clearVersion++; }
  setEnabled(enabled) { this.enabled = enabled; if (!enabled) this.clear(); }

  destroy() {
    this.target.removeEventListener("keydown", this.onKeyDown);
    this.target.removeEventListener("keyup", this.onKeyUp);
    this.target.removeEventListener("blur", this.onBlur);
    this.target.removeEventListener("focusin", this.onFocus);
    this.attached = false;
    this.setEnabled(false);
  }
}
