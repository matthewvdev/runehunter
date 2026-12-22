// Church, graveyard, shops, farms, bridges: everything in town that is not the castle.
import { T, RY, RX, RZ, S, hex, mix, noise, shade, mixc, spline } from './kit.mjs';
import { C, arch, accents, banner, door, ivy, lantern, merlons, window, orbCrest } from './castle.mjs';
import { ground, bridgeY, WATER_Y, FIELDS } from './land.mjs';

/** Gable roof over a w × d plan. The ridge runs along local z. */
export function gable(m, w, d, y, rise, col, { over = 0.55, end = C.plaster, trim = C.woodD, row = 0.62, thick = 0.14, ridge = null } = {}) {
  const hw = w / 2 + over, hd = d / 2 + over, k = rise / (w / 2), low = y - over * k, sl = Math.hypot(hw, rise + over * k);
  for (const s of [1, -1]) m.at(RY(s > 0 ? 0 : Math.PI), () => {
    m.shingles([hw, low, hd], [0, 0, -1], [-hw, rise + over * k, 0], hd * 2, sl, col, { row, thick });
    m.face([hw, low - 0.02, hd - 0.04], [hw, low - 0.02, -hd + 0.04], [0, y + rise - 0.02, -hd + 0.04], [0, y + rise - 0.02, hd - 0.04], shade(col, 0.72));
    m.face([hw, low - 0.16, -hd + 0.04], [hw, low - 0.16, hd - 0.04], [0, y + rise - 0.16, hd - 0.04], [0, y + rise - 0.16, -hd + 0.04], shade(C.woodD, 0.9));
    for (let q = 0; q < 6; q++) { const a = q / 6, b = (q + 1) / 6; m.grid([(-w / 2) * (1 - a), y - 0.02 + rise * a, d / 2], [(w / 2) * (1 - a), y - 0.02 + rise * a, d / 2], [(w / 2) * (1 - b) + 0.001, y - 0.02 + rise * b, d / 2], [(-w / 2) * (1 - b) - 0.001, y - 0.02 + rise * b, d / 2], Math.max(1, Math.round((w * (1 - a)) / 0.9)), 1, end); }
  });
  for (const z of [hd, -hd]) for (const s of [1, -1]) m.at(T(s * hw, low - 0.08, z), RZ(s * (Math.PI / 2 - Math.atan2(rise + over * k, hw))), () => m.box(0, -0.1, 0, 0.26, sl + 0.22, 0.17, trim, { b: 0.05 }));
  m.box(0, y + rise - 0.1, 0, 0.42, 0.32, hd * 2 + 0.16, ridge || shade(col, 0.82), { b: 0.1, cell: 0.9 });
}
/** Timber-framed walls with a stone footing. Centre at the origin, door side is +z. */
export function frame(m, w, d, h, { wall = C.plaster, y = 0, foot = true, braces = true, mid = true } = {}) {
  if (foot) { m.box(0, y - 0.5, 0, w + 0.26, 1.06, d + 0.26, C.stoneD, { b: 0.09, cell: 1.2 }); for (const [r, l, o] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) m.at(RY(r), () => { for (let x = -l / 2 + 0.36; x < l / 2; x += 0.72) m.box(x, y + 0.06, o / 2 + 0.12, 0.62, 0.4, 0.14, C.stoneB, { b: 0.06, vary: 0.26, jit: 0.04 }); }); }
  m.box(0, y + 0.5, 0, w, h - 0.5, d, wall, { b: 0.02, cell: 0.95 });
  for (const [r, l, o] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) m.at(T(0, y, 0), RY(r), () => {
    const z = o / 2 + 0.02, b = (x, yy, ww, hh) => m.box(x, yy, z, ww, hh, 0.16, C.wood, { b: 0.04, vary: 0.12 });
    b(0, h - 0.26, l + 0.16, 0.28); b(0, 0.5, l + 0.1, 0.2); if (mid) b(0, h * 0.56, l, 0.16);
    const n = Math.max(2, Math.round(l / 1.9)); for (let i = 0; i <= n; i++) b(-l / 2 + (l * i) / n, 0.5, i === 0 || i === n ? 0.3 : 0.18, h - 0.6);
    if (braces) for (const s of [-1, 1]) m.at(T(s * (l / 2 - l / n / 2), h * 0.56, z), RZ(s * 0.62), () => m.box(0, 0, 0, 0.15, h * 0.42, 0.13, C.wood, { b: 0.03 }));
  });
}
export function chimney(m, x, y, z, h, { w = 0.95, col = C.stoneB } = {}) {
  m.box(x, y, z, w, h, w, col, { b: 0.07, cell: 0.9 }); for (let i = 0; i < h * 3.4; i++) m.at(T(x, y + m.r() * (h - 0.5), z), RY(Math.floor(m.r() * 4) * (Math.PI / 2)), () => m.box((m.r() - 0.5) * w * 0.5, 0, w / 2, 0.42, 0.26, 0.12, shade(col, 0.84 + m.r() * 0.3), { b: 0.05 }));
  m.box(x, y + h, z, w + 0.26, 0.24, w + 0.26, C.stoneD, { b: 0.07 }); for (const s of [-1, 1]) m.drum(x + s * w * 0.22, y + h + 0.2, z, 0.17, 0.2, 0.42, 7, C.tileD, { b: 0.04, roofc: C.dark });
  return [x, y + h + 0.6, z];
}
const barrel = (m, x, z, y = 0, s = 1) => m.at(T(x, y, z), S(s), RY(m.r() * 6), () => { m.lathe(0, 0, 0, [[0.36, 0], [0.45, 0.3], [0.47, 0.5], [0.45, 0.7], [0.37, 1], [0.3, 0.98], [0, 0.93]], 9, 0x9a6a3c, { soft: 0.55 }); for (const yy of [0.17, 0.77]) m.lathe(0, yy, 0, [[0.435, 0], [0.455, 0.02], [0.455, 0.1], [0.435, 0.12]], 9, C.iron); });
const crate = (m, x, z, y = 0, s = 0.9, r = 0) => m.at(T(x, y, z), RY(r), () => { m.box(0, 0, 0, s, s * 0.86, s, 0xb98350, { b: 0.04 }); for (const q of [0, 1, 2, 3]) m.at(RY((q * Math.PI) / 2), () => { for (const t of [0, 0.74]) m.box(0, s * t * 0.86, s / 2, s * 1.05, s * 0.2, 0.08, C.wood, { b: 0.03, vary: 0.14 }); for (const t of [-0.44, 0.44]) m.box(t * s, 0, s / 2 + 0.01, s * 0.16, s * 0.88, 0.08, C.wood, { b: 0.03 }); }); });
const sack = (m, x, z, y = 0, s = 1) => m.ball(x, y + 0.32 * s, z, 0.36 * s, 0.4 * s, 0.32 * s, 0xd0b27c, { detail: 1, jit: 0.08, soft: 0.8, flat: 0.8, top: 0xe5cf9c });
export { barrel, crate, sack };

function gravestone(m, x, z, k) {
  const y = ground(x, z), r = (m.r() - 0.5) * 0.34, lean = (m.r() - 0.5) * 0.2, col = shade(0xb3b4ad, 0.9 + m.r() * 0.22);
  m.ball(x, y - 0.02, z + 0.75, 0.6, 0.2, 0.95, 0x86a24c, { detail: 1, jit: 0.1, soft: 0.8 });
  m.at(T(x, y - 0.1, z), RY(r), RX(lean), () => {
    if (k % 4 === 0) { m.box(0, 0, 0, 0.3, 1.45, 0.24, col, { b: 0.07 }); m.box(0, 0.82, 0, 0.92, 0.3, 0.24, col, { b: 0.07 }); m.box(0, 0, 0, 0.86, 0.26, 0.5, shade(col, 0.88), { b: 0.07 }); }
    else if (k % 4 === 1) { m.box(0, 0, 0, 0.92, 0.95, 0.3, col, { b: 0.08 }); m.at(T(0, 0.92, 0), RX(Math.PI / 2), T(0, -0.15, 0), () => m.drum(0, 0, 0, 0.46, 0.46, 0.3, 14, col, { base: true, b: 0.05 })); m.box(0, 0.55, 0.15, 0.5, 0.07, 0.04, shade(col, 0.7), { b: 0.01 }); m.box(0, 0.75, 0.15, 0.4, 0.07, 0.04, shade(col, 0.7), { b: 0.01 }); }
    else if (k % 4 === 2) { m.box(0, 0, 0, 0.98, 0.3, 0.6, shade(col, 0.9), { b: 0.08 }); m.box(0, 0.24, 0, 0.72, 1.05, 0.28, col, { b: 0.1, top: 0.82, topz: 1 }); }
    else { m.at(RZ(0.16), () => m.box(0, 0, 0, 0.85, 0.72, 0.3, col, { b: 0.09, jit: 0.1 })); m.at(T(0.7, 0.06, 0.25), RZ(1.35), () => m.box(0, 0, 0, 0.5, 0.42, 0.28, col, { b: 0.08, jit: 0.08 })); }
  });
}
export const GRAVES = [[16.5, 22.5], [18.5, 23.5], [19.5, 19.5], [21.8, 23.5], [21.8, 19.5], [23.5, 26], [16.5, 26], [16.5, 19.6], [18.5, 26], [21.2, 26], [23.5, 16], [25.5, 18], [23.5, 19], [25.8, 15.6], [27.8, 18.6]];

function lowWall(m, pts, h = 1) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), y = ground((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    m.at(T((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), RY(Math.atan2(-(b[1] - a[1]), b[0] - a[0])), () => { m.box(0, -0.5, 0, l, h + 0.4, 0.5, C.stoneB, { b: 0.04, cell: 1 }); for (let x = -l / 2 + 0.36; x < l / 2 - 0.1; x += 0.72) m.box(x, h - 0.16, 0, 0.7, 0.3, 0.68, C.stoneL, { b: 0.1, vary: 0.2, jit: 0.07 }); accents(m, l, h, 0.25, 0.3, C.stoneB, 0.05); m.at(RY(Math.PI), () => accents(m, l, h, 0.25, 0.3, C.stoneB, 0.05)); });
  }
  for (const [x, z] of [pts[0], pts.at(-1)]) { const y = ground(x, z); m.box(x, y - 0.4, z, 0.8, h + 1, 0.8, C.stoneB, { b: 0.09 }); m.box(x, y + h + 0.56, z, 1, 0.24, 1, C.stoneL, { b: 0.08 }); m.ball(x, y + h + 1, z, 0.27, 0.27, 0.27, C.stoneL, { detail: 1, jit: 0, soft: 1 }); }
}

export function church(m, glow) {
  const cx = 22, cz = 8, w = 8, d = 12, h = 3.7, tints = [0x86c8ff, 0xffc46b, 0xff9a8a, 0x9fe39a];
  m.at(T(cx, 0, cz), () => {
    m.box(0, -0.5, 0, w + 0.6, 1.1, d + 0.6, C.stoneD, { b: 0.1, cell: 1.3 }); m.box(0, 0.6, 0, w, h - 0.6, d, C.stoneL, { b: 0.05, cell: 0.95 });
    for (const [r, l, o] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) m.at(RY(r), () => accents(m, l, h, o / 2, 0.16, 0xc9c2af, 0.7));
    gable(m, w, d, h, 4.3, C.slate, { over: 0.5, end: C.stoneL, trim: C.stoneB, ridge: C.slateD, row: 0.66 });
    for (const s of [1, -1]) m.at(RY((s * Math.PI) / 2), T(0, 0, w / 2), () => {
      for (const x of [-5.8, -2, 2, 5.8]) { m.box(x, -0.3, 0.32, 0.8, 2.6, 0.9, C.stone, { b: 0.08, cell: 1 }); m.box(x, 2.2, 0.2, 0.8, 0.9, 0.6, C.stone, { b: 0.08, topz: 0.5, top: 1 }); }
      if (s > 0) for (const x of [-3.9, 0, 3.9]) m.at(T(x, 1.15, 0.03), () => window(m, glow, 1, 2, { tint: tints[(Math.round(x / 3.9) + 5) % 4] })); else for (const x of [-4.2, 3.9]) m.at(T(x, 1.15, 0.03), () => window(m, glow, 1, 2, { tint: tints[x > 0 ? 0 : 2] }));
    });
    for (const s of [1, -1]) m.at(RY(s > 0 ? 0 : Math.PI), T(0, 0, d / 2), () => {
      m.at(T(0, 4.7, 0.05), () => { for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; m.at(T(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0), RZ(a), () => m.box(0, -0.2, 0, 0.26, 0.42, 0.24, C.stone, { b: 0.05, vary: 0.1 })); } glow.m = m.m; for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, b = ((k + 1) / 8) * 6.283; glow.face([0, 0, 0.03], [Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.03], [Math.cos(b) * 0.92, Math.sin(b) * 0.92, 0.03], tints[k % 4]); } for (let k = 0; k < 4; k++) m.at(RZ((k / 4) * Math.PI), () => m.box(0, -0.9, 0.06, 0.07, 1.8, 0.07, C.stoneD, { b: 0.02 })); m.ball(0, 0, 0.1, 0.2, 0.2, 0.1, C.gold, { detail: 1, jit: 0, soft: 1 }); });
      for (const x of [-2.5, 2.5]) m.at(T(x, 1.15, 0.03), () => window(m, glow, 0.8, 1.7, { tint: tints[x > 0 ? 1 : 3] }));
      m.at(T(0, h + 4.3, 0.42), () => { m.drum(0, 0, 0, 0.12, 0.08, 0.7, 6, C.gold); m.ball(0, 0.85, 0, 0.22, 0.22, 0.22, C.gold, { detail: 1, jit: 0, soft: 1 }); });
    });
  });
  // Bell tower over the west porch
  m.at(T(16.9, 0, 7.6), () => {
    m.box(0, -0.5, 0, 3.9, 1.1, 3.9, C.stoneD, { b: 0.1, cell: 1.3 }); m.box(0, 0.6, 0, 3.4, 6.4, 3.4, C.stoneL, { b: 0.06, cell: 1 });
    m.box(0, 4.4, 0, 3.8, 0.26, 3.8, C.stone, { b: 0.07 }); m.box(0, 7, 0, 4, 0.32, 4, C.stone, { b: 0.08 });
    for (let q = 0; q < 4; q++) m.at(RY((q * Math.PI) / 2), () => {
      accents(m, 3.4, 4, 1.7, 0.2, 0xc9c2af, 0.7); for (const s of [-1, 1]) m.box(s * 1.62, 0.2, 1.62, 0.62, 6.8, 0.62, C.stone, { b: 0.09, cell: 1.2 });
      m.at(T(0, 4.85, 1.7), () => { arch(m, 1.3, 1.7, { col: C.stone, depth: 0.3, inner: { draw: p => m.face(...p, 0x4a4644) } }); m.lathe(0, 0.35, 0.02, [[0.46, 0], [0.42, 0.12], [0.3, 0.5], [0.2, 0.72], [0.02, 0.78]], 10, C.gold); });
      0;
    });
    m.at(RY(0), () => ringRoof(m, 3.35, 1, 4, 7.2, 12, 6, C.slate, 0.05));
    m.drum(0, 11.7, 0, 0.16, 0.08, 1, 6, C.gold); m.ball(0, 12.85, 0, 0.3, 0.3, 0.3, C.gold, { detail: 1, jit: 0, soft: 1 });
    m.at(RY(-Math.PI / 2), T(0, 0.1, 1.72), () => { door(m, 1.7, 2.7, { col: 0x9a5a34 }); m.box(0, -0.25, 0.65, 2.7, 0.36, 1.2, C.stoneL, { b: 0.07 }); for (const s of [-1, 1]) m.at(T(s * 1.36, 1.7, 0.14), () => lantern(m, glow)); });
  });
  lowWall(m, [[17.6, 14.4], [15.6, 14.9], [15.2, 18], [15.2, 24], [15.6, 27.6], [20, 28.2], [27.8, 28.4]].slice(1)); lowWall(m, [[19.8, 14.9], [24, 14.7], [30.2, 14.8], [30.4, 19], [30.6, 21.6]]);
  GRAVES.forEach(([x, z], i) => gravestone(m, x, z, i));
  // Mausoleum
  m.at(T(28, ground(28, 25), 25), () => {
    m.box(0, -0.4, 0, 5.4, 0.8, 5.2, C.stoneD, { b: 0.1, cell: 1.4 }); m.box(0, 0.4, 0, 4.4, 2.8, 4.2, 0xb0b0a8, { b: 0.06, cell: 1 }); m.box(0, 3.1, 0, 5, 0.3, 4.8, C.stoneD, { b: 0.08 }); m.at(RY(Math.PI / 2), () => gable(m, 4.4, 4.4, 3.3, 1.5, 0x8f9691, { over: 0.3, end: 0xb0b0a8, trim: C.stoneD, row: 0.7, thick: 0.18 }));
    m.at(RY(-Math.PI / 2), T(0, 0.4, 2.22), () => { door(m, 1.4, 2.3, { col: 0x5d6668 }); for (const s of [-1, 1]) { m.drum(s * 1.5, -0.4, 0.5, 0.36, 0.3, 2.9, 9, C.stoneL); m.drum(s * 1.5, 2.5, 0.5, 0.32, 0.46, 0.3, 9, C.stoneL); m.at(T(s * 1.9, -0.3, 1.5), () => { m.box(0, 0, 0, 0.6, 0.6, 0.6, C.stoneD, { b: 0.07 }); glow.m = m.m; m.lathe(0, 0.6, 0, [[0.16, 0], [0.34, 0.2], [0.36, 0.44], [0.26, 0.42]], 8, C.stoneL); glow.ball(0, 1.12, 0, 0.17, 0.26, 0.17, 0x8fe6c6, { detail: 1, jit: 0.1, soft: 1, top: 0xe0fff2 }); }); } });
    m.at(T(0, 0, 0), RY(Math.PI), T(0, 0, 2.12), () => ivy(m, 3.6, 3));
  });
}

const FACE = { e: Math.PI / 2, w: -Math.PI / 2, s: 0, n: Math.PI };
export function shops(m, glow, cloth, smoke) {
  // Axe shop: the forge end and the cottage behind it
  m.at(T(8.6, 0, 15.3), () => {
    frame(m, 7, 4.2, 2.9); m.at(RY(Math.PI / 2), () => gable(m, 4.2, 7, 2.9, 2.9, C.tile, { row: 0.6 }));
    m.at(RY(FACE.e), T(0, 0, 3.52), () => { m.at(T(0.5, 0.02, 0.02), () => door(m, 1.4, 2.2)); m.at(T(-1.1, 1.2, 0.03), () => window(m, glow, 0.8, 0.9, { arched: false, frame: C.wood })); m.at(T(0, 4.1, 0.1), () => axe(m, 1.5)); m.at(T(1.6, 1.8, 0.12), () => lantern(m, glow)); });
    m.at(RY(0), T(0, 0, 2.12), () => { for (const x of [-2.2, 0.2, 2.4]) m.at(T(x, 1.2, 0.03), () => window(m, glow, 0.8, 0.9, { arched: false, frame: C.wood })); });
    smoke.push(['axe', ...at(m, chimney(m, 2.2, 2.6, -0.8, 3.4))]);
  });
  m.at(T(9.4, 0, 11.2), () => { frame(m, 5, 4, 3.1, { wall: C.plaster2 }); gable(m, 5, 4, 3.1, 3, C.tileD, { row: 0.6 }); m.at(RY(FACE.e), T(0, 1.2, 2.53), () => window(m, glow, 0.9, 1, { arched: false, frame: C.wood })); m.at(RY(FACE.n), T(0, 1.2, 2.03), () => window(m, glow, 0.9, 1, { arched: false, frame: C.wood })); });
  m.at(T(14.6, 0, 17.6), () => { m.drum(0.4, -0.1, 0, 0.5, 0.46, 0.7, 9, 0xb38553, { roofc: 0xe0bd86 }); m.at(T(0.42, 0.6, 0), RZ(0.5), () => axe(m, 0.62, false)); });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) m.at(T(11.6 + i * 0.44 + r * 0.22, 0.2 + r * 0.38, 18.3), RX(Math.PI / 2), T(0, -0.8, 0), () => m.drum(0, 0, 0, 0.22, 0.22, 1.6, 8, 0x94663c, { base: true, roofc: 0xe0bd86, vary: 0.14 }));
  // South cottage
  m.at(T(9.6, ground(9.6, 21.6), 21.8), () => { frame(m, 6.6, 3.8, 2.7, { wall: C.plaster2 }); m.at(RY(Math.PI / 2), () => gable(m, 3.8, 6.6, 2.7, 2.8, C.thatch, { row: 0.7, thick: 0.24, over: 0.6 })); m.at(RY(FACE.e), T(0, 0.02, 3.32), () => { door(m, 1.3, 2.1, { col: C.blue }); }); m.at(T(0, 1.2, 1.93), () => { for (const x of [-1.9, 1.7]) m.at(T(x, 0, 0), () => window(m, glow, 0.8, 0.85, { arched: false, frame: C.wood })); }); smoke.push(['cottage', ...at(m, chimney(m, 1.6, 2.4, -0.6, 3))]); });
  // Pub: two floors, the upper one leaning out
  m.at(T(8, 0, -21.6), () => {
    frame(m, 7.2, 6, 2.9, { wall: C.plaster2 }); m.box(0, 2.9, 0, 8.2, 0.3, 7, C.woodD, { b: 0.05 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.box(-3.3 + i * 1.32, 2.66, s * 3.3, 0.26, 0.28, 0.5, C.wood, { b: 0.05 });
    frame(m, 8, 6.8, 2.7, { y: 3.1, foot: false }); gable(m, 8, 6.8, 5.8, 3.7, C.tile, { row: 0.68, over: 0.6 });
    m.at(RY(FACE.w), T(0, 0, 3.62), () => { m.at(T(0, 0.02, 0.02), () => door(m, 1.6, 2.35, { col: 0x3f7a4a })); for (const x of [-2, 2]) { m.at(T(x, 1.15, 0.03), () => window(m, glow, 1, 1.05, { arched: false, frame: C.wood })); } m.at(T(1.18, 1.9, 0.12), () => lantern(m, glow)); m.at(T(-1.18, 1.9, 0.12), () => lantern(m, glow)); });
    m.at(RY(FACE.s), T(0, 0, 3.02), () => { for (const x of [-2.2, 0, 2.2]) m.at(T(x, 1.15, 0.03), () => window(m, glow, 0.95, 1.05, { arched: false, frame: C.wood })); });
    for (const [r, o, xs] of [[FACE.w, 4.02, [-1.9, 1.9]], [FACE.s, 3.42, [-2.4, 0, 2.4]], [FACE.e, 4.02, [-1.9, 1.9]]]) m.at(RY(r), T(0, 4.05, o), () => { for (const x of xs) { m.at(T(x, 0, 0.02), () => window(m, glow, 0.86, 1, { arched: false, frame: C.wood })); m.box(x, -0.42, 0.26, 1.1, 0.26, 0.34, C.wood, { b: 0.05 }); for (let k = 0; k < 6; k++) m.ball(x - 0.45 + k * 0.18, -0.08, 0.28, 0.12, 0.12, 0.12, [C.red, 0xffd45e, 0xf6ecd2, C.leaf][k % 4], { detail: 0, jit: 0.1, soft: 0.7 }); } });
    // Hanging mug sign on the road side
    m.at(T(-4.25, 3.9, 3.4), RY(-Math.PI / 2), () => { m.box(0, 0, 0.8, 0.14, 0.14, 1.9, C.woodD, { b: 0.03 }); for (const z of [0.7, 1.4]) m.box(0, -0.32, z, 0.04, 0.34, 0.04, C.iron, { b: 0.01 }); m.box(0, -1.55, 1.05, 0.14, 1.26, 1.24, C.woodL, { b: 0.06 }); for (const s of [-1, 1]) { m.box(s * 0.09, -1.35, 1, 0.05, 0.62, 0.5, C.gold, { b: 0.03 }); m.box(s * 0.09, -0.8, 1, 0.07, 0.2, 0.6, C.cream, { b: 0.06 }); m.box(s * 0.09, -1.2, 1.38, 0.05, 0.36, 0.12, C.gold, { b: 0.03 }); } });
    smoke.push(['pub', ...at(m, chimney(m, 2.5, 6.4, -1.4, 4.2, { w: 1.1 }))]);
  });
  for (const [x, z, s] of [[3.4, -23.5, 1.05], [3.3, -24.6, 1], [3.9, -25.3, 0.95], [12.6, -17.8, 1]]) barrel(m, x, z, ground(x, z) - 0.02, s); m.at(T(3.5, 1, -24), RZ(Math.PI / 2), T(0, -0.5, 0), () => barrel(m, 0, 0, 0, 0.9)); crate(m, 4.9, -25.7, 0, 0.95, 0.3); crate(m, 13.1, -20.3, 0, 0.9, 0.2); barrel(m, 13.5, -19, ground(13.5, -19) - 0.02, 1.02); barrel(m, 12.65, -19.1, ground(12.65, -19.1) - 0.02, 0.96); m.at(T(13.05, ground(13, -19) + 0.98, -19.05), RY(0.5), () => barrel(m, 0, 0, 0, 0.8));
  m.at(T(9.4, 0, -16.2), RY(0.1), () => { m.box(0, 0.72, 0, 2.5, 0.16, 1, C.woodL, { b: 0.05 }); for (const s of [-1, 1]) { m.box(s * 0.9, 0, 0, 0.18, 0.76, 0.7, C.wood, { b: 0.04 }); m.box(0, 0.38, s * 0.95, 2.4, 0.13, 0.4, C.wood, { b: 0.04 }); for (const t of [-0.9, 0.9]) m.box(t, 0, s * 0.95, 0.16, 0.4, 0.3, C.woodD, { b: 0.03 }); } m.at(T(0.95, 0.88, -0.16), RY(-0.5), () => { m.face([-0.3, 0, 0.18], [0.34, 0, 0], [0.34, 0.24, 0], [-0.3, 0.24, 0.18], 0xf6c445); m.face([0.34, 0, 0], [-0.3, 0, -0.18], [-0.3, 0.24, -0.18], [0.34, 0.24, 0], 0xf6c445); m.face([-0.3, 0, -0.18], [-0.3, 0, 0.18], [-0.3, 0.24, 0.18], [-0.3, 0.24, -0.18], 0xf0b638); m.face([-0.3, 0.24, 0.18], [0.34, 0.24, 0], [-0.3, 0.24, -0.18], 0xffd968); }); for (const x of [-0.6, 0.35]) { m.drum(x, 0.88, 0.1, 0.13, 0.13, 0.28, 8, C.gold); m.ball(x, 1.18, 0.1, 0.14, 0.09, 0.14, C.cream, { detail: 1, jit: 0.1, soft: 1 }); } });
  // General store: eight-sided, striped awning toward the road
  m.at(T(-10.4, 0, -29), () => {
    ring(m, 4.9, 0.86, 8, (l, k) => {
      m.box(0, -0.5, -0.1, l + 0.24, 1.1, 0.7, C.stoneD, { b: 0.08, cell: 1.1 }); m.box(0, 0.55, -0.16, l, 2.9, 0.4, C.plaster, { b: 0.02, cell: 0.9 }); for (let x = -l / 2 + 0.4; x < l / 2 - 0.1; x += 0.74) m.box(x, 0.06, 0.2, 0.64, 0.42, 0.16, C.stoneB, { b: 0.06, vary: 0.26 });
      m.box(l / 2, 0, -0.02, 0.34, 3.5, 0.34, C.wood, { b: 0.06 }); m.box(0, 3.2, 0, l + 0.1, 0.3, 0.34, C.wood, { b: 0.05 }); m.box(0, 0.55, 0.02, l, 0.18, 0.2, C.wood, { b: 0.04 });
      m.at(T(0, 0, 0.08), () => { if (k === 7) door(m, 1.6, 2.35, { col: 0xb5533a }); else m.at(T(0, 1.2, 0), () => window(m, glow, l > 3.3 ? 1.5 : 1.1, 1.15, { arched: false, frame: C.wood })); });
    });
    ringRoof(m, 5.7, 0.86, 8, 3.05, 7.3, 6, 0x4f8f86, 0.12);
    m.box(0, 6.9, 0, 1.2, 0.8, 1.2, C.wood, { b: 0.08 }); ringRoof(m, 1.2, 1, 4, 7.6, 8.7, 2, 0x4f8f86, 0); m.ball(0, 8.9, 0, 0.24, 0.24, 0.24, C.gold, { detail: 1, jit: 0, soft: 1 });
    ring(m, 4.9, 0.86, 8, (l, k) => { if (k !== 7) return; // awning, goods and sign by the door
      for (let i = 0; i < 7; i++) m.at(T(-1.95 + i * 0.65, 2.98, 0.2), RX(0.42), () => m.box(0, 0, 0.8, 0.645, 0.09, 1.7, i % 2 ? C.cream : C.red, { b: 0.03 }));
      for (const x of [-2.1, 2.1]) m.box(x, 0, 1.6, 0.14, 2.4, 0.14, C.woodD, { b: 0.03 });
      crate(m, 1.75, 1, 0, 0.95, 0.1); crate(m, 2.75, 0.85, 0, 0.85, -0.2); for (let i = 0; i < 9; i++) m.ball(1.45 + (i % 3) * 0.3, 0.9 + (i > 5 ? 0.12 : 0), 0.72 + Math.floor(i / 3) * 0.28, 0.17, 0.16, 0.17, [0xd4453a, 0xe05b3e, 0xb7c94a][i % 3], { detail: 1, jit: 0.05, soft: 1 }); for (let i = 0; i < 5; i++) m.ball(2.5 + (i % 2) * 0.42, 0.86, 0.6 + Math.floor(i / 2) * 0.28, 0.2, 0.19, 0.2, 0x9ccb62, { detail: 1, jit: 0.14, soft: 0.6 });
      sack(m, -1.8, 0.95, 0, 1.1); sack(m, -2.5, 0.8, 0, 0.95); barrel(m, -1.95, 1.75, 0, 0.72);
    });
  });
}
/** Visit each side of an n-gon with +z facing out. */
function ring(m, r, sx, n, fn) {
  const q = Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * 6.28319; return [Math.cos(a) * r * sx, Math.sin(a) * r]; });
  for (let k = 0; k < n; k++) { const a = q[k], b = q[(k + 1) % n], e = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...e), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let nx = e[1] / l, nz = -e[0] / l; if (nx * c[0] + nz * c[1] < 0) { nx = -nx; nz = -nz; } m.at(T(c[0], 0, c[1]), RY(Math.atan2(nx, nz)), () => fn(l, k)); }
}
/** Hipped roof over an n-gon, rows of shingles from eave y0 to peak y1. */
function ringRoof(m, r, sx, n, y0, y1, rows, col, stop = 0.06) {
  const ap = Math.cos(Math.PI / n);
  for (let i = 0; i < rows; i++) {
    const a = (i / rows) * (1 - stop), b = ((i + 1) / rows) * (1 - stop), ra = r * (1 - a), rb = r * (1 - b), ya = mix(y0, y1, i / rows), yb = mix(y0, y1, (i + 1) / rows), run = (ra - rb) * ap * (sx < 1 ? 0.93 : 1), tilt = Math.atan2(yb - ya, run), len = Math.hypot(yb - ya, run);
    ring(m, ra, sx, n, l => { const k = Math.max(1, Math.round(l / 0.74)); m.at(T(0, ya, 0), RX(tilt - Math.PI / 2), () => { for (let j = 0; j < k; j++) m.box(-l / 2 + ((j + 0.5) * l) / k, -0.1, 0.05 + m.r() * 0.02, (l / k) * 0.985, len + 0.3, 0.17, col, { b: 0.05, vary: 0.18, jit: 0.02, top: Math.max(0.5, rb / ra), topz: 1 }); m.face([-l / 2, -0.1, -0.09], [l / 2, -0.1, -0.09], [(l / 2) * (rb / ra), len + 0.1, -0.09], [(-l / 2) * (rb / ra), len + 0.1, -0.09], shade(col, 0.62)); }); });
  }
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * 6.28319, P = t => [Math.cos(a) * r * sx * (1 - t * (1 - stop)), mix(y0, y1, t) + 0.1, Math.sin(a) * r * (1 - t * (1 - stop))]; m.tube([P(-0.03), P(0.33), P(0.66), P(1)], 0.17, 6, shade(col, 0.82), { taper: 0.6, soft: 0.8 }); }
}
const at = (m, p) => { const k = m.m; return [k[0] * p[0] + k[1] * p[1] + k[2] * p[2] + k[3], k[4] * p[0] + k[5] * p[1] + k[6] * p[2] + k[7], k[8] * p[0] + k[9] * p[1] + k[10] * p[2] + k[11]]; };
export { at };
/** The shop sign, also the one stuck in the stump. */
function axe(m, s, plaque = true) {
  m.at(S(s), () => { if (plaque) m.at(T(0, 0, 0), RX(Math.PI / 2), () => m.drum(0, -0.02, 0, 0.72, 0.72, 0.14, 18, C.woodD, { b: 0.04, roofc: C.woodL })); m.at(RZ(0.55), T(0, 0, plaque ? 0.2 : 0), () => { m.box(0, -0.6, 0, 0.12, 1.25, 0.12, C.wood, { b: 0.03 }); for (const q of plaque ? [-1, 1] : [1]) m.at(T(q * 0.06, 0.3, 0), RZ(q > 0 ? -Math.PI / 2 : Math.PI / 2), () => m.box(0, 0, 0, 0.3, 0.42, 0.09, 0xc7ced2, { b: 0.03, top: 1.9, topz: 0.35 })); m.box(0, 0.18, 0, 0.2, 0.26, 0.16, C.iron, { b: 0.03 }); }); });
}

/** Open-sided forge north of the castle. */
export function smithy(m, glow, smoke) {
  m.at(T(4.4, 0, -36.6), () => {
    m.box(0, -0.45, 0, 9.4, 0.6, 8.4, C.stoneD, { b: 0.1, cell: 1.5, roofc: 0xa39d8f }); for (let i = 0; i < 40; i++) m.box((m.r() - 0.5) * 8.4, 0.08, (m.r() - 0.5) * 7.4, 0.8 + m.r() * 0.4, 0.11, 0.6 + m.r() * 0.3, shade(C.stoneB, 0.86 + m.r() * 0.3), { b: 0.05, ry: Math.round(m.r() * 2) * 1.57 });
    for (const x of [-4.2, 0, 4.2]) for (const z of [-3.6, 3.6]) { m.box(x, 0, z, 0.62, 0.7, 0.62, C.stone, { b: 0.07 }); m.box(x, 0.6, z, 0.36, 3.1, 0.36, C.wood, { b: 0.05 }); if (x) m.at(T(x - Math.sign(x) * 0.5, 2.9, z), RZ(Math.sign(x) * 0.8), () => m.box(0, 0, 0, 0.16, 1.2, 0.2, C.wood, { b: 0.03 })); }
    for (const z of [-3.6, 3.6]) m.box(0, 3.55, z, 9.2, 0.34, 0.42, C.woodD, { b: 0.05 }); for (const x of [-4.2, 4.2]) m.box(x, 3.55, 0, 0.42, 0.34, 7.6, C.woodD, { b: 0.05 });
    m.box(4.1, 0, 0, 0.55, 3.5, 6.6, C.stone, { b: 0.07, cell: 1.1 }); m.at(T(4.4, 0, 0), RY(Math.PI / 2), () => accents(m, 6.4, 3.4, 0, 0.3));
    m.at(RY(Math.PI / 2), () => gable(m, 7.6, 8.8, 3.8, 3.1, C.slate, { row: 0.68, over: 0.6, end: C.woodL, ridge: C.slateD }));
    // Furnace and its chimney
    m.box(2.3, 0, -0.4, 2.9, 2.5, 3, C.stoneB, { b: 0.12, cell: 1 }); m.box(2.3, 2.4, -0.4, 2.3, 0.7, 2.4, C.stoneB, { b: 0.12, top: 0.7 }); m.at(T(2.3, 0, -0.4), RY(-Math.PI / 2), T(0, 0.35, 1.46), () => { arch(m, 1.4, 1.5, { col: C.stoneD, depth: 0.36, inner: { draw: p => { glow.m = m.m; glow.face(...p, 0xff8a2b); } } }); for (let i = 0; i < 9; i++) { glow.m = m.m; glow.ball((m.r() - 0.5) * 1.1, 0.12 + m.r() * 0.2, 0.12 + m.r() * 0.12, 0.17, 0.14, 0.12, [0xffc14d, 0xff7a26, 0xffe08a][i % 3], { detail: 0, jit: 0.2, soft: 0.5 }); } });
    smoke.push(['forge', ...at(m, chimney(m, 2.6, 3, -0.4, 6, { w: 1.5 }))]);
    // Anvil, trough, tools
    m.at(T(-1.3, 0.1, 0.9), RY(0.5), () => { m.drum(0, 0, 0, 0.5, 0.44, 0.62, 9, C.wood); m.box(0, 0.6, 0, 0.55, 0.2, 0.4, C.iron, { b: 0.05 }); m.box(0, 0.78, 0, 0.34, 0.24, 0.28, C.iron, { b: 0.04 }); m.box(0, 1, 0, 0.98, 0.26, 0.42, 0x6a7077, { b: 0.06 }); m.drum(0.45, 1.13, 0, 0.13, 0.02, 0.5, 7, 0x6a7077, { rz: -Math.PI / 2, cap: false }); });
    m.box(-0.6, 0.1, -2.4, 2, 0.62, 0.9, C.wood, { b: 0.07 }); m.box(-0.6, 0.66, -2.4, 1.7, 0.08, 0.62, 0x5fa9bd, { b: 0.03 }); barrel(m, -3.3, -2.6, 0.12); crate(m, -3.2, 2.4, 0.12, 0.9, 0.2); for (const x of [-2.6, -2.2, -1.8]) m.at(T(x, 0.2, 3.2), RX(-0.14), () => { m.box(0, 0, 0, 0.09, 2.2, 0.09, C.wood, { b: 0.02 }); m.box(0, 1.9, 0, 0.36, 0.3, 0.13, C.iron, { b: 0.04 }); });
  });
}
/** Goblin camp on the far bank. */
export function camp(m, glow, smoke) {
  const y = ground(24, -28.6);
  m.at(T(24, y, -28.8), RY(0.06), () => {
    m.box(0, -0.5, 0, 5.8, 0.8, 4.8, C.stoneD, { b: 0.12, jit: 0.16, cell: 1.4 }); m.box(0, 0.2, 0, 5.3, 2.5, 4.3, C.woodD, { b: 0.05, cell: 1 });
    for (const [r, l, o] of [[0, 5.3, 4.3], [Math.PI, 5.3, 4.3], [Math.PI / 2, 4.3, 5.3], [-Math.PI / 2, 4.3, 5.3]]) m.at(RY(r), () => { for (let x = -l / 2 + 0.2; x < l / 2; x += 0.46) m.box(x, 0.1, o / 2 + 0.03, 0.4, 2.5 + m.r() * 0.35, 0.18, [C.wood, 0x7a5a3c, 0x9b7148][Math.floor(m.r() * 3)], { b: 0.05, jit: 0.07, rz: (m.r() - 0.5) * 0.05 }); });
    gable(m, 5.3, 4.3, 2.6, 2.7, 0xb79a58, { over: 0.7, end: C.woodD, row: 0.62, thick: 0.26, trim: 0x4c3524 }); m.at(T(0, 0, 0), () => { for (let i = 0; i < 7; i++) m.at(T((m.r() - 0.5) * 3.6, 3.6 + m.r(), (m.r() - 0.5) * 3), RZ(m.r()), () => m.box(0, 0, 0, 0.9, 0.16, 0.7, 0x7a5a3c, { b: 0.04, ry: m.r() })); });
    m.at(T(0, 0.12, 2.24), () => { m.box(0, 0, -0.02, 1.7, 2.1, 0.14, 0x241c17, { b: 0.05 }); for (const s of [-1, 1]) m.box(s * 0.9, 0, 0.06, 0.26, 2.3, 0.26, 0x7a5a3c, { b: 0.05, rz: s * -0.03 }); m.box(0, 2.1, 0.06, 2.2, 0.26, 0.28, 0x7a5a3c, { b: 0.05, rz: 0.05 }); m.at(T(0, 2.55, 0.16), () => { m.ball(0, 0, 0, 0.3, 0.28, 0.26, 0xe9e1cb, { detail: 1, jit: 0.04, soft: 0.8 }); for (const s of [-1, 1]) m.ball(s * 0.11, 0.02, 0.21, 0.075, 0.09, 0.05, 0x2a2320, { detail: 1, jit: 0, soft: 1 }); }); });
  });
  for (const [x, z] of [[21.4, -25.4], [27, -25.6], [29.4, -22.2]]) { const g = ground(x, z); m.drum(x, g - 0.2, z, 0.1, 0.08, 1.9, 6, C.woodD); m.drum(x, g + 1.6, z, 0.14, 0.24, 0.3, 7, C.iron, { cap: false }); glow.m = m.m; glow.ball(x, g + 2.02, z, 0.18, 0.34, 0.18, 0xff9a35, { detail: 1, jit: 0.14, soft: 1, top: 0xffe49a }); }
  m.at(T(26.2, ground(26.2, -21.6), -21.6), () => { // fire and spit
    for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; m.ball(Math.cos(a) * 0.85, 0.06, Math.sin(a) * 0.85, 0.26, 0.2, 0.24, 0x9b988c, { detail: 1, jit: 0.16, soft: 0.3 }); } for (let k = 0; k < 4; k++) m.at(RY(k * 0.8), RX(1.35), () => m.drum(0, -0.6, 0, 0.1, 0.08, 1.2, 6, C.woodD)); glow.m = m.m; glow.ball(0, 0.42, 0, 0.36, 0.55, 0.36, 0xff8a2b, { detail: 1, jit: 0.16, soft: 1, top: 0xffdf8c });
    for (const s of [-1, 1]) m.box(s * 1.15, 0, 0, 0.13, 1.5, 0.13, C.wood, { b: 0.03 }); m.drum(-1.3, 1.42, 0, 0.05, 0.05, 2.6, 6, C.iron, { rz: -Math.PI / 2 }); m.at(T(0, 1.42, 0), RZ(Math.PI / 2), () => m.ball(0, 0, 0, 0.3, 0.55, 0.3, 0xb4643a, { detail: 1, jit: 0.06, soft: 0.9 }));
    for (const [x, z, r] of [[1.9, 1, 0.4], [-1.8, 1.2, -0.5]]) m.at(T(x, 0.24, z), RY(r), RZ(Math.PI / 2), () => m.drum(0, -0.7, 0, 0.26, 0.26, 1.4, 8, 0x8a6440, { base: true, roofc: 0xd3b17c }));
  });
  smoke.push(['camp', 26.2, ground(26.2, -21.6) + 1.2, -21.6]); crate(m, 20.8, -27, ground(20.8, -27), 0.9, 0.4); barrel(m, 27.6, -27.6, ground(27.6, -27.6)); sack(m, 21.2, -25.9, ground(21.2, -25.9));
}
/** The hump-backed bridge over the Lum. */
export function bridge(m) {
  const x0 = 13.8, x1 = 30.2, n = 30, z0 = -8.5, w = 1.9, X = i => mix(x0, x1, i / n);
  const arches = [[22.1, 3.1, 1.5]], under = x => { let y = -2.6; for (const [c, r, h] of arches) { const t = (x - c) / r; if (Math.abs(t) < 1) y = Math.max(y, WATER_Y - 0.5 + (h + 0.4) * Math.sqrt(1 - t * t)); } return y; };
  for (let i = 0; i < n; i++) {
    const a = X(i), b = X(i + 1), ya = bridgeY(a), yb = bridgeY(b), rz = Math.atan2(yb - ya, b - a), cx = (a + b) / 2, l = Math.hypot(b - a, yb - ya);
    for (let k = 0; k < 5; k++) { const zz = z0 - w + 0.38 + k * 0.76; m.at(T(cx, (ya + yb) / 2, zz), RZ(rz), () => m.box(0, -0.18, 0, l * 0.98, 0.2 + m.r() * 0.03, 0.74, 0xcdbf9c, { b: 0.05, vary: 0.2 })); }
    for (const s of [1, -1]) {
      const z = z0 + s * w, u0 = under(a), u1 = under(b), P = (x, y) => [x, y, z + s * 0.36], q = [P(a, u0), P(b, u1), P(b, yb), P(a, ya)]; m.face(...(s > 0 ? q : q.reverse()), C.stone);
      if (u0 > -2.5 || u1 > -2.5) m.face(...[[a, u0, z0 - w - 0.36], [a, u0, z0 + w + 0.36], [b, u1, z0 + w + 0.36], [b, u1, z0 - w - 0.36]], shade(C.stoneD, 0.8));
      m.at(T(cx, (ya + yb) / 2, z), RZ(rz), () => { m.box(0, -0.1, 0, l + 0.02, 0.86, 0.5, C.stone, { b: 0.03 }); m.box(0, 0.72, 0, l * 1.02, 0.22, 0.76, C.stoneL, { b: 0.07, vary: 0.12 }); if (m.r() < 0.6) m.box(0, 0.16 + m.r() * 0.2, s * 0.25, l * 0.9, 0.34, 0.12, shade(C.stone, 0.86 + m.r() * 0.26), { b: 0.05 }); });
    }
  }
  for (const s of [1, -1]) for (let k = 0; k < 15; k++) { const a = Math.PI * ((k + 0.5) / 15); m.at(T(22.1 + Math.cos(a) * 3.28, WATER_Y - 0.5 + Math.sin(a) * 2.06, z0 + s * (w + 0.34)), RZ(a - Math.PI / 2), () => m.box(0, -0.22, 0, 0.62, 0.52, 0.32, C.stoneL, { b: 0.07, vary: 0.14 })); }
  for (const x of [x0, 18.2, 26, x1]) for (const s of [1, -1]) { const y = bridgeY(x); m.box(x, y - 1.2, z0 + s * w, 0.94, 2.5, 0.94, C.stoneB, { b: 0.1 }); m.box(x, y + 1.26, z0 + s * w, 1.14, 0.26, 1.14, C.stoneL, { b: 0.08 }); m.ball(x, y + 1.72, z0 + s * w, 0.3, 0.3, 0.3, C.stoneL, { detail: 1, jit: 0, soft: 1 }); }
}
/** Plank crossing to the north, and the landing by the camp. */
export function timberworks(m) {
  for (let i = 0; i < 17; i++) { const x = 9.4 + i * 0.6, t = i / 16, y = 0.18 + Math.sin(t * Math.PI) * 0.42; m.box(x, y, -43.7, 0.54, 0.15, 2.3, C.woodL, { b: 0.04, vary: 0.24, jit: 0.04 }); }
  for (const s of [-1, 1]) { const line = Array.from({ length: 9 }, (_, i) => [9.2 + i * 1.25, 1.2 + Math.sin((i / 8) * Math.PI) * 0.42 - (i % 2 ? 0.12 : 0), -43.7 + s * 1.08]); m.tube(line, 0.05, 5, 0xc9a869); for (let i = 0; i < 5; i++) { const x = 9.2 + i * 2.5, y = 0.1 + Math.sin((i / 4) * Math.PI) * 0.42; m.box(x, y - 1.6, -43.7 + s * 1.08, 0.24, 2.9, 0.24, C.wood, { b: 0.05 }); } }
  for (let i = 0; i < 6; i++) m.box(18.9 + (i % 2) * 0.04, -0.08, -21.6 + i * 0.62, 2.6, 0.14, 0.56, C.woodL, { b: 0.04, vary: 0.22, jit: 0.03 }); for (const [x, z] of [[17.8, -21.6], [17.8, -18.6], [19.9, -21.6], [19.9, -18.6]]) { m.drum(x, -1.8, z, 0.18, 0.17, 2.6, 7, C.wood, { roofc: 0xd3b17c }); }
  m.at(T(16.7, WATER_Y - 0.12, -19.4), RY(1.45), () => { const L = 13; for (let i = 0; i < L - 1; i++) { const P = k => { const t = (k / (L - 1)) * 2 - 1, w = 0.52 * Math.pow(1 - t * t, 0.45), r = 0.18 + Math.abs(t) ** 3 * 0.34; return [t * 1.9, w, r]; }, a = P(i), b = P(i + 1); for (const s of [1, -1]) { m.face([a[0], a[2] + 0.3, s * a[1]], [b[0], b[2] + 0.3, s * b[1]], [b[0], b[2] - 0.22, s * b[1] * 0.5], [a[0], a[2] - 0.22, s * a[1] * 0.5], 0x9a6537); m.face([a[0], a[2] + 0.3, s * a[1] * 0.86], [b[0], b[2] + 0.3, s * b[1] * 0.86], [b[0], b[2] - 0.05, s * b[1] * 0.4], [a[0], a[2] - 0.05, s * a[1] * 0.4], 0x7a4e2b); m.face([a[0], a[2] + 0.31, s * a[1]], [b[0], b[2] + 0.31, s * b[1]], [b[0], b[2] + 0.31, s * b[1] * 0.86], [a[0], a[2] + 0.31, s * a[1] * 0.86], 0xc48e52); } m.face([a[0], a[2] - 0.05, a[1] * 0.4], [b[0], b[2] - 0.05, b[1] * 0.4], [b[0], b[2] - 0.05, -b[1] * 0.4], [a[0], a[2] - 0.05, -a[1] * 0.4], 0x7a4e2b); } m.box(0.2, 0.42, 0, 0.3, 0.08, 0.9, C.woodL, { b: 0.03 }); });
}
/** Farmhouse, mill, coop and fields. */
export function farms(m, glow, cloth, smoke) {
  m.at(T(-27, 0, -48.6), RY(0.1), T(0, ground(-27, -48.6), 0), () => {
    frame(m, 7.4, 5.4, 3); gable(m, 7.4, 5.4, 3, 3.9, C.tile, { row: 0.7, over: 0.7 });
    m.at(RY(FACE.s), T(0, 0, 2.72), () => { m.at(T(0, 0.02, 0.02), () => door(m, 1.5, 2.3, { col: C.blue })); for (const x of [-2.4, 2.4]) m.at(T(x, 1.2, 0.03), () => window(m, glow, 1, 1.05, { arched: false, frame: C.wood })); m.at(T(0, 4.1, 0.03), () => window(m, glow, 0.9, 0.95, { arched: false, frame: C.wood })); });
    for (const q of [FACE.e, FACE.w]) m.at(RY(q), T(0, 1.2, 3.72), () => { for (const x of [-1.4, 1.4]) m.at(T(x, 0, 0), () => window(m, glow, 0.9, 1, { arched: false, frame: C.wood })); }); smoke.push(['farm', ...at(m, chimney(m, 2, 4.4, 0.4, 3.4))]);
  });
  m.at(T(8.4, ground(8.4, -60.6), -60.6), RY(-0.12), () => { frame(m, 6, 4.4, 2.8, { wall: 0xc77a52 }); m.at(RY(Math.PI / 2), () => gable(m, 4.4, 6, 2.8, 2.9, C.thatch, { row: 0.72, thick: 0.24 })); m.at(T(0, 0.02, 2.24), () => door(m, 1.5, 2.2)); m.at(T(-2, 1.2, 2.23), () => window(m, glow, 0.9, 1, { arched: false, frame: C.wood })); m.at(T(2, 1.2, 2.23), () => window(m, glow, 0.9, 1, { arched: false, frame: C.wood })); });
  m.at(T(15.4, ground(15.4, -62.6), -62.6), RY(-0.3), () => { for (const [x, z] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) m.box(x, 0, z, 0.18, 0.9, 0.18, C.wood, { b: 0.03 }); m.box(0, 0.8, 0, 2.5, 1.2, 1.8, 0xb5533a, { b: 0.06, cell: 0.8 }); m.at(RY(Math.PI / 2), () => gable(m, 1.8, 2.5, 2, 1, C.thatch, { over: 0.3, row: 0.5, thick: 0.18, end: 0xb5533a })); m.at(T(0.5, 0.95, 0.92), () => m.box(0, 0, 0, 0.62, 0.8, 0.06, 0x2c211b, { b: 0.05 })); m.at(T(0.5, 0.86, 1), RX(0.95), () => m.box(0, -0.05, 0, 0.6, 0.12, 1.5, C.woodL, { b: 0.03 }).box(0, 0, 0, 0.6, 0.06, 0.06, C.wood)); });
  // Windmill on its rise. The sails are a separate, turning kit.
  const my = ground(-29.5, -61.5);
  m.at(T(-29.5, my, -61.5), () => {
    m.drum(0, -0.7, 0, 3.5, 3.4, 1.3, 14, C.stoneD, { b: 0.12 }); m.drum(0, 0.5, 0, 3.15, 2.1, 7.6, 14, C.plaster, { seg: 8, cap: false }); for (let k = 0; k < 34; k++) { const a = m.r() * 6.283, y = 0.7 + m.r() * 6.4, r = mix(3.15, 2.1, (y - 0.5) / 7.6); m.at(T(Math.cos(a) * r, y, Math.sin(a) * r), RY(Math.PI / 2 - a), () => m.box(0, 0, 0, 0.72, 0.4, 0.13, shade(C.plaster2, 0.88 + m.r() * 0.16), { b: 0.05 })); }
    m.drum(0, 7.9, 0, 2.5, 2.6, 0.36, 14, C.wood, { b: 0.08 }); ringRoof(m, 2.75, 1, 10, 8.15, 11.4, 5, C.tileD, 0.1); m.ball(0, 11.5, 0, 0.28, 0.28, 0.28, C.gold, { detail: 1, jit: 0, soft: 1 });
    m.at(RY(0.72), () => { m.at(T(0, 0.1, 3.02), RX(-0.13), () => door(m, 1.6, 2.4)); m.at(T(0, 4.3, 2.62), RX(-0.13), () => window(m, glow, 0.7, 1.1)); m.at(T(0, 8.7, 0), () => m.drum(0, 0, 1.6, 0.3, 0.3, 1.7, 8, C.woodD, { rx: Math.PI / 2 })); }); m.at(RY(2.6), T(0, 3, 2.78), RX(-0.13), () => window(m, glow, 0.7, 1.1)); m.at(RY(-1.2), T(0, 4.6, 2.55), RX(-0.13), () => window(m, glow, 0.7, 1.1));
  });
  sack(m, -26.4, -58.4, ground(-26.4, -58.4), 1.1); sack(m, -25.7, -58, ground(-25.7, -58)); sack(m, -26.2, -57.7, ground(-26.2, -57.7), 0.9);
  for (const [cx, cz, rx, rz] of FIELDS.slice(1)) for (let z = -rz + 0.5; z < rz; z += 1.1) for (let x = -rx + 0.5; x < rx - 0.2; x += 0.9) { const px = cx + x, pz = cz + z, y = ground(px, pz); m.ball(px, y + 0.02, pz, 0.5, 0.18, 0.42, 0x7d5733, { detail: 0, jit: 0.1, soft: 0.8 }); m.ball(px, y + 0.24, pz, 0.24, 0.22, 0.24, cx > 0 ? 0x7fae45 : 0x9ccb62, { detail: 0, jit: 0.2, soft: 0.6, top: 0xb9da74 }); }
  // Hay cart
  m.at(T(-9.6, ground(-9.6, -55.8), -55.8), RY(0.5), () => { m.box(0, 0.62, 0, 2.6, 0.18, 1.5, C.wood, { b: 0.05 }); for (const s of [-1, 1]) { m.box(0, 0.8, s * 0.74, 2.6, 0.46, 0.11, C.woodL, { b: 0.04 }); m.at(T(-0.5, 0.58, s * 0.94), RX(Math.PI / 2), () => { m.lathe(0, -0.07, 0, [[0.46, 0], [0.6, 0], [0.6, 0.14], [0.46, 0.14], [0.46, 0]], 12, C.woodD, { soft: 0 }); for (let k = 0; k < 3; k++) m.at(RY(k * 1.047), () => m.box(0, 0, 0, 1, 0.1, 0.1, C.wood, { b: 0.02 })); }); m.box(1.9, 0.62, s * 0.5, 1.5, 0.11, 0.11, C.wood, { b: 0.03 }); } for (let i = 0; i < 9; i++) m.ball(-0.8 + (i % 4) * 0.5, 1.05 + Math.floor(i / 4) * 0.3, (m.r() - 0.5) * 0.9, 0.5, 0.36, 0.46, 0xe3bd58, { detail: 1, jit: 0.16, soft: 0.5, top: 0xf2d57c }); });
}
/** Signposts, lamps, toll gate. */
export function street(m, glow, cloth) {
  m.at(T(11.2, ground(11.2, -10.2), -10.2), RY(0.3), () => { m.box(0, -0.2, 0, 0.24, 3, 0.24, C.wood, { b: 0.05 }); m.ball(0, 2.86, 0, 0.18, 0.16, 0.18, C.gold, { detail: 1, jit: 0, soft: 1 }); for (const [y, r, s] of [[2.2, 0.2, 1], [1.75, 2.9, 1], [1.3, 1.5, 0.9]]) m.at(T(0, y, 0), RY(r), () => { m.box(0.72 * s, 0, 0, 1.25 * s, 0.34, 0.1, C.woodL, { b: 0.04, vary: 0.1 }); m.at(T(1.34 * s, 0.17, 0), RZ(Math.PI / 4), () => m.box(0, -0.12, 0, 0.24, 0.24, 0.1, C.woodL, { b: 0.03 })); }); });
  for (const [x, z, r] of [[10.6, -3.2, 0], [15.6, 1.2, Math.PI], [15.4, 13, Math.PI], [9, -16.6, 0.8], [-0.9, -30.4, Math.PI], [-6.6, -38.6, 0], [41.2, -12.2, 0], [34.4, -14.4, 0], [-7.6, -50.6, 0.6]]) m.at(T(x, ground(x, z), z), RY(r), () => { m.box(0, -0.3, 0, 0.5, 0.62, 0.5, C.stoneB, { b: 0.08 }); m.box(0, 0.2, 0, 0.17, 2.7, 0.17, C.woodD, { b: 0.04 }); m.box(0.32, 2.72, 0, 0.86, 0.13, 0.13, C.woodD, { b: 0.03 }); m.at(T(0.62, 2.12, 0), S(1.3), T(0, 0, -0.34), () => { m.drum(0, 0.28, 0.34, 0.19, 0.04, 0.17, 6, C.iron); m.box(0, 0.42, 0.34, 0.03, 0.14, 0.03, C.iron, { b: 0.01 }); m.drum(0, -0.12, 0.34, 0.13, 0.16, 0.06, 6, C.iron); glow.m = m.m; glow.drum(0, -0.06, 0.34, 0.12, 0.15, 0.34, 6, 0xffb648, { b: 0 }); }); });
  // Toll gate on the road east
  m.at(T(43.2, ground(43.2, -9.8), -9.8), () => { for (const s of [-1, 1]) { m.box(0, -0.4, s * 2.7, 1.5, 3.7, 1.5, 0xe0c48b, { b: 0.1, cell: 1 }); m.box(0, 3.2, s * 2.7, 1.8, 0.3, 1.8, 0xf0dba9, { b: 0.08 }); m.ball(0, 3.85, s * 2.7, 0.52, 0.5, 0.52, 0x4aa3a0, { detail: 2, jit: 0, soft: 1 }); m.at(T(-0.78, 2.6, s * 2.7), RY(-Math.PI / 2), () => banner(cloth, m, 0.8, 1.5, { col: 0xb5423a })); } for (let i = 0; i < 8; i++) m.box(0, 1, -1.75 + i * 0.5, 0.2, 0.26, 0.49, i % 2 ? C.cream : C.red, { b: 0.03 }); });
}
