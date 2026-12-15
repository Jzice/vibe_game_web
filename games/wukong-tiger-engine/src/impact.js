// Brief impact emphasis on confirmed important hits. Kept separate from spell/death timeScale.
export class ImpactFeedback {
  constructor() { this.reset(); }
  reset() { this.remaining = 0; this.duration = 0; this.cooldown = 0; }

  trigger(strength = 1) {
    if (this.cooldown > 0) return false;
    this.duration = 0.045 + Math.min(1, Math.max(0, strength)) * 0.025;
    this.remaining = this.duration;
    this.cooldown = 0.18;
    return true;
  }

  /** Integrate the slow interval over the real frame, so a long frame cannot prolong a freeze. */
  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (dt <= 0 || this.remaining <= 0) return 1;
    const active = Math.min(dt, this.remaining);
    const start = this.duration - this.remaining, end = start + active;
    const hold = this.duration * 0.45, recovery = this.duration - hold;
    const integral = (t) => 0.22 * t + 0.78 * Math.max(0, t - hold) ** 2 / (2 * recovery);
    const advanced = integral(end) - integral(start) + dt - active;
    this.remaining = Math.max(0, this.remaining - dt);
    return advanced / dt;
  }
}
