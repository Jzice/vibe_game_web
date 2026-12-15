import * as THREE from "three";

/** Contact fallback for looping locomotion clips without exported footstep notifies.
 * A foot planting is the low turning point of its motion relative to the moving root. */
export class FootContacts {
  constructor() { this.tracks = new WeakMap(); this.point = new THREE.Vector3(); }
  reset() { this.tracks = new WeakMap(); }

  update(ch, dt) {
    const c = ch.cur, emitted = [];
    if (!c?.loop || !ch.root.visible || !ch.model.visible) { this.tracks.delete(ch); return emitted; }
    let track = this.tracks.get(ch);
    if (!track || track.stamp !== c.stamp) {
      track = { stamp: c.stamp, pos: ch.position.clone(), feet: new Map() };
      this.tracks.set(ch, track);
    }
    const travel = Math.hypot(ch.position.x - track.pos.x, ch.position.z - track.pos.z);
    track.pos.copy(ch.position);
    const moving = travel > 0.1 * dt && travel < 2;
    for (const bone of ["foot_l", "foot_r"]) {
      const p = ch.bonePos(bone, this.point);
      if (!p) continue;
      const y = p.y - ch.position.y;
      let foot = track.feet.get(bone);
      if (!foot) { foot = { y, falling: false, cooldown: 0 }; track.feet.set(bone, foot); }
      foot.cooldown = Math.max(0, foot.cooldown - dt);
      if (!moving) foot.falling = false;
      else if (y < foot.y - 0.001) foot.falling = true;
      else if (foot.falling && y >= foot.y) {
        if (foot.cooldown === 0) { emitted.push(bone); foot.cooldown = 0.18; }
        foot.falling = false;
      }
      foot.y = y;
    }
    return emitted;
  }
}
