// The castle: curtain wall, twin gate towers, courtyard fountains and the long keep.
import { T, RY, RX, RZ, S, hex, mix, noise, shade } from './kit.mjs';

export const C = {
  stone: 0xbdb7a8, stoneL: 0xd2ccbb, stoneD: 0x98958a, stoneB: 0xa8abaa, slate: 0x5f7488, slateD: 0x4b5e72, tile: 0xc7623b, tileD: 0xa94e2f, thatch: 0xd8ab52, wood: 0x8a5a35, woodL: 0xa97445, woodD: 0x5f3d25,
  plaster: 0xf1e3c4, plaster2: 0xe8d3a8, iron: 0x4b4f55, gold: 0xf0b640, orb: 0xff9d2e, blue: 0x2f64ad, blueD: 0x23508f, red: 0xc2473a, cream: 0xf6ecd2, glass: 0xffd27a, leaf: 0x6f9d3e, leafL: 0x9dc255, leafD: 0x4c7a34, dark: 0x2c2a2b,
};

/** Rounded merlons along a straight run from a to b (local x), at height y. */
export function merlons(m, len, y, z, { w = 0.86, gap = 0.62, h = 0.82, d = 0.66, col = C.stoneL } = {}) {
  const n = Math.max(1, Math.floor((len + gap) / (w + gap))), p = (len - n * w) / Math.max(1, n - 1 || 1);
  for (let i = 0; i < n; i++) m.box(n === 1 ? 0 : -len / 2 + w / 2 + i * (w + p), y, z, w, h, d, col, { b: 0.1, vary: 0.1, jit: 0.04, open: true });
}
/** A few proud blocks scattered over a wall face (local x along the wall, face at +z). */
export function accents(m, w, h, z, k = 0.16, col = C.stone, y0 = 0.5) {
  const rows = Math.floor((h - y0) / 0.52);
  for (let r = 0; r < rows; r++) for (let x = -w / 2 + 0.5 + (r % 2) * 0.5; x < w / 2 - 0.4; x += 1) if (m.r() < k) m.box(x, y0 + r * 0.52, z, 0.74 + m.r() * 0.2, 0.4, 0.13, shade(col, 0.86 + m.r() * 0.26), { b: 0.05, jit: 0.03 });
}
/** Arched opening: stone surround plus a recessed panel. Faces +z. */
export function arch(m, w, h, { col = C.stoneL, depth = 0.24, inner = null, sill = false } = {}) {
  const r = w / 2, n = Math.max(5, Math.round(w * 4) | 1), hh = h - r;
  for (const s of [-1, 1]) for (let y = 0; y < hh - 0.05; y += 0.46) m.box(s * (r + 0.12), y, 0, 0.3, Math.min(0.44, hh - y), depth, col, { b: 0.05, vary: 0.12 });
  for (let i = 0; i < n; i++) { const a = Math.PI * ((i + 0.5) / n); m.at(T(Math.cos(a) * (r + 0.13), hh + Math.sin(a) * (r + 0.13), 0), RZ(a - Math.PI / 2), () => m.box(0, -0.15, 0, (Math.PI * (r + 0.13)) / n * 0.96, i === (n - 1) / 2 ? 0.42 : 0.32, depth + (i === (n - 1) / 2 ? 0.08 : 0), col, { b: 0.045, vary: 0.12 })); }
  if (sill) m.box(0, -0.14, 0.05, w + 0.6, 0.16, depth + 0.16, col, { b: 0.05 });
  if (inner) { const q = Array.from({ length: 11 }, (_, i) => { const a = (Math.PI * i) / 10; return [Math.cos(a) * r, hh + Math.sin(a) * r, 0.03]; }); inner.draw([[-r, 0, 0.03], [r, 0, 0.03], ...q]); }
}
/** A lit window: glowing pane, cross bars and a stone or timber frame. */
export function window(m, glow, w, h, { arched = true, frame = C.stoneL, bars = C.woodD, sill = true, tint = C.glass } = {}) {
  const pane = pts => { glow.m = m.m; glow.face(...pts, tint); };
  if (arched) arch(m, w, h, { col: frame, depth: 0.2, inner: { draw: pane }, sill });
  else { pane([[-w / 2, 0, 0.03], [w / 2, 0, 0.03], [w / 2, h, 0.03], [-w / 2, h, 0.03]]); for (const s of [-1, 1]) m.box(s * (w / 2 + 0.06), -0.06, 0.02, 0.15, h + 0.12, 0.17, frame, { b: 0.04 }); m.box(0, h, 0.02, w + 0.3, 0.16, 0.2, frame, { b: 0.04 }); if (sill) m.box(0, -0.16, 0.05, w + 0.36, 0.15, 0.28, frame, { b: 0.04 }); }
  m.box(0, 0, 0.05, 0.075, h - (arched ? 0.04 : 0), 0.06, bars, { b: 0.02 }); m.box(0, h * 0.46, 0.05, w, 0.075, 0.06, bars, { b: 0.02 });
}
/** Plank door with iron straps, arched top. Faces +z. */
export function door(m, w, h, { col = C.wood, frame = C.stoneL, arched = true, knob = 1 } = {}) {
  const r = w / 2, n = Math.max(3, Math.round(w / 0.3));
  if (arched) arch(m, w, h, { col: frame, depth: 0.34 }); else { for (const s of [-1, 1]) m.box(s * (r + 0.1), 0, 0.02, 0.22, h + 0.1, 0.26, frame, { b: 0.05 }); m.box(0, h, 0.02, w + 0.52, 0.24, 0.3, frame, { b: 0.05 }); }
  for (let i = 0; i < n; i++) { const x = -r + (i + 0.5) * (w / n), t = arched ? h - r + Math.sqrt(Math.max(0, r * r - x * x)) : h; m.box(x, 0, 0.03, w / n - 0.025, t, 0.12, col, { b: 0.03, vary: 0.2 }); }
  for (const y of [0.22, 0.62]) m.box(0, h * y, 0.1, w * 0.94, 0.11, 0.05, C.iron, { b: 0.02 });
  m.ball(knob * r * 0.62, h * 0.42, 0.17, 0.09, 0.09, 0.07, C.gold, { detail: 1, jit: 0, soft: 1 });
}
/** A hanging banner with RuneHunter's own orb on it. Drawn into the cloth mesh. */
export function banner(cloth, m, w, h, { col = C.blue, trim = C.gold } = {}) {
  cloth.m = m.m; const n = 7, z = 0.1, edge = 0.09;
  const row = (y0, y1, x0, x1, c, zz) => cloth.face([x0, y1, zz], [x1, y1, zz], [x1, y0, zz], [x0, y0, zz], c);
  for (let i = 0; i < n; i++) { const a = (-h * i) / n, b = (-h * (i + 1)) / n; row(a, b, -w / 2, w / 2, shade(col, 1 - i * 0.012), z); row(a, b, -w / 2, -w / 2 + edge, trim, z + 0.012); row(a, b, w / 2 - edge, w / 2, trim, z + 0.012); }
  cloth.face([-w / 2, -h, z], [0, -h, z], [-w / 4, -h - w * 0.32, z], col); cloth.face([0, -h, z], [w / 2, -h, z], [w / 4, -h - w * 0.32, z], col);
  const disc = (r, c, zz, y = -h * 0.42, x = 0) => cloth.face(...Array.from({ length: 16 }, (_, k) => [x + Math.cos((k / 16) * 6.2832) * r, y + Math.sin((k / 16) * 6.2832) * r, zz]), c);
  disc(w * 0.33, C.gold, z + 0.014); disc(w * 0.265, C.orb, z + 0.024); disc(w * 0.09, 0xffe2a8, z + 0.034, -h * 0.42 + w * 0.1, -w * 0.09);
  m.box(0, -0.05, 0.08, w + 0.34, 0.12, 0.12, C.wood, { b: 0.04 }); for (const s of [-1, 1]) m.ball(s * (w / 2 + 0.2), 0.01, 0.08, 0.1, 0.1, 0.1, C.gold, { detail: 1, jit: 0, soft: 1 });
}
/** Round tower with a flared, crenellated crown. */
export function tower(m, x, z, r, h, { n = 16, crown = 0.42, merl = 8, seg = 5, phase = 0 } = {}) {
  m.drum(x, -0.3, z, r * 1.12, r * 1.06, 0.95, n, C.stoneD, { b: 0.12, vary: 0.04 });
  m.drum(x, 0.5, z, r * 1.01, r * 0.95, h - 0.5, n, C.stone, { seg, cap: false });
  for (let k = 0; k < Math.round(r * h * 1.5); k++) { const a = m.r() * 6.283, y = 0.8 + m.r() * (h - 1.9), rr = mix(r * 1.01, r * 0.95, y / h); m.at(T(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr), RY(Math.PI / 2 - a), () => m.box(0, 0, 0, 0.6 + m.r() * 0.2, 0.36, 0.15, shade(C.stone, 0.86 + m.r() * 0.28), { b: 0.06 })); }
  m.drum(x, h - 0.5, z, r * 0.95, r + crown, 0.62, n, C.stoneD, { cap: false }); m.drum(x, h + 0.12, z, r + crown, r + crown, 0.5, n, C.stoneL, { b: 0.08, roofc: 0xb2a98f });
  for (let k = 0; k < merl; k++) { const a = phase + (k / merl) * Math.PI * 2, rr = r + crown - 0.34; m.at(T(x + Math.cos(a) * rr, h + 0.58, z + Math.sin(a) * rr), RY(Math.PI / 2 - a), () => m.box(0, 0, 0, ((rr * 6.283) / merl) * 0.6, 0.78, 0.6, C.stoneL, { b: 0.1, vary: 0.1, open: true })); }
}
export function flag(m, cloth, x, y, z, h = 3.2, col = C.blue) {
  m.drum(x, y, z, 0.09, 0.06, h, 6, C.woodD, { cap: true }); m.ball(x, y + h + 0.1, z, 0.17, 0.17, 0.17, C.orb, { detail: 1, jit: 0, soft: 1 });
  cloth.m = m.m; const w = 2.1, n = 7;
  for (let i = 0; i < n; i++) { const a = (w * i) / n, b = (w * (i + 1)) / n, t = 0.62 * (1 - (0.35 * i) / n), u = 0.62 * (1 - (0.35 * (i + 1)) / n), yy = y + h - 0.75; cloth.face([x + a, yy - t, z], [x + b, yy - u, z], [x + b, yy + u, z], [x + a, yy + t, z], shade(col, 1 - 0.02 * i)); cloth.face([x + a, yy + t, z - 0.01], [x + b, yy + u, z - 0.01], [x + b, yy - u, z - 0.01], [x + a, yy - t, z - 0.01], shade(col, 0.92)); }
}
/** Climbing ivy over a wall patch facing +z. */
export function ivy(m, w, h, dens = 5) {
  for (let i = 0; i < w * h * dens; i++) { const x = (m.r() - 0.5) * w, y = m.r() ** 1.5 * h * (0.55 + 0.45 * (noise(x * 1.2 + 5, h) * 0.5 + 0.5)); const s = 0.16 + m.r() * 0.2; m.ball(x, y, 0.06, s * 1.2, s, s * 0.6, [C.leaf, C.leafD, C.leafL][Math.floor(m.r() * 3)], { detail: 0, jit: 0.2, soft: 0.6 }); }
}

export const WALL = [[5, -7.4], [5, -11], [-1, -17], [-8, -17.4], [-9.6, -19], [-18, -19], [-21, -16], [-21, 14], [-18, 17], [-9.6, 17], [-8, 15.4], [-1, 15], [5, 9], [5, 6]];

export function castle(m, glow, cloth, water) {
  // Curtain wall
  for (let i = 0; i < WALL.length - 1; i++) {
    const a = WALL[i], b = WALL[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), out = Math.atan2(-dz, dx); // +z of the local frame points into the ward
    m.at(T((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), RY(out), () => {
      m.box(0, -0.4, 0, l + 0.5, 0.9, 1.34, C.stoneD, { b: 0.1, cell: 1.7 }); m.box(0, 0.4, 0, l + 0.2, 2.9, 1.06, C.stone, { b: 0.05, cell: 1.15 });
      m.box(0, 3.2, 0, l + 0.5, 0.3, 1.5, C.stoneL, { b: 0.09, cell: 1.7, roofc: 0xb9b19a });
      merlons(m, l + 0.1, 3.46, -0.42); accents(m, l, 3, 0.53, 0.12); m.at(RY(Math.PI), () => accents(m, l, 3, 0.53, 0.18));
    });
  }
  WALL.forEach(([x, z], i) => { if (i === 0 || i === WALL.length - 1) return; m.drum(x, -0.4, z, 1.02, 0.96, 4.5, 10, C.stone, { b: 0.12, seg: 4 }); m.drum(x, 3.55, z, 1.02, 1.2, 0.34, 10, C.stoneD, { cap: false }); m.drum(x, 3.85, z, 1.2, 1.2, 0.36, 10, C.stoneL, { b: 0.09 }); for (let k = 0; k < 5; k++) { const a = 0.3 + (k / 5) * 6.283; m.at(T(x + Math.cos(a) * 0.86, 4.2, z + Math.sin(a) * 0.86), RY(Math.PI / 2 - a), () => m.box(0, 0, 0, 0.6, 0.6, 0.45, C.stoneL, { b: 0.09, vary: 0.1, open: true })); } });
  // Gatehouse
  for (const z of [-5.35, 3.95]) {
    tower(m, 7, z, 2.12, 6.5, { phase: 0.2 });
    m.at(T(9.02, 4.9, z), RY(Math.PI / 2), RX(-0.012), () => banner(cloth, m, 1.5, 2.9));
    m.at(T(7, 2.9, z), RY(z < 0 ? Math.PI * 0.82 : Math.PI * 0.18), T(0, 0, 2.03), () => window(m, glow, 0.5, 1.15));
    m.at(T(7, 1.5, z), RY(Math.PI / 2 + (z < 0 ? 0.8 : -0.8)), T(0, 0, 2.06), () => lantern(m, glow));
  }
  m.at(T(7, 0, -0.7), RY(Math.PI / 2), () => {
    for (const s of [-1, 1]) m.box(s * 2.25, 0, 0, 1.1, 3.6, 1.9, C.stone, { b: 0.06, cell: 1 });
    m.box(0, 3.55, 0, 5.8, 1.5, 1.9, C.stone, { b: 0.06, cell: 1 }); m.box(0, 5, 0, 6, 0.3, 2.2, C.stoneL, { b: 0.08, roofc: 0xb9b19a }); merlons(m, 5, 5.26, 0.72); merlons(m, 5, 5.26, -0.72);
    for (const s of [1, -1]) m.at(RY(s > 0 ? 0 : Math.PI), T(0, 0, 0.96), () => arch(m, 3.3, 3.5, { col: C.stoneL, depth: 0.36 }));
    for (let i = -3; i <= 3; i++) { const x = i * 0.46, t = 1.85 + Math.sqrt(Math.max(0, 1.65 ** 2 - x * x)); m.box(x, 2.45, 0.3, 0.13, Math.max(0.2, t - 2.45), 0.13, C.woodD, { b: 0.03 }); m.drum(x, 2.46, 0.3, 0.085, 0.01, 0.001 + 0.28, 5, C.iron, { rx: Math.PI, cap: false }); }
    for (const y of [2.62, 3.08]) m.box(0, y, 0.3, 3.1, 0.12, 0.17, C.woodD, { b: 0.03 });
    m.at(T(0, 4.62, 1), () => orbCrest(m, glow, 0.42));
  });
  // Keep
  const kx = -11, kz = -1;
  m.box(kx, -0.4, kz, 12.7, 1.1, 20.7, C.stoneD, { b: 0.12, cell: 1.8 }); m.box(kx, 0.6, kz, 12, 6.7, 20, C.stone, { b: 0.06, cell: 1.2 }); m.box(kx, 7.25, kz, 12.7, 0.36, 20.7, C.stoneL, { b: 0.1, cell: 1.8, roofc: 0xb7ae95 });
  m.box(kx - 0.6, 7.5, kz, 8.2, 4, 12.6, C.stone, { b: 0.06, cell: 1.2 }); m.box(kx - 0.6, 11.45, kz, 8.9, 0.36, 13.3, C.stoneL, { b: 0.1, cell: 1.8, roofc: 0xb7ae95 });
  m.box(kx - 0.8, 11.7, kz, 5, 3.3, 5.4, C.stone, { b: 0.06, cell: 1.2 }); m.box(kx - 0.8, 14.9, kz, 5.7, 0.36, 6.1, C.stoneL, { b: 0.1, cell: 1.6, roofc: 0xb7ae95 });
  for (const [w, d, y, cx] of [[12.7, 20.7, 7.56, kx], [8.9, 13.3, 11.76, kx - 0.6], [5.7, 6.1, 15.2, kx - 0.8]]) for (const [r, l, o] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) m.at(T(cx, 0, kz), RY(r), () => merlons(m, l - 1.9, y, o / 2 - 0.34));
  for (const [w, d, y, h, cx] of [[12, 20, 0.6, 6.4, kx], [8.2, 12.6, 7.6, 3.6, kx - 0.6], [5, 5.4, 11.9, 2.8, kx - 0.8]]) for (const [r, l, o] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) m.at(T(cx, y, kz), RY(r), () => accents(m, l - 0.6, h, o / 2, 0.11, C.stone, 0.4));
  for (const [x, z] of [[-17, -11], [-17, 9], [-5, -11], [-5, 9]]) tower(m, x, z, 1.62, 9.3, { n: 14, merl: 7, crown: 0.36 });
  // Keep, east front: steps, doors, banners and windows
  m.at(T(-5, 0, -0.7), RY(Math.PI / 2), () => {
    m.box(0, -0.3, 0.7, 5.6, 4.9, 1.7, C.stone, { b: 0.08, cell: 1.1 }); m.box(0, 4.5, 0.75, 6.1, 0.34, 2.1, C.stoneL, { b: 0.09, roofc: 0xb7ae95 }); merlons(m, 5.7, 4.8, 1.36, { w: 0.74, h: 0.62 });
    m.at(T(0, 0.42, 1.52), () => { door(m, 2.5, 3.2); m.box(0, 0, 0.16, 0.07, 3.1, 0.05, C.woodD, { b: 0.02 }); });
    for (let i = 0; i < 3; i++) m.box(0, -0.2, 2.5 + i * 0.42, 3.9 + i * 0.36, 0.62 - i * 0.2, 1.3 - i * 0.04, C.stoneL, { b: 0.07, vary: 0.06 });
    for (const s of [-1, 1]) { m.at(T(s * 2.24, 3.7, 1.57), () => banner(cloth, m, 0.86, 1.9)); m.at(T(s * 3.4, 1.7, 0.1), () => lantern(m, glow)); m.at(T(s * 5, 6.5, 0.02), () => banner(cloth, m, 1.4, 3)); for (const x of [3.35, 7]) m.at(T(s * x, 4.4, 0.02), () => window(m, glow, 0.7, 1.5)); m.at(T(s * 7, 1.5, 0.02), () => window(m, glow, 0.7, 1.4)); }
    m.at(T(0, 5.5, 0.03), () => window(m, glow, 1.1, 1.6)); for (const x of [-4, -1.4, 1.4, 4]) m.at(T(x, 8.5, -2.5), () => window(m, glow, 0.62, 1.4)); m.at(T(0, 12.6, -4.3), () => window(m, glow, 1, 1.6));
  });
  // Keep, other faces
  m.at(T(-17, 0, -0.7), RY(-Math.PI / 2), () => {
    m.at(T(0, 0.1, 0.02), () => door(m, 1.5, 2.3)); m.box(0, -0.2, 0.6, 2.3, 0.3, 1, C.stoneL, { b: 0.06 });
    for (const x of [-7, -3.6, 3.6, 7]) m.at(T(x, 4.4, 0.02), () => window(m, glow, 0.64, 1.4)); for (const x of [-3.6, 0, 3.6]) m.at(T(x, 8.6, -2.3), () => window(m, glow, 0.62, 1.3));
    m.at(T(5.2, 0, 0.05), () => ivy(m, 3, 5.4)); m.at(T(-7.4, 0, 0.05), () => ivy(m, 2, 3.6));
  });
  for (const s of [1, -1]) m.at(T(kx, 0, kz + s * 10), RY(s > 0 ? 0 : Math.PI), () => { for (const x of [-2.4, 2.4]) { m.at(T(x, 4.4, 0.02), () => window(m, glow, 0.7, 1.5)); m.at(T(x, 1.4, 0.02), () => window(m, glow, 0.6, 1.2)); } m.at(T(0, 6.6, 0.02), () => banner(cloth, m, 1.4, 3.2)); m.at(T(0.6, 8.6, -3.7), () => window(m, glow, 0.62, 1.3)); });
  flag(m, cloth, kx - 0.8, 15.2, kz, 4.4); for (const z of [-11, 9]) flag(m, cloth, -5, 9.8, z, 2.6, C.red);
  // Courtyard fountains
  for (const z of [-8.6, 7.5]) {
    m.drum(0, -0.15, z, 1.95, 1.85, 0.32, 12, C.stoneD, { b: 0.08 }); m.lathe(0, 0.1, z, [[1.62, 0], [1.72, 0.12], [1.62, 0.52], [1.74, 0.62], [1.72, 0.76], [1.42, 0.76], [1.36, 0.5]], 14, C.stoneL, { soft: 0.6 });
    m.drum(0, 0.3, z, 0.34, 0.24, 1.25, 9, C.stone); m.lathe(0, 1.35, z, [[0.2, 0], [0.7, 0.2], [0.82, 0.36], [0.66, 0.34], [0.5, 0.28]], 12, C.stoneL, { soft: 0.7 }); m.drum(0, 1.6, z, 0.16, 0.1, 0.5, 8, C.stone); m.ball(0, 2.22, z, 0.2, 0.2, 0.2, C.gold, { detail: 1, jit: 0, soft: 1 });
    water.disc(0, 0.72, z, 1.45, 1.45, -20); water.disc(0, 1.66, z, 0.58, 0.58, -20);
  }
}
/** Iron wall lantern, faces +z. */
export function lantern(m, glow) {
  m.box(0, 0.34, 0.16, 0.08, 0.08, 0.36, C.iron, { b: 0.02 }); m.drum(0, 0.28, 0.34, 0.17, 0.03, 0.17, 6, C.iron); m.drum(0, -0.12, 0.34, 0.12, 0.15, 0.06, 6, C.iron);
  glow.m = m.m; glow.drum(0, -0.06, 0.34, 0.11, 0.14, 0.34, 6, 0xffb648, { b: 0 }); for (let k = 0; k < 3; k++) m.at(T(0, 0, 0.34), RY((k / 3) * 6.283), () => m.box(0.145, -0.08, 0, 0.03, 0.38, 0.03, C.iron, { b: 0.008 }));
}
/** RuneHunter's orb, set in a ring. */
export function orbCrest(m, glow, r) {
  for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; m.at(T(Math.cos(a) * r, Math.sin(a) * r, 0), RZ(a), () => m.box(0, -r * 0.3, 0, r * 0.3, r * 0.6, 0.16, C.gold, { b: 0.04, vary: 0.08 })); }
  glow.m = m.m; glow.ball(0, 0, 0.02, r * 0.82, r * 0.82, r * 0.5, 0xff9a2c, { detail: 2, jit: 0, soft: 1, top: 0xffd488 });
}
