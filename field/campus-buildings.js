import * as THREE from "./assets/three.module.min.js";

/* ==========================================================================
   CAMPUS BUILDINGS — batched architectural scale models (1 unit is about 2 m)
   Geometry is estimated from photographs, not surveyed. Pieces are sorted into
   storeys so the stage can lift the floors apart; the site stays on the ground.
   ========================================================================== */

const arcadeShape = (w, h, r, spring) => {          // wall bay with a real arched hole
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new THREE.Vector2(...p)));
  const o = new THREE.Path();
  o.moveTo(-r, 0.14); o.lineTo(r, 0.14); o.lineTo(r, spring); o.absarc(0, spring, r, 0, Math.PI, false); o.lineTo(-r, 0.14);
  s.holes.push(o);
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 14 });
};
const ringShape = (r, spring, t) => {               // coloured lining of an arch
  const s = new THREE.Shape();
  s.moveTo(-r, 0.14); s.lineTo(-r, spring); s.absarc(0, spring, r, Math.PI, 0, true); s.lineTo(r, 0.14); s.lineTo(r - t, 0.14);
  s.lineTo(r - t, spring); s.absarc(0, spring, r - t, 0, Math.PI, false); s.lineTo(-r + t, 0.14); s.lineTo(-r, 0.14);
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 14 });
};
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
  blob: new THREE.IcosahedronGeometry(1, 1),
  cone: new THREE.ConeGeometry(1, 1, 5),
  arcade: arcadeShape(1.25, 1.75, 0.5, 0.95),
  ring: ringShape(0.5, 0.95, 0.05)
};

const standard = (options) => new THREE.MeshStandardMaterial({ color: 0xffffff, envMapIntensity: 0.35, ...options });

export function createMaterials() {
  return {
    matte: standard({ roughness: 0.9 }),
    metal: standard({ roughness: 0.45, metalness: 0.25 }),
    glass: standard({ roughness: 0.12, metalness: 0.55, envMapIntensity: 0.9 }),
    // Panes that carry the scenario tint: less metallic so the colour stays readable.
    pane: standard({ roughness: 0.25, metalness: 0.2, envMapIntensity: 0.7 }),
    leaf: standard({ roughness: 1, flatShading: true })
  };
}

const MIN_SLICE = 0.2;

class ModelBuilder {
  constructor(cuts, onTexture) {
    this.cuts = cuts;
    this.onTexture = onTexture;
    this.zone = "building";
    this.site = this.createLayer();
    this.levels = Array.from({ length: cuts.length + 1 }, () => this.createLayer());
  }

  createLayer() {
    return { group: new THREE.Group(), parts: {} };
  }

  layerAt(y) {
    if (this.zone === "site") return this.site;
    return this.levels[this.cuts.filter((cut) => y >= cut).length];
  }

  put(geo, kind, color, matrix, y) {
    const material = kind === "glass" && this.zone === "building" ? "pane" : kind;
    (this.layerAt(y).parts[`${geo}|${material}`] ??= []).push([matrix, color]);
  }

  /** y is the bottom of the piece. Upright pieces are sliced at every storey line they cross. */
  box(w, h, d, x, y, z, c, kind = "matte", rx = 0, ry = 0, rz = 0) {
    const top = y + h;
    const edges = [y];
    if (this.zone === "building" && !rx && !rz) {
      for (const cut of this.cuts) if (cut - edges.at(-1) > MIN_SLICE && top - cut > MIN_SLICE) edges.push(cut);
    }
    edges.push(top);
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    for (let i = 1; i < edges.length; i++) {
      const height = edges[i] - edges[i - 1];
      const middle = edges[i - 1] + height / 2;
      this.put("box", kind, c, new THREE.Matrix4().compose(new THREE.Vector3(x, middle, z), rotation, new THREE.Vector3(w, height, d)), middle);
    }
  }

  /** box given by its extents */
  ext(x0, x1, y0, y1, z0, z1, c, kind) {
    this.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2, c, kind);
  }

  cyl(r, h, x, y, z, c, kind = "matte", rx = 0, rz = 0) {
    this.put("cyl", kind, c, new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(r, h, r)), y + h / 2);
  }

  shape(geo, x, y, z, sx, sy, sz, c, kind = "matte", ry = 0, rx = 0) {
    this.put(geo, kind, c, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(sx, sy, sz)), y + 0.01);
  }

  /** straight member from a to b, w across and h deep */
  beam(a, b, w, h, c, kind = "matte") {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const dir = end.clone().sub(start);
    const up = Math.abs(dir.y) > 0.99 * dir.length() ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const rotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(end, start, up));
    const middle = start.lerp(end, 0.5);
    this.put("box", kind, c, new THREE.Matrix4().compose(middle, rotation, new THREE.Vector3(w, h, dir.length())), middle.y);
  }

  plane(w, h, texture, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
    mesh.position.set(x, y, z);
    this.layerAt(y).group.add(mesh);
    return mesh;
  }

  /** picture of a given width; its height follows once the file has loaded */
  image(url, w, x, y, z) {
    const mesh = this.plane(w, w, null, x, y, z);
    mesh.visible = false;
    new THREE.TextureLoader().load(url, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      mesh.material.map = texture;
      mesh.material.needsUpdate = true;
      mesh.scale.y = texture.image.height / texture.image.width;
      mesh.visible = true;
      this.onTexture();
    });
  }

  finish(materials) {
    const color = new THREE.Color();
    const panes = [];
    for (const { group, parts } of [this.site, ...this.levels]) {
      for (const [key, list] of Object.entries(parts)) {
        const [geo, kind] = key.split("|");
        const mesh = new THREE.InstancedMesh(GEO[geo], materials[kind], list.length);
        list.forEach(([matrix, hex], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, color.set(hex));
        });
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        group.add(mesh);
        if (kind === "pane") panes.push({ mesh, base: mesh.instanceColor.array.slice() });
      }
    }
    return { site: this.site.group, levels: this.levels.map((level) => level.group), panes };
  }
}

let seed = 7;                                       // reset per building so the planting never changes
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const GREENS = [0x4c7d3a, 0x5b8f43, 0x3f6d33, 0x6c9c4c], GINKGO = [0xe3c02c, 0xd9b020, 0xecd04a], PINE = [0x2f5138, 0x38603f];
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function tree(m, x, z, s = 1, tones = GREENS) {
  m.cyl(0.09 * s, 1.7 * s, x, 0, z, 0x6e5540);
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + rnd(); m.beam([x, 1.2 * s, z], [x + Math.cos(a) * 0.8 * s, 2.3 * s, z + Math.sin(a) * 0.8 * s], 0.07 * s, 0.07 * s, 0x6e5540); }
  for (let i = 0; i < 20; i++) {
    const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.15 * s, y = 1.9 + rnd() * 1.5, k = (0.32 + rnd() * 0.28) * s;
    m.shape('blob', x + Math.cos(a) * r, y * s, z + Math.sin(a) * r, k, k * 0.85, k, pick(tones), 'leaf', rnd() * 3);
  }
}
function pine(m, x, z, s = 1) {
  m.cyl(0.1 * s, 3.2 * s, x, 0, z, 0x5d4a3a);
  for (let i = 0; i < 22; i++) { const y = 0.9 + (i / 22) * 2.8, r = (1.25 - y * 0.27) * rnd(), a = rnd() * 6.28, k = (0.5 - y * 0.07) * s;
    m.shape('blob', x + Math.cos(a) * r * s, y * s, z + Math.sin(a) * r * s, k, k * 0.45, k, pick(PINE), 'leaf', rnd() * 3); }
}
function hedge(m, x0, x1, z, h = 0.5) { for (let x = x0; x < x1; x += 0.32) m.shape('blob', x, h * 0.45, z + rnd() * 0.2, 0.32, h * 0.6, 0.32, pick(GREENS), 'leaf', rnd() * 3); }
function person(m, x, z, y = 0) { const c = pick([0x34495e, 0xb5523b, 0xe8e4da, 0x4d6b8a, 0x7b5a45]); m.cyl(0.09, 0.62, x, y, z, c); m.shape('blob', x, y + 0.74, z, 0.09, 0.1, 0.09, 0xd9b08c); }
function car(m, x, z, c, ry = 0) {
  const C = Math.cos(ry), S = Math.sin(ry), at = (dx, dz) => [x + dx * C + dz * S, z - dx * S + dz * C];
  const b = (w, h, d, dx, y, dz, col, k) => { const [X, Z] = at(dx, dz); m.box(w, h, d, X, y, Z, col, k, 0, ry); };
  b(2.15, 0.34, 0.88, 0, 0.14, 0, c, 'metal'); b(1.25, 0.28, 0.78, -0.08, 0.47, 0, 0x2b3640, 'glass'); b(1.05, 0.05, 0.74, -0.08, 0.74, 0, c, 'metal');
  for (const dx of [-0.68, 0.68]) for (const dz of [-0.42, 0.42]) { const [X, Z] = at(dx, dz); m.box(0.36, 0.36, 0.1, X, 0, Z, 0x1b1b1b, 'matte', 0, ry); }
}
function plinth(m, x0, x1, z0, z1, top) {
  m.zone = "site";
  m.ext(x0, x1, -0.12, 0, z0, z1, top); m.ext(x0 - 0.25, x1 + 0.25, -1.1, -0.12, z0 - 0.25, z1 + 0.25, 0x8d6f52);
  m.zone = "building";
}

/* ---------- 1. Jeju National University, Bon-gwan (completed 1982) ---------- */
function buildJeju(m) {
  const N = 26, B = 1.25, L = N * B, X0 = -22, X1 = X0 + L, D = 7, F = 1.65, BASE = 0.35;
  const WHITE = 0xf1f0ea, SHADE = 0xdedcd3, GL = 0x4b6473, ROOF = 0x5fae97;
  plinth(m, -24.5, 23.5, -11, 13, 0x86a562);
  const top = BASE + 2 * F, para = top + 1.75;
  m.ext(X0, X1, 0, BASE, -D, 0.1, 0x55524e);                                   // basalt plinth
  m.ext(X0, X1, BASE, top, -D, -0.35, SHADE);
  for (const [z, s] of [[-0.35, 1], [-D, -1]]) for (let f = 0; f < 2; f++) {    // ribbon-window storeys
    const y = BASE + f * F, zz = d => z + s * d;
    const e = (x0, x1, y0, y1, d0, d1, c, k) => m.ext(x0, x1, y0, y1, Math.min(zz(d0), zz(d1)), Math.max(zz(d0), zz(d1)), c, k);
    e(X0, X1, y, y + 0.5, 0, 0.35, WHITE); e(X0, X1, y + 1.45, y + F, 0, 0.35, WHITE);
    e(X0, X1, y + 0.5, y + 1.45, 0, 0.08, GL, 'glass');
    e(X0, X1, y + 0.46, y + 0.52, 0.3, 0.47, SHADE);
    e(X0, X1, y + 1.12, y + 1.17, 0.08, 0.15, WHITE);
    for (let i = 0; i <= N * 2; i++) { const x = X0 + i * B / 2, w = i % 2 ? 0.035 : 0.11; e(Math.max(X0, x - w), Math.min(X1, x + w), y + 0.5, y + 1.45, 0.06, i % 2 ? 0.15 : 0.35, WHITE); }
  }
  // top storey: deep arcade, windows set back behind it, coloured arch linings
  m.ext(X0, X1, top, para, -D + 0.9, -0.95, SHADE);
  for (let i = 0; i < N; i++) {
    const x = X0 + (i + 0.5) * B;
    m.shape('arcade', x, top, -0.75, 1, 1, 0.9, WHITE);
    m.shape('ring', x, top, -0.7, 1, 1, 0.83, i < 3 ? 0x3f55b5 : 0xe9b93c);
    m.shape('arcade', x, top, -D, 1, 1, 0.9, WHITE);
    m.ext(x - 0.44, x + 0.44, top + 0.42, top + 1.3, -0.95, -0.9, GL, 'glass');
    m.ext(x - 0.025, x + 0.025, top + 0.42, top + 1.3, -0.9, -0.86, WHITE); m.ext(x - 0.44, x + 0.44, top + 0.95, top + 0.99, -0.9, -0.86, WHITE);
    m.ext(x - 0.44, x + 0.44, top + 0.42, top + 1.3, -D + 0.85, -D + 0.9, GL, 'glass');
  }
  const step = X0 + 15 * B;                                                      // the parapet drops past the middle
  for (const [a, b, h] of [[X0, step, 1.05], [step, X1, 0.8]]) {
    m.ext(a, b, para, para + h, -0.75, 0.15, WHITE); m.ext(a, b, para, para + h, -D, -D + 0.4, WHITE);
    m.ext(a, b, para + h, para + h + 0.06, -0.8, 0.2, SHADE);
    for (let x = a + 0.1; x < b; x += 0.62) m.ext(x, x + 0.04, para + h, para + h + 0.26, -0.3, -0.26, 0x8a8f90);
    m.ext(a, b, para + h + 0.24, para + h + 0.28, -0.32, -0.24, 0x8a8f90);
  }
  for (const x of [X0, X1 - 0.3]) { m.ext(x, x + 0.3, top, para + 0.8, -D, 0, WHITE); m.ext(x - 0.01, x + 0.31, BASE, top, -D, 0, WHITE); }
  m.ext(X0 + 0.3, X1 - 0.3, para, para + 0.45, -D + 0.4, -0.75, ROOF);
  m.ext(X0 + 9, X0 + 12.5, para + 0.4, para + 1.7, -D + 1, -D + 3.6, WHITE);     // stair head
  // porch, right of centre
  const px = X0 + 17.5 * B, py = BASE + F + 0.05;
  m.ext(px - 3, px + 3, py, py + 0.55, 0, 4.4, WHITE); m.ext(px - 3.03, px + 0.4, py + 0.16, py + 0.36, 4.2, 4.43, 0xe39a35); m.ext(px + 0.4, px + 3.03, py + 0.16, py + 0.36, 4.2, 4.43, 0xc9ced0);
  for (const x of [px - 2.3, px + 1.7]) m.ext(x, x + 0.6, 0, py, 3, 3.9, WHITE);
  m.ext(px - 2.4, px + 2.4, BASE, BASE + 1.45, 0.01, 0.08, 0x2f414c, 'glass'); for (let i = 0; i <= 6; i++) m.ext(px - 2.42 + i * 0.8, px - 2.36 + i * 0.8, BASE, BASE + 1.45, 0.08, 0.13, 0xe6e8e8);
  for (let i = 0; i < 3; i++) m.ext(px - 3, px + 3, i * 0.115, (i + 1) * 0.115, 0, 3 - i * 0.35, 0xb9b6ae);

  // slim grey link, cream bay, then the yellow block with two rows of small windows
  const YEL = 0xe5b23a, CREAM = 0xe9dcae;
  m.ext(X1, X1 + 1.3, 0, 7, -D, -1.4, 0x9aa5ac, 'metal'); for (let y = 0.6; y < 6.8; y += 0.8) m.ext(X1 + 0.15, X1 + 1.15, y, y + 0.66, -1.4, -1.35, 0x60788a, 'glass');
  const C0 = X1 + 1.3, C1 = C0 + 2.6, Y1 = C1 + 7.2, H = 7.9, U = 3.7, Z = 1.3;
  m.ext(C0, C1, 0, H - 0.25, -D, Z - 0.3, CREAM);
  for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) { const x = C0 + 0.3 + i * 0.72, y = 0.75 + f * 1.8;
    m.ext(x, x + 0.64, y, y + 0.95, Z - 0.3, Z - 0.26, f > 1 ? 0xb9b24a : GL, 'glass'); m.ext(x + 0.3, x + 0.34, y, y + 0.95, Z - 0.26, Z - 0.23, CREAM); m.ext(x, x + 0.64, y + 0.6, y + 0.63, Z - 0.26, Z - 0.23, CREAM); }
  m.ext(C1, Y1 - 0.9, 0, U, -D, Z - 1.3, CREAM);
  m.ext(C1, Y1, U, H, -D - 0.3, Z, YEL); m.ext(C1 - 0.05, Y1 + 0.05, H, H + 0.12, -D - 0.35, Z + 0.05, 0xc79a34);
  for (const y of [U + 0.75, U + 2.45]) {
    for (let i = 0; i < 4; i++) { const x = C1 + 0.8 + i * 1.65; m.ext(x - 0.05, x + 0.65, y - 0.05, y + 0.95, Z, Z + 0.03, 0xf1d58a); m.ext(x, x + 0.6, y, y + 0.9, Z + 0.02, Z + 0.05, 0xc9cf8a, 'glass'); m.ext(x + 0.28, x + 0.32, y, y + 0.9, Z + 0.05, Z + 0.07, 0xf6f1df); m.ext(x, x + 0.6, y + 0.43, y + 0.47, Z + 0.05, Z + 0.07, 0xf6f1df); }
    for (let i = 0; i < 4; i++) { const z = Z - 1.4 - i * 1.9; m.ext(Y1, Y1 + 0.03, y - 0.05, y + 0.95, z - 0.65, z + 0.05, 0xf1d58a); m.ext(Y1 + 0.02, Y1 + 0.05, y, y + 0.9, z - 0.6, z, 0xc9cf8a, 'glass'); }
  }
  for (let i = 0; i < 4; i++) {                                                  // tall arches carrying the block
    m.shape('arcade', C1 + 0.9 + i * 1.8, 0, Z - 0.45, 1.44, U / 1.75, 0.42, CREAM);
    m.shape('arcade', Y1 - 0.45, 0, Z - 1 - i * 2.05, 1.64, U / 1.75, 0.42, CREAM, 'matte', Math.PI / 2);
  }
  for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) m.ext(C1 + 0.3 + i * 1.2, C1 + 1.3 + i * 1.2, 0.6 + f * 1.6, 1.6 + f * 1.6, Z - 1.3, Z - 1.26, GL, 'glass');
  const mural = canvasTex(512, 256, (c, w, h) => { for (const [col, p] of [['#3f8fc4', [330, 20, 420, 110, 300, 90]], ['#e87a33', [430, 40, 505, 170, 410, 160]], ['#f3d98a', [250, 60, 330, 150, 220, 170]], ['#d9583b', [370, 130, 430, 240, 330, 220]]]) { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.fill(); } });
  m.plane(7.2, 3.6, mural, (C1 + Y1) / 2, U + 2.3, Z + 0.012);
  m.ext(Y1 - 0.62, Y1 - 0.12, 1.3, 3.5, Z + 0.05, Z + 0.09, 0x2f9a4e); m.ext(Y1 - 0.62, Y1 - 0.12, 2.9, 3.5, Z + 0.09, Z + 0.1, 0x2b5cab);

  m.zone = "site";
  // site: car park with charging posts, basalt wall, pines, ginkgo trees and crossing
  m.ext(-24.5, 23.5, 0, 0.03, 5.6, 13, 0x5d6063); m.ext(px - 3.4, px + 3.4, 0, 0.032, 2.8, 5.7, 0x5d6063);
  for (let x = -22; x < 6; x += 1.45) m.ext(x, x + 0.07, 0.03, 0.045, 5.9, 8.3, 0xe9ecec);
  [[-15.5, 0xf2f3f4], [-12.6, 0xb9bdc1], [-11.1, 0x8a8f95], [-8.2, 0xe9eaea], [-3.9, 0x59636e], [3.4, 0xc9ccce]].forEach(([x, c]) => car(m, x - 0.03, 7.1, c, Math.PI / 2));
  for (const x of [-20.6, -19.1, -17.6]) { m.ext(x, x + 0.3, 0, 1.3, 5.2, 5.4, 0xf3f5f5); m.ext(x + 0.03, x + 0.27, 1.0, 1.25, 5.4, 5.42, 0x3aa757); }
  for (let i = 0; i < 7; i++) m.ext(9 + i * 0.9, 9.5 + i * 0.9, 0.03, 0.045, 7, 10.5, 0xf0f1f1);
  m.ext(X0, px - 3.6, 0, 0.38, 4.9, 5.15, 0x4b4845); m.ext(px + 3.6, Y1, 0, 0.38, 4.9, 5.15, 0x4b4845);
  hedge(m, X0, px - 3.8, 4.5); hedge(m, px + 3.8, C1 + 6, 4.5);
  for (const [x, s] of [[-20.6, 1.1], [-15.4, 1.15], [-9.4, 1], [6.9, 1.05], [16, 1.1]]) pine(m, x, 2.7, s);
  for (const [x, s] of [[-18, 0.95], [-12.2, 1], [-5.7, 0.95], [9.7, 0.9]]) tree(m, x, 2.9, s, GINKGO);
  for (const x of [-20, -14, -8, -1, 6, 13, 19]) tree(m, x, -9.2, 1.05);
  for (const [x, z] of [[0, 5], [0.7, 5.2], [-1.4, 4.7], [11, 8.4], [12, 9.2], [-6, 5.4]]) person(m, x, z);
}

/* ---------- 2. KMUTNB Rayong campus, orange-finned building ---------- */
function buildKmutnb(m) {
  const W = 6.6, B = 4.3, n = 7, F = 1.62, T = B + n * F, G = 0.9;
  const OR = 0xf0671c, OR2 = 0xf58a2e, DEEP = 0xd64f12, DARK = 0x565c62, LIGHT = 0xb9bdc0, CONC = 0xcfccc4, WALL = 0x77716c, GL = 0x5d7485;
  plinth(m, -13, 16, -20, 11, 0x86a562);
  m.ext(-W, W - 0.05, B, T, -11.6, -0.4, 0x8b9196);                              // main volume
  m.ext(-W, W, B - 0.3, B, -11.6, 0, 0xd8d6cf);                                 // pale soffit

  // front curtain wall: every pane is its own piece, some with blinds drawn
  const P = 20, pw = (2 * W - 0.9) / P;
  for (let f = 0; f < n; f++) {
    const y = B + f * F;
    for (let i = 0; i < P; i++) { const x = -W + 0.05 + i * pw; m.ext(x, x + pw, y, y + F, -0.42, -0.36, pick([GL, GL, GL, 0x6e8593, 0x8c9a9c, 0xa8a99d, 0x4c6070]), 'glass'); m.ext(x - 0.025, x + 0.025, y, y + F, -0.36, -0.3, 0xdfe3e4, 'metal'); }
    m.ext(-W, W - 0.9, y + 0.52, y + 0.56, -0.36, -0.31, 0xdfe3e4, 'metal'); m.ext(-W, W - 0.9, y, y + 0.3, -0.38, -0.33, 0x46525c, 'glass');
  }
  for (let f = 0; f <= n; f++) m.box(2 * W, 0.17, 0.95, 0, B + f * F - 0.1, 0.03, f === n ? OR : DEEP, 'metal', 0.22);   // tilted sunshades
  for (let f = 0; f <= n; f++) m.box(2 * W, 0.26, 0.07, 0, B + f * F - 0.24, 0.48, OR, 'metal');
  // orange frame: left return, right corner piers with their fold
  m.ext(-W - 0.12, -W + 0.12, B - 0.3, T + 0.2, -1.5, 0.5, OR2, 'metal');
  m.ext(W - 0.75, W + 0.05, B - 0.3, T + 0.25, -0.6, 0.55, OR, 'metal');
  m.box(0.16, T - B + 0.5, 0.95, W + 0.22, B - 0.3, 0.05, OR2, 'metal', 0, -0.35);
  m.box(0.16, T - B + 0.35, 0.85, W + 0.28, B - 0.3, -0.85, OR, 'metal', 0, 0.12);
  for (let y = B + 0.5; y < T; y += 0.81) { m.ext(W - 0.76, W + 0.06, y, y + 0.02, 0.54, 0.56, DEEP); }
  m.ext(-W, W + 0.1, B - 0.42, B - 0.12, -0.5, 0.45, OR, 'metal'); m.ext(W - 0.1, W + 0.15, B - 0.42, B - 0.1, -6, 0.3, OR, 'metal');

  // fins on the side face: rise past the roof, kink out at the bottom into the hanging "tail"
  m.ext(W - 0.05, W, B, T, -6.1, -1.3, 0x3c4a55, 'glass');
  for (let f = 0; f < n; f++) m.ext(W, W + 0.05, B + f * F, B + f * F + 0.25, -6.1, -1.3, 0x8b9196);
  const X = W + 0.85, kneeY = B + 1.75, topY = T + 2.1, fz = j => -1.65 - j * 0.86, knee = j => [X, kneeY, fz(j)], tip = j => [X + 3.1, B - 1.15, fz(j) + 0.35];
  for (let j = 0; j < 6; j++) {
    m.ext(X - 0.32, X + 0.32, kneeY - 0.1, topY - j * 0.05, fz(j) - 0.09, fz(j) + 0.09, j % 2 ? OR : OR2, 'metal');
    m.beam(knee(j), tip(j), 0.18, 0.58, j % 2 ? OR : OR2, 'metal');
  }
  for (let y = kneeY + 0.55; y < topY; y += 0.81) m.ext(X - 0.42, X + 0.12, y, y + 0.07, fz(5), fz(0), DEEP, 'metal');
  m.ext(X - 0.32, X + 0.32, topY - 0.25, topY, fz(5) - 0.09, fz(0) + 0.09, OR, 'metal');
  for (const k of [0, 0.35, 0.68, 1]) { const at = j => knee(j).map((v, a) => v + (tip(j)[a] - v) * k); m.beam(at(0), at(5), k === 1 ? 0.3 : 0.12, k === 1 ? 0.5 : 0.12, k === 1 ? OR : DEEP, 'metal'); }
  for (let f = 1; f < n; f++) for (const z of [fz(0), fz(5)]) m.ext(W, X, B + f * F, B + f * F + 0.09, z - 0.05, z + 0.05, 0x5b6167, 'metal');

  // rest of the side: dark cladding with slot windows, air-conditioner racks, pale stair tower with glass strip
  m.ext(W - 1, W + 0.5, B - 0.1, T - 0.2, -10, -6.3, DARK, 'metal');
  for (let i = 1; i < 3; i++) m.ext(W + 0.5, W + 0.51, B, T - 0.2, -6.3 - i * 1.23, -6.28 - i * 1.23, 0x3d4247);
  for (let f = 0; f < n; f++) { const y = B + f * F + 0.75;
    m.ext(W + 0.5, W + 0.51, y - 0.72, y - 0.7, -10, -6.3, 0x3d4247);
    m.ext(W + 0.48, W + 0.53, y - 0.04, y + 0.38, -9.8, -6.9, 0xd9dddf); for (let i = 0; i < 4; i++) m.ext(W + 0.5, W + 0.55, y, y + 0.34, -9.76 + i * 0.72, -9.1 + i * 0.72, i % 2 ? 0x2f3b45 : 0x7d8e99, 'glass'); }
  m.ext(W - 1, W - 0.5, B, T, -12, -10, 0x6d7276);
  for (let f = 0; f < n; f++) { const y = B + f * F; m.ext(W - 0.5, W + 0.4, y, y + 0.08, -12, -10, 0x7e8387, 'metal');
    for (let k = 0; k < 4; k++) m.ext(W + 0.36, W + 0.42, y + 0.2 + k * 0.17, y + 0.26 + k * 0.17, -12, -10, 0x9aa0a4, 'metal');
    for (const z of [-11.75, -11.05, -10.4]) m.ext(W - 0.4, W + 0.1, y + 0.1, y + 0.9, z - 0.02, z + 0.42, 0xdadcd8, 'metal'); }
  for (const z of [-11.95, -10.08]) m.ext(W + 0.34, W + 0.44, B, T + 0.7, z - 0.04, z + 0.04, 0x7e8387, 'metal');
  m.ext(W - 5, W + 0.35, 0, T + 1.5, -14.6, -12, LIGHT); m.ext(-W, W - 0.25, 0, T + 0.6, -17.4, -14.6, 0xa9aeb2); m.ext(-W, W - 5, 0, T, -14.6, -11.6, 0xa9aeb2);
  m.ext(W + 0.33, W + 0.4, B - 0.4, T + 1, -13.7, -12.8, 0x6f7f9d, 'glass'); for (let y = B - 0.4; y < T + 1; y += 0.54) m.ext(W + 0.38, W + 0.43, y, y + 0.05, -13.7, -12.8, 0xe4e6e8, 'metal'); m.ext(W + 0.38, W + 0.43, B - 0.4, T + 1, -13.27, -13.22, 0xe4e6e8, 'metal');
  for (let f = 0; f < n + 1; f++) { const y = B - F + f * F + 0.5; m.ext(W - 0.26, W - 0.2, y, y + 0.95, -16.6, -15.4, 0x4a5a68, 'glass'); for (let k = 0; k < 5; k++) m.ext(W - 0.2, W - 0.15, y + 0.05 + k * 0.09, y + 0.09 + k * 0.09, -16.6, -15.4, 0x8b9196, 'metal'); }
  for (let f = 0; f < n; f++) { const y = B + f * F + 0.55;                      // left and rear faces
    m.ext(-W - 0.04, -W, y, y + 0.75, -11, -2, 0x4f6473, 'glass'); m.ext(-W - 0.35, -W, y + 0.78, y + 0.88, -11.2, -1.8, 0xd3d6d7); for (let z = -11; z <= -2; z += 0.9) m.ext(-W - 0.08, -W, y, y + 0.75, z - 0.03, z + 0.03, 0xe2e5e6);
    m.ext(-W + 0.8, W - 1.2, y, y + 0.8, -17.44, -17.4, 0x4f6473, 'glass'); for (let x = -W + 0.8; x <= W - 1.2; x += 0.9) m.ext(x - 0.03, x + 0.03, y, y + 0.8, -17.48, -17.4, 0xe2e5e6); }
  // roof crown of vertical blades
  m.ext(-W + 0.5, 2.6, T, T + 1.9, -8.6, -1.6, 0x70777c);
  for (let x = -W + 0.4; x <= 2.7; x += 0.46) { m.ext(x - 0.05, x + 0.05, T, T + 2.5, -1.6, -0.95, LIGHT, 'metal'); m.ext(x - 0.05, x + 0.05, T, T + 2.5, -9.2, -8.6, LIGHT, 'metal'); }
  for (let z = -8.4; z <= -1.6; z += 0.46) for (const x of [-W + 0.1, 2.75]) m.ext(x - 0.3, x + 0.3, T, T + 2.5, z - 0.05, z + 0.05, LIGHT, 'metal');
  m.ext(2.9, W - 0.2, T, T + 0.3, -11.5, -0.6, 0x9ba0a3);

  // base: brown-grey clad wall on the left, open corner with the round column on the right
  m.ext(-W, 1.2, 0, B - 0.3, -12, -1.1, WALL);
  for (let y = 0.95; y < B - 0.3; y += 0.82) m.ext(-W - 0.01, 1.21, y, y + 0.025, -12, -1.085, 0x5f5a56); for (let x = -W + 1.55; x < 1.2; x += 1.55) m.ext(x, x + 0.025, 0, B - 0.3, -1.1, -1.085, 0x5f5a56);
  m.ext(-W + 0.4, 0.4, 0.95, 1.85, -1.1, -1.02, 0xe6e8e6, 'metal'); for (let i = 0; i < 9; i++) m.ext(-W + 0.47 + i * 0.7, -W + 1.08 + i * 0.7, 1.02, 1.78, -1.05, -0.99, i % 3 ? 0xaab39a : 0x66747a, 'glass');
  for (const x of [-5.6, -3.9]) m.ext(x, x + 0.22, 2.4, 3.6, -1.1, -1.05, 0x2f3b45, 'glass');
  m.cyl(0.24, 0.05, 0.1, 3.1, -1.06, 0xd5a63a, 'metal', Math.PI / 2); m.ext(-0.75, 0.95, 2.72, 2.8, -1.1, -1.05, 0xd5a63a, 'metal');
  m.ext(1.2, W + 0.35, 0, B - 0.3, -12, -7, CONC); m.ext(W + 0.35, W + 0.4, 0.5, B - 0.6, -8.2, -7.7, 0x26313a, 'glass'); for (const y of [1.3, 2.1, 2.9]) m.ext(W + 0.36, W + 0.42, y, y + 0.05, -8.2, -7.7, 0xe4e6e8);
  m.ext(1.2, 10, 0, G, -7, 0.2, 0xc3beb4);                                      // raised entrance platform
  m.ext(1.2, W, G, B - 0.3, -5.3, -5.2, 0x3d4d58, 'glass'); for (let x = 1.2; x <= W; x += 0.77) m.ext(x - 0.03, x + 0.03, G, B - 0.3, -5.2, -5.12, 0xe4e6e8, 'metal'); m.ext(3.6, 5.1, G, G + 1.15, -5.18, -5.1, 0x1b242b, 'glass');
  m.ext(1.2, W, 2.45, 2.75, -5.3, -2.6, 0xdedbd3);                              // mezzanine with railing
  for (let x = 2.4; x <= W; x += 0.3) m.ext(x - 0.015, x + 0.015, 2.75, 3.3, -2.66, -2.62, 0x9aa0a4, 'metal'); for (const y of [2.95, 3.12, 3.3]) m.ext(2.4, W, y, y + 0.035, -2.67, -2.62, 0x9aa0a4, 'metal');
  m.cyl(0.42, B - 0.3 - G, 4.7, G, -0.95, 0x7f868b, 'metal'); for (const y of [1.7, 2.5, 3.3]) m.cyl(0.43, 0.03, 4.7, y, -0.95, 0x5e6468);
  m.ext(0.1, 2.3, 2.4, 3.15, -2.7, -0.7, 0xf1efe9);                              // white landing and outside stair
  for (let i = 0; i < 9; i++) m.ext(2.3 + i * 0.24, 2.56 + i * 0.24, 2.35 - i * 0.165, 2.5 - i * 0.165, -2.2, -1.1, 0xe6e3db);
  for (const z of [-2.2, -1.1]) m.beam([2.3, 3.05, z], [4.5, 1.5, z], 0.04, 0.04, 0x8f969a, 'metal');
  m.beam([W + 0.5, G, -2.7], [W - 0.25, B - 0.3, -3.3], 0.75, 0.5, CONC); m.beam([W + 0.9, G, -5], [W, B - 0.3, -5], 0.7, 0.5, CONC);
  for (let i = 0; i < 6; i++) m.ext(2.6, 9.2, 0, G - i * 0.15, 0.2 + i * 0.4, 0.62 + i * 0.4, i % 2 ? 0xcbc6bb : 0xd6d2c8);   // broad steps
  for (const z of [2.6]) m.ext(1.6, 10.5, 0, 0.05, z, 11, 0xd2cec4);

  m.zone = "site";
  // tilted solar canopy on splayed legs
  const a = 0.3, c0 = [11.6, 3.5, 1.9], on = (u, v, w) => [c0[0] + u * Math.cos(a) - v * Math.sin(a), c0[1] + u * Math.sin(a) + v * Math.cos(a), c0[2] + w];
  for (const w of [-2.2, -0.73, 0.73, 2.2]) m.beam(on(-3.6, 0, w), on(3.6, 0, w), 0.12, 0.3, 0x5a6268, 'metal');
  for (let u = -3.6; u <= 3.61; u += 1.2) m.beam(on(u, 0.1, -2.25), on(u, 0.1, 2.25), 0.12, 0.16, 0x5a6268, 'metal');
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const p = on(-3 + i * 1.2, 0.24, -1.68 + k * 1.12); m.box(1.14, 0.05, 1.05, p[0], p[1], p[2], 0x1f3350, 'glass', 0, 0, a); }
  for (const w of [-1.5, 1.5]) { m.beam([10, 0, c0[2] + w], on(-1.6, -0.1, w), 0.42, 0.28, 0x6a7278, 'metal'); m.beam([13, 0, c0[2] + w], on(-0.2, -0.1, w), 0.42, 0.28, 0x6a7278, 'metal'); }

  // site
  m.ext(10.5, 16, 0, 0.04, -20, 11, 0xbfb39c); m.ext(-13, 1.6, 0, 0.45, 1.6, 2, 0xb1ada4); m.ext(-13, 1.6, 0, 0.42, -0.9, 1.6, 0x6f8f4c);
  for (let i = 0; i < 26; i++) { const x = -6 + i * 0.29, z = 1.3 - (i % 3) * 0.35; for (let k = 0; k < 6; k++) m.shape('cone', x + Math.cos(k) * 0.12, 0.75, z + Math.sin(k) * 0.12, 0.05, 0.75, 0.05, pick([0xd8c02e, 0xc4a92a, 0x9aa83a]), 'leaf', k, 0.45 * (k % 2 ? 1 : -1)); }
  m.ext(-13, 16, 0, 0.035, 8.3, 11, 0x5d6063); car(m, -5, 9.6, 0xe5e7e8);
  tree(m, -10.5, 4.4, 1.5); tree(m, -8.6, 6.3, 1.1); tree(m, -10.8, -5, 1.4); tree(m, -10.5, -12, 1.5); tree(m, 13.8, -9, 1.4); tree(m, 13.4, -15.5, 1.5); tree(m, -2.5, 5.6, 0.9);
  for (const [x, z, y] of [[4, 4], [4.7, 4.3], [6, 1.5, 0.45], [7.8, 5.5], [3.4, -1.8, G], [-3, 7.4]]) person(m, x, z, y);
}

/* ---------- 3. VKU: laid out in the pixel coordinates of the front photograph ---------- */
function buildVku(m) {
  const S = 24, X = p => (p - 336) / S, Y = p => (400 - p) / S;
  const R = (x0, x1, y0, y1, z1, d, c, k) => m.ext(X(x0), X(x1), Y(y1), Y(y0), z1 - d, z1, c, k);
  const WHITE = 0xf0f3f4, JOINT = 0xb7c2c9, RED = 0xe23b31, YEL = 0xf6b61a, BLUE = 0x2348cc, FRAME = 0x9dbccf, BACK = -8.4;
  plinth(m, -16, 16, -12, 13, 0xb9b7b1);

  for (const [a, b, s] of [[48, 167, -1], [505, 628, 1]]) {                       // tiled end pavilions
    m.ext(X(a), X(b), 0, Y(208), BACK, 0.6, WHITE);
    R(a - 3, b + 3, 203, 209, 0.72, 0.72 - BACK + 0.12, 0xd9574a);
    m.ext(X(a) + 0.2, X(b) - 0.2, Y(208), Y(203) + 0.02, BACK + 0.2, 0.5, 0xc9c6be);
    for (let p = a + 17; p < b - 3; p += 17) { R(p, p + 0.7, 209, 400, 0.612, 0.012, JOINT); m.ext(X(p), X(p + 0.7), 0, Y(209), BACK - 0.012, BACK, JOINT); }
    for (let p = 222; p < 398; p += 17) { R(a, b, p, p + 0.7, 0.612, 0.012, JOINT); m.ext(X(a) - 0.012, X(b) + 0.012, Y(p + 0.7), Y(p), BACK - 0.012, 0.6, JOINT); }
    const xs = s < 0 ? X(a) : X(b);
    for (let z = BACK + 0.7; z < 0.5; z += 0.71) m.ext(xs - 0.012, xs + 0.012, 0, Y(209), z, z + 0.03, JOINT);
    for (const y of [1.05, 3.4, 5.8]) for (const z of [-6.8, -4.9, -3, -1.1]) {    // side windows (not in the photo)
      const o = (e0, e1) => s < 0 ? [xs - e1, xs - e0] : [xs + e0, xs + e1];
      m.ext(...o(0, 0.04), y - 0.05, y + 1.1, z - 0.05, z + 0.85, 0xfafcfd); m.ext(...o(0.03, 0.06), y, y + 1.05, z, z + 0.8, 0x486a97, 'glass'); m.ext(...o(0.05, 0.07), y, y + 0.42, z, z + 0.8, BLUE, 'glass');
    }
  }
  const win = (x0, x1, y0, y1) => {
    R(x0 - 1.6, x1 + 1.6, y0 - 1.6, y1 + 1.6, 0.67, 0.07, 0xfbfdfd); R(x0, x1, y0, y1, 0.69, 0.03, 0x486a97, 'glass');
    const mid = y0 + (y1 - y0) * 0.58; R(x0, x1, mid, y1, 0.705, 0.02, BLUE, 'glass'); R(x0, x1, mid - 0.5, mid + 0.5, 0.73, 0.03, 0xfbfdfd); R((x0 + x1) / 2 - 0.5, (x0 + x1) / 2 + 0.5, y0, y1, 0.73, 0.03, 0xfbfdfd);
  };
  for (const x of [64, 99]) { win(x, x + 17, 237, 260); win(x - 4, x + 13, 295, 320); win(x - 12, x + 5, 355, 382); }
  for (const x of [556, 591]) { win(x, x + 17, 234, 258); win(x + 5, x + 22, 292, 317); win(x + 14, x + 31, 353, 380); }
  [[150,167,236,245,RED],[115,132,261,267,YEL],[144,161,293,302,RED],[126,143,320,326,YEL],[105,122,354,364,YEL],[68,86,355,364,RED],
   [521,539,233,243,YEL],[541,558,259,264,RED],[575,592,259,264,YEL],[528,545,290,300,RED],[547,564,318,323,RED],[551,566,351,360,YEL]]
    .forEach(([a, b, c, d, col]) => R(a, b, c, d, 0.66, 0.06, col));

  // recessed bays with sun louvres in front of glazed corridors
  for (const [a, b] of [[167, 232], [440, 505]]) {
    m.ext(X(a), X(b), 0, Y(228), BACK + 0.4, -1.3, 0xc7d0d5); m.ext(X(a), X(b), Y(229), Y(224), BACK + 0.3, 0.45, WHITE);
    for (const [t, u] of [[230, 272], [285, 331], [344, 398]]) {
      R(a, b, t, u, -1.25, 0.05, 0x5f7a8b, 'glass');
      for (let p = a + 8; p < b; p += 16) R(p, p + 1, t, u, -1.2, 0.05, 0xdfe5e8);
      for (let p = t + 1; p < u - 1; p += 4.6) R(a, b, p, p + 1.5, 0.02, 0.16, 0xe3e9ec, 'metal');
      for (const p of [a + 1, (a + b) / 2, b - 2]) R(p, p + 1, t, u, -0.1, 0.06, 0x9fb0ba, 'metal');
    }
    for (const p of [272, 331]) R(a, b, p, p + 13, 0.45, 1.75, WHITE);
  }
  R(211, 232, 219, 228, 0.55, 0.4, RED); R(440, 461, 217, 226, 0.55, 0.4, RED);
  R(185, 208, 273, 284, 0.52, 0.1, YEL); R(464, 488, 272, 283, 0.52, 0.1, YEL);
  R(158, 181, 333, 343, 0.8, 0.36, BLUE); R(492, 516, 331, 342, 0.8, 0.36, BLUE);

  // central portal: side frames, full-height louvre screen over a glazed hall
  m.ext(X(246), X(426), 0, Y(204), BACK, -0.9, 0xd4dade); R(246, 426, 224, 327, -0.86, 0.04, 0x41586a, 'glass');
  for (const a of [232, 426]) { R(a, a + 14, 204, 400, 1.5, 9.9, FRAME); for (let p = 221; p < 398; p += 17) R(a - 0.2, a + 14.2, p, p + 0.8, 1.512, 2.6, 0x7797ab); R(a + 6.6, a + 7.4, 204, 400, 1.512, 0.012, 0x7797ab); }
  R(246, 426, 204, 223, 1.2, 2.2, 0xc4ced4); R(246, 426, 222, 224, 1.3, 0.3, 0x8ea0ab);
  for (let p = 226; p < 327; p += 3.6) R(247, 425, p, p + 1.4, 1.0, 0.16, 0xe9eef0, 'metal');
  for (let p = 270; p < 425; p += 29) R(p, p + 1.4, 224, 328, 0.85, 0.08, 0xa3b1ba, 'metal');
  for (const [p, q] of [[294, 288], [378, 385]]) m.beam([X(p), Y(286), 1.1], [X(q), Y(328), 2.6], 0.05, 0.05, 0x9b2d2a);

  // signboard with the lettering of the real one
  R(233, 439, 153, 205, 1.55, 1.1, 0x1d67c4);
  m.plane(204 / S, 39 / S, canvasTex(2060, 394, (c, w, h) => {
    c.fillStyle = '#1d67c4'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    const t = (s, y, size, col = '#fff') => { c.fillStyle = col; c.font = `bold ${size}px Arial, sans-serif`; c.fillText(s, w / 2, y, w - 48); };
    t('ĐẠI HỌC ĐÀ NẴNG', 52, 62); t('TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN VÀ TRUYỀN THÔNG VIỆT - HÀN', 132, 68); t('VIETNAM - KOREA UNIVERSITY OF INFORMATION AND COMMUNICATION TECHNOLOGY', 208, 46);
    c.fillStyle = '#fff'; c.fillRect(40, 256, w - 80, 116);
    c.font = 'bold 86px Arial, sans-serif'; const words = [['NHÂN BẢN', '#d3262b'], [' - ', '#d3262b'], ['PHỤNG SỰ', '#e8a417'], [' - ', '#1d3fa8'], ['KHAI PHÓNG', '#1d3fa8']];
    let x = w / 2 - words.reduce((s, [q]) => s + c.measureText(q).width, 0) / 2; c.textAlign = 'left';
    for (const [q, col] of words) { c.fillStyle = col; c.fillText(q, x, 316); x += c.measureText(q).width; }
  }), 0, Y(177.5), 1.565);
  R(232, 440, 152, 158, 1.62, 1.25, YEL); [[232, 301, RED], [301, 371, YEL], [371, 440, BLUE]].forEach(([a, b, c]) => R(a, b, 197, 205, 1.62, 1.25, c));
  for (const p of [250, 336, 421]) m.beam([X(p), Y(204), -3], [X(p), Y(160), 0.4], 0.08, 0.08, 0x8b979f, 'metal');      // bracing behind the sign
  m.image(new URL("./assets/vku-sign-logo.webp", import.meta.url).href, 50 / S, 0, Y(255), 1.12);

  // entrance canopy, notice band, banded columns, lobby
  R(257, 415, 327, 337, 3.5, 4.3, 0xf7f9fa); R(257, 415, 337, 341, 3.5, 4.3, 0x2b7fc0); R(262, 410, 325, 327, 3.3, 3.9, 0xdfe4e7);
  R(285, 388, 342, 356, 3.1, 0.12, 0x2160b0);
  m.plane(101 / S, 13 / S, canvasTex(808, 104, (c, w, h) => { c.fillStyle = '#2160b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8eefb'; for (const [y, a] of [[24, 0.86], [50, 0.8], [76, 0.7]]) for (let x = w * (1 - a) / 2; x < w * (1 + a) / 2; x += 34) c.fillRect(x, y, 25, 9); }), X(336.5), Y(349), 3.112);
  for (const p of [291, 381]) { m.cyl(0.26, Y(341), X(p), 0, 2.9, 0xf7f7f4); [[YEL, 373], [RED, 367], [BLUE, 379]].forEach(([c, q]) => m.cyl(0.275, 5 / S, X(p), Y(q), 2.9, c)); }
  for (const p of [262, 410]) m.ext(X(p) - 0.15, X(p) + 0.15, 0, Y(341), -0.6, -0.3, 0xe9e5dc);
  R(246, 426, 341, 400, -0.85, 0.05, 0xe3dac8); R(246, 426, 327, 341, 0.9, 1.8, 0xe8ecee);
  R(306, 368, 350, 400, -0.8, 0.06, 0x2d3b46, 'glass'); for (const p of [306, 321, 336.5, 352, 367]) R(p, p + 1.2, 350, 400, -0.74, 0.06, 0xd4dadd, 'metal'); R(306, 368, 363, 364.2, -0.74, 0.06, 0xd4dadd, 'metal');
  m.ext(X(250), X(300), 0, 0.02, -0.8, 1.4, 0xd8d2c5); m.ext(X(372), X(422), 0, 0.02, -0.8, 1.4, 0xd8d2c5);
  const FL = [[0xd62828, 0xf5c518], [0xffffff, 0xd62828], [0x1d4ed8, 0xffffff], [0x15803d, 0xf5c518], [0xd62828, 0xffffff], [0x111827, 0xf5c518], [0xffffff, 0x1d4ed8], [0xf59e0b, 0x15803d]];
  for (const s of [250, 392]) for (let i = 0; i < 6; i++) { const p = s + i * 5.6, [c1, c2] = FL[(i + (s > 300 ? 2 : 0)) % 8]; m.cyl(0.018, 1.75, X(p), 0, 0.9, 0xb9a15a, 'metal'); R(p + 0.4, p + 4.8, 361, 372, 0.9, 0.02, c1); R(p + 0.4, p + 4.8, 372, 383, 0.9, 0.02, c2); }
  for (let i = 0; i < 4; i++) m.ext(-4.9 - i * 0.28, 4.9 + i * 0.28, 0, 0.28 - i * 0.07, 1.5, 3.7 + i * 0.3, i % 2 ? 0xc9c5bd : 0xb7b3aa);
  // plain rear elevation (no photo of it was found)
  for (const y of [1.05, 3.4, 5.8]) for (let x = -11.4; x < 11.5; x += 1.62) { m.ext(x, x + 0.85, y, y + 1.05, BACK - 0.05, BACK + 0.45, 0x486a97, 'glass'); }
  m.ext(X(246), X(426), Y(204), Y(200), BACK, 0.4, 0xc9c6be);

  m.zone = "site";
  // forecourt: brick walk, paving joints, plaque, benches, red car, planting, national flag
  m.ext(-4, 4, 0, 0.04, 4.5, 13, 0xb05f4d); for (let z = 5; z < 13; z += 0.5) m.ext(-4, 4, 0.04, 0.045, z, z + 0.03, 0x8f4a3b); for (let x = -3.5; x < 4; x += 0.5) m.ext(x, x + 0.03, 0.04, 0.045, 4.5, 13, 0x8f4a3b);
  for (let z = 4.5; z < 13; z += 1.4) for (const [a, b] of [[-16, -4], [4, 16]]) m.ext(a, b, 0, 0.012, z, z + 0.03, 0x9f9d97);
  for (const [a, b] of [[-14, -5.4], [5.4, 14]]) { m.ext(a, b, 0, 0.16, 0.9, 2.2, 0xa9a59c); hedge(m, a + 0.3, b, 1.5, 0.8); }
  for (const x of [-12.8, 11.8]) { m.box(1.6, 0.07, 0.42, x, 0.42, 5.1, 0x8a4b2a); m.box(1.6, 0.4, 0.06, x, 0.55, 4.88, 0x8a4b2a, 'matte', -0.2); for (const d of [-0.65, 0.65]) m.box(0.07, 0.42, 0.4, x + d, 0, 5.1, 0x2c2c2c); }
  m.box(2.1, 0.08, 1.05, -11.3, 0.55, 3.6, 0x59646f, 'metal', 0.75); m.box(1.7, 0.5, 0.5, -11.3, 0, 3.4, 0x7c858c);
  car(m, 10.8, 3.4, 0x8f1e2b);
  m.cyl(0.04, 6.6, -9.8, 0, 2.6, 0xd7dbde, 'metal');
  m.plane(1.35, 0.9, canvasTex(270, 180, (c, w, h) => { c.fillStyle = '#da251d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffde00'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 21 : 54, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)); } c.fill(); }), -9.08, 6.1, 2.6).material.side = THREE.DoubleSide;
  tree(m, -14.2, 4, 1.5); tree(m, 14, 5, 1.7); tree(m, 14.3, 0.4, 1.4); for (const x of [-13, -7, 0, 7, 13]) tree(m, x, -10.4, 1.2);
  for (const [x, z] of [[-1.2, 7], [-0.5, 7.2], [2, 9.5], [-3, 5.4], [6.5, 6.3]]) person(m, x, z);
}

const BUILDERS = { vku: buildVku, jnu: buildJeju, kmutnb: buildKmutnb };

export function buildCampusModel(id, cuts, materials, onTexture) {
  seed = 7;
  const builder = new ModelBuilder(cuts, onTexture);
  BUILDERS[id](builder);
  return builder.finish(materials);
}
