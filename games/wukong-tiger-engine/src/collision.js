// Powered by 3a/3d CollisionWorld & CapsuleController (zero-allocation BVH raycast + rectangular courtyard bounds).
import { CollisionWorld as BaseCollisionWorld, CapsuleController as BaseCapsuleController, parseCollisionBinary } from "3a/3d";

// fallback for arena.json playArea.bounds (same values, see the note there): every capsule centre stays on the floor
const COURTYARD_BOUNDS = { minX: -32.0, maxX: 31.2, minZ: 23.0, maxZ: 66.8 };

export class CollisionWorld extends BaseCollisionWorld {
  constructor(geometry, arenaJson) {
    super(geometry, arenaJson);
    this.playBounds ??= COURTYARD_BOUNDS;
  }
}

/**
 * 3a CapsuleController plus a swept ground check. The controller probes the floor from the end position only (from
 * stepHeight + 0.05 m above the moved feet), so a frame that requests a larger drop starts that probe under the floor it
 * came from: it falls through, or snaps onto a lower layer (the pool area has surfaces 0.1-0.3 m under the floor). Hit by
 * the aerial light's dive root motion (up to ~1 m per 1/30 s), the air-heavy plunge at 22 m/s, long falls at the 1/20 s
 * frame clamp. Such a frame lands on the first floor between the old and the requested feet height instead.
 */
export class CapsuleController extends BaseCapsuleController {
  move(pos, delta, dt) {
    const y0 = pos.y;
    super.move(pos, delta, dt); // adds this frame's gravity into delta.y
    const drop = -delta.y;
    if (drop > this.stepHeight + 0.05) {
      const g = this.world.groundAt(pos.x, pos.z, y0 + 0.05, drop + 0.1, this._rayHit);
      if (g && g.normal.y > 0.45 && g.point.y > pos.y) {
        pos.y = g.point.y;
        if (!this.noGravity) { this.vy = 0; this.grounded = true; }
      }
    }
    return pos;
  }
}

export { parseCollisionBinary };
