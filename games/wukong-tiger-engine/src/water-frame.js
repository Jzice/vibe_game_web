import * as THREE from "three";
import { UePost } from "./ue-post.js";

/** Render the scene once into HDR. Just before water, blit the already drawn colour/depth for refraction.
 * Water and transparent VFX continue into the same target, then the UE post chain (ue-post.js) makes the image. */
export class WaterFrame {
  /** exposure: the UePost exposure calibration ({ compensation, min, max, fixed }). */
  constructor(renderer, { exposure }) {
    this.renderer = renderer;
    const type = renderer.extensions.has("EXT_color_buffer_float") ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const makeTarget = () => new THREE.WebGLRenderTarget(1, 1, { type,
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType), depthBuffer: true, stencilBuffer: false });
    this.target = makeTarget(); this.snapshot = makeTarget();
    this.size = new THREE.Vector2(1, 1);
    this.ready = { value: 0 };
    this.post = new UePost(renderer, { exposure, type });
    this.active = false;
  }

  capture(renderer, camera) {
    if (!this.active || renderer.getRenderTarget() !== this.target) return;
    renderer.initRenderTarget(this.snapshot);
    try {
      renderer.copyTextureToTexture(this.target.texture, this.snapshot.texture);
      renderer.copyTextureToTexture(this.target.depthTexture, this.snapshot.depthTexture);
      this.ready.value = 1;
    } finally { renderer.setRenderTarget(this.target); }
  }

  render(scene, camera) {
    const r = this.renderer;
    r.getDrawingBufferSize(this.size);
    if (this.target.width !== this.size.x || this.target.height !== this.size.y) {
      this.target.setSize(this.size.x, this.size.y); this.snapshot.setSize(this.size.x, this.size.y);
    }
    this.post.setSize(this.size.x, this.size.y);
    const previous = r.getRenderTarget(), autoReset = r.info.autoReset;
    this.active = true; this.ready.value = 0;
    try {
      r.setRenderTarget(this.target); r.render(scene, camera);
      this.active = false;
      r.info.autoReset = false;
      this.post.render(this.target.texture, previous);
    } finally { this.active = false; r.info.autoReset = autoReset; r.setRenderTarget(previous); }
  }

  dispose() {
    this.target.dispose(); this.snapshot.dispose(); this.post.dispose();
  }
}
