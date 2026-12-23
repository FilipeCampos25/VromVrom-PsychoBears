/** Tracks contacts between active enemies and the player's hitbox. */
export class CollisionSystem {
  constructor(onPlayerHit) {
    this.onPlayerHit = onPlayerHit;
    this.contacts = new Set();
    this.nextContacts = new Set();
  }

  update(playerBox, enemies) {
    this.nextContacts.clear();
    for (const enemy of enemies) {
      if (!enemy.active) continue;
      const box = enemy.hitbox;
      if (box.x >= playerBox.right || box.right <= playerBox.x ||
          box.y >= playerBox.bottom || box.bottom <= playerBox.y) continue;
      this.nextContacts.add(enemy);
      if (!this.contacts.has(enemy)) this.onPlayerHit?.(enemy);
    }
    [this.contacts, this.nextContacts] = [this.nextContacts, this.contacts];
  }
}
