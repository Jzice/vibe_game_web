// Linearized shallow-water height equation, finite volume fluxes with reflective dry boundaries.
// Units are metres/seconds; fixed timesteps obey CFL. This is a height field, not a 3D Navier–Stokes solver.
export class ShallowWater {
  constructor(cols, rows, width, length, depths) {
    this.cols = cols; this.rows = rows; this.dx = width / (cols - 1); this.dz = length / (rows - 1);
    this.depths = depths; this.height = new Float32Array(cols * rows); this.velocity = new Float32Array(cols * rows);
    this.nextVelocity = new Float32Array(cols * rows); this.foam = new Float32Array(cols * rows);
    this.pixels = new Uint8Array(cols * rows * 4);
    const maxDepth = Math.max(0.05, ...depths);
    this.stepSize = Math.min(1 / 60, 0.45 / Math.sqrt(9.81 * maxDepth * (1 / this.dx ** 2 + 1 / this.dz ** 2)));
    this.accumulator = 0; this.reset();
  }

  reset() {
    this.height.fill(0); this.velocity.fill(0); this.nextVelocity.fill(0); this.foam.fill(0); this.accumulator = 0;
    this.encode();
  }

  impulse(x, z, strength = 0.4, radius = 0.7) {
    const cx = x / this.dx, cz = z / this.dz;
    const rx = radius * 2 / this.dx, rz = radius * 2 / this.dz;
    for (let j = Math.max(0, Math.floor(cz - rz)); j <= Math.min(this.rows - 1, Math.ceil(cz + rz)); j++) {
      for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(this.cols - 1, Math.ceil(cx + rx)); i++) {
        const k = j * this.cols + i;
        if (this.depths[k] < 0.035) continue;
        const r2 = ((i - cx) * this.dx) ** 2 + ((j - cz) * this.dz) ** 2;
        const q = r2 / (radius * radius);
        // Depressed centre and raised rim, approximately zero net volume per contact.
        const force = (q - 1) * Math.exp(-q) * Math.min(1, Math.max(0, strength)) * 1.1;
        this.velocity[k] = Math.max(-1.2, Math.min(1.2, this.velocity[k] + force));
      }
    }
  }

  step(dt) {
    const { cols, rows, height: h, velocity: v, nextVelocity: nv, depths: d, foam } = this;
    const ix = 1 / this.dx ** 2, iz = 1 / this.dz ** 2, damping = Math.exp(-1.0 * dt), foamDecay = Math.exp(-1.5 * dt);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (d[i] < 0.035) { nv[i] = 0; continue; }
      let flux = 0;
      // min(depth) is symmetric across a shared face: no flux across a dry cell or the basin boundary.
      if (x > 0 && d[i - 1] >= 0.035) flux += Math.min(d[i], d[i - 1]) * (h[i - 1] - h[i]) * ix;
      if (x < cols - 1 && d[i + 1] >= 0.035) flux += Math.min(d[i], d[i + 1]) * (h[i + 1] - h[i]) * ix;
      if (y > 0 && d[i - cols] >= 0.035) flux += Math.min(d[i], d[i - cols]) * (h[i - cols] - h[i]) * iz;
      if (y < rows - 1 && d[i + cols] >= 0.035) flux += Math.min(d[i], d[i + cols]) * (h[i + cols] - h[i]) * iz;
      nv[i] = (v[i] + 9.81 * flux * dt) * damping;
    }
    for (let i = 0; i < h.length; i++) {
      v[i] = nv[i];
      h[i] = Math.max(-Math.min(d[i] * 0.35, 0.16), Math.min(0.16, h[i] + v[i] * dt));
      foam[i] = Math.min(1, foam[i] * foamDecay + Math.max(0, Math.abs(v[i]) - 0.13) * dt * 2);
    }
  }

  update(dt) {
    this.accumulator = Math.min(this.accumulator + Math.max(0, dt), this.stepSize * 6);
    let changed = false;
    while (this.accumulator + 1e-9 >= this.stepSize) {
      this.step(this.stepSize); this.accumulator = Math.max(0, this.accumulator - this.stepSize); changed = true;
    }
    if (changed) this.encode();
    return changed;
  }

  encode() {
    const { cols, rows, height: h, pixels, depths: d } = this;
    const pack = (n) => Math.round(Math.max(0, Math.min(255, n)));
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const left = x > 0 && d[i - 1] > 0.035 ? h[i - 1] : h[i];
      const right = x < cols - 1 && d[i + 1] > 0.035 ? h[i + 1] : h[i];
      const back = y > 0 && d[i - cols] > 0.035 ? h[i - cols] : h[i];
      const front = y < rows - 1 && d[i + cols] > 0.035 ? h[i + cols] : h[i];
      pixels[i * 4] = pack(128 + (right - left) / (2 * this.dx) * 255);
      pixels[i * 4 + 1] = pack(128 + (front - back) / (2 * this.dz) * 255);
      pixels[i * 4 + 2] = pack(this.foam[i] * 255);
      pixels[i * 4 + 3] = pack(128 + h[i] / 0.32 * 255);
    }
  }
}
