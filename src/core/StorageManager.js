export class StorageManager {
  constructor() {
    this.key = "vromvrom.psychoBears.v1";
    this.best = 0;
    this.muted = false;
    try {
      const data = JSON.parse(localStorage.getItem(this.key));
      if (Number.isSafeInteger(data?.best) && data.best > 0) this.best = data.best;
      this.muted = data?.muted === true;
    } catch { /* Keep the in-memory defaults. */ }
  }

  record(score) {
    if (score <= this.best) return false;
    this.best = score;
    this.save();
    return true;
  }

  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify({ best: this.best, muted: this.muted }));
    } catch { /* The current session still works. */ }
  }
}
