import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// Only nearby opaque scenery and actors participate; particles and the pool itself remain on layer 0.
const REFLECTION_LAYER = 3;

/** Small desktop planar reflection. The mobile material retains its environment reflection. */
export class PoolReflection {
  constructor(game, height) {
    this.game = game;
    this.mirror = new Reflector(new THREE.PlaneGeometry(1, 1), {
      textureWidth: 512, textureHeight: 288, multisample: 0, clipBias: 0.002,
    });
    this.mirror.rotation.x = -Math.PI / 2;
    this.mirror.position.y = height;
    this.mirror.updateMatrixWorld(true);
    const texture = this.mirror.getRenderTarget().texture;
    texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.inverse = this.mirror.matrixWorld.clone().invert();
    this.matrix = new THREE.Matrix4();
    this.ready = { value: 0 };
    this.texel = new THREE.Vector2(1 / 512, 1 / 288);
    this.lastUpdate = -Infinity; this.lastWidth = 0; this.lastHeight = 0;
    this.size = new THREE.Vector2();
    const center = new THREE.Vector3(...game.arena.playArea.center);
    game.assets.arena.gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      if (materials.some((m) => m.transparent)) return;
      const sphere = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere;
      if (sphere) {
        const bounds = sphere.clone().applyMatrix4(o.matrixWorld);
        if (bounds.center.distanceTo(center) - bounds.radius < 85) o.layers.enable(REFLECTION_LAYER);
      }
    });
    game.r.scene.traverse((o) => { if (o.isLight) o.layers.enable(REFLECTION_LAYER); });
    this.marked = new WeakSet();
  }

  includeCharacter(ch) {
    if (!ch || this.marked.has(ch)) return;
    ch.model.traverse((o) => { if (o.isMesh) o.layers.enable(REFLECTION_LAYER); });
    this.marked.add(ch);
  }

  render(renderer, scene, camera) {
    if (camera.position.y <= this.mirror.position.y + 0.03) return;
    const now = performance.now();
    const dimensions = renderer.getSize(this.size);
    const resized = dimensions.x !== this.lastWidth || dimensions.y !== this.lastHeight;
    const fps = this.game.fps?.() || 60;
    const refresh = fps < 35 ? 8 : 15;
    if (!resized && now - this.lastUpdate < 1000 / refresh) return;
    if (resized) {
      this.lastWidth = dimensions.x; this.lastHeight = dimensions.y;
      const width = Math.min(640, Math.max(256, Math.round(dimensions.x * 0.45)));
      const height = Math.max(144, Math.round(width * dimensions.y / dimensions.x));
      this.mirror.getRenderTarget().setSize(width, height);
      this.texel.set(1 / width, 1 / height);
    }
    this.includeCharacter(this.game.player?.ch);
    this.includeCharacter(this.game.boss?.ch);
    this.mirror.getReflectionCamera(camera).layers.set(REFLECTION_LAYER);
    // Reflector skips shadow regeneration and restores the render target. Keep outer statistics intact too.
    const autoReset = renderer.info.autoReset;
    renderer.info.autoReset = false;
    try {
      this.mirror.onBeforeRender(renderer, scene, camera);
      this.matrix.copy(this.mirror.material.uniforms.textureMatrix.value).multiply(this.inverse);
      this.ready.value = 1;
      this.lastUpdate = now;
    } finally { renderer.info.autoReset = autoReset; }
  }

  reset() { this.lastUpdate = -Infinity; this.ready.value = 0; }
  dispose() { this.mirror.geometry.dispose(); this.mirror.dispose(); }
}
