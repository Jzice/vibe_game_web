// Powered by 3a/3d PlayerLocomotion (0.3s sharp-turn filter, UE CalcVelocity friction, dual-stage yaw) & LocoMatcher.
import * as THREE from "three";
import { LocoMatcher as BaseLocoMatcher } from "3a/3d";

export { PlayerLocomotion, curveAt } from "3a/3d";

/**
 * 3a LocoMatcher re-matches every 1.2 s. At a steady request the match is the same entry, and the running loop was
 * restarted at that entry's time whenever it had played on more than 0.6 s past it: the tiger's walk / run snapped back
 * ~1.2 s every 1.2 s. Here a re-match with an unchanged request keeps the clip playing; a different clip or a changed
 * request still starts the matched entry.
 */
export class LocoMatcher extends BaseLocoMatcher {
  update(dt, vx, vz) {
    if (!this.entries.length) return false;
    this.timer -= dt;
    const req = Math.hypot(vx, vz);
    const changed = !this.req || Math.hypot(this.req.vx - vx, this.req.vz - vz) > Math.max(0.6, req * 0.5);
    if (!this.cur || this.timer <= 0 || changed || this.ch.clipName !== this.cur.clip) {
      const e = this.match(vx, vz);
      if (!e) return false;
      const same = this.cur && this.ch.clipName === e.clip && (!changed || Math.abs(this.ch.clipTime - e.t) < 0.6);
      if (!same) this.ch.play(e.clip, { loop: true, fade: 0.35, rootMotion: false, start: e.t });
      this.cur = e;
      this.timer = 1.2;
      this._req.vx = vx; this._req.vz = vz;
      this.req = this._req;
    }
    this.ch.setSpeed(THREE.MathUtils.clamp(req / Math.max(this.cur.speed, 0.05), 0.6, 1.5));
    return true;
  }
}
