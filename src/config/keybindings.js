/** Future bindings use KeyboardEvent.code; no listeners are installed yet. */
export const keybindings = Object.freeze({
  moveUp: Object.freeze(["KeyW", "ArrowUp"]),
  moveDown: Object.freeze(["KeyS", "ArrowDown"]),
  moveLeft: Object.freeze(["KeyA", "ArrowLeft"]),
  moveRight: Object.freeze(["KeyD", "ArrowRight"]),
  shoot: Object.freeze(["Space"]),
  pause: Object.freeze(["Escape"]),
});
