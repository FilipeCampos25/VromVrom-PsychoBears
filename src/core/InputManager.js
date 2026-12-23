import { keybindings } from "../config/keybindings.js";

/** Keyboard and pointer state; action edges describe aggregate bindings, not key repeats. */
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
    this.onPointerDown = (event) => {
      if (!this.enabled || event.button !== 0 || this.pointer) return;
      event.preventDefault();
      this.surface.focus({ preventScroll: true });
      this.surface.setPointerCapture(event.pointerId);
      this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
      this.pressed.add("shoot");
    };
    this.onPointerMove = (event) => {
      const p = this.pointer;
      if (event.pointerId !== p?.id) return;
      const scale = this.surface.width / this.surface.getBoundingClientRect().width;
      p.dx += (event.clientX - p.x) * scale;
      p.dy += (event.clientY - p.y) * scale;
      p.x = event.clientX;
      p.y = event.clientY;
    };
    this.onPointerUp = (event) => {
      if (this.pointer?.id === event.pointerId) this.pointer = null;
    };
    this.onBlur = () => this.clear();
    this.onFocus = (event) => { if (!this.acceptsTarget(event.target)) this.clear(); };
  }

  attach() {
    if (this.attached) return;
    this.target.addEventListener("keydown", this.onKeyDown);
    this.target.addEventListener("keyup", this.onKeyUp);
    this.target.addEventListener("blur", this.onBlur);
    this.target.addEventListener("focusin", this.onFocus);
    this.surface?.addEventListener("pointerdown", this.onPointerDown);
    this.surface?.addEventListener("pointermove", this.onPointerMove);
    this.surface?.addEventListener("pointerup", this.onPointerUp);
    this.surface?.addEventListener("pointercancel", this.onPointerUp);
    this.surface?.addEventListener("lostpointercapture", this.onPointerUp);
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
    if (isDown && (!accepted || (event.repeat && !this.down.has(event.code)))) return;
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

  isDown(action) {
    if (action === "shoot" && this.pointer) return true;
    return this.bindings[action]?.some((code) => this.down.has(code)) ?? false;
  }
  wasPressed(action) { return this.pressed.has(action); }
  wasReleased(action) { return this.released.has(action); }
  getPressedActions() { return Object.keys(this.bindings).filter((action) => this.isDown(action)); }
  endFrame() { this.pressed.clear(); this.released.clear(); }
  clear() { this.pointer = null; this.down.clear(); this.endFrame(); this.clearVersion++; }
  setEnabled(enabled) { this.enabled = enabled; if (!enabled) this.clear(); }

  destroy() {
    this.target.removeEventListener("keydown", this.onKeyDown);
    this.target.removeEventListener("keyup", this.onKeyUp);
    this.target.removeEventListener("blur", this.onBlur);
    this.target.removeEventListener("focusin", this.onFocus);
    this.surface?.removeEventListener("pointerdown", this.onPointerDown);
    this.surface?.removeEventListener("pointermove", this.onPointerMove);
    this.surface?.removeEventListener("pointerup", this.onPointerUp);
    this.surface?.removeEventListener("pointercancel", this.onPointerUp);
    this.surface?.removeEventListener("lostpointercapture", this.onPointerUp);
    this.attached = false;
    this.setEnabled(false);
  }
}
