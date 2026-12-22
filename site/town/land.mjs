// The lie of the land: river, roads, hills and the edge of the island.
// Positions follow the real town, one unit per map tile, measured from the castle
// courtyard. The farms to the north are drawn in closer so everything fits on one island.
import { Mesh, T, clamp, mix, mixc, noise, smooth, spline, shade, hex } from './kit.mjs';

export const EDGE = { x0: -39, x1: 46, z0: -70, z1: 36, r: 15 };
export const WATER_Y = -0.62;

// [x, z, width] down the River Lum, north to south.
const RIVER = [[-8.5, -80, 6.5], [-6.5, -69, 5.6], [-5.5, -63.8, 5], [-3.5, -60, 5.6], [-2.6, -57, 5.8], [0.6, -54, 5.6], [7, -50.4, 5.2], [12, -47, 5], [14, -43.6, 4.8], [15, -37, 4.4], [15.8, -30, 4.8],
  [16, -23, 4.4], [17.6, -17, 5], [20.4, -12, 5.6], [22.4, -8.4, 5.8], [24.6, -4.4, 6], [29.4, -0.6, 6], [35, 3.2, 6], [37.6, 8.4, 5.6], [37.6, 15, 5.2], [38, 22, 5.6], [36, 30, 7.4], [34, 36, 8.6], [32, 46, 9]];
export const river = spline(RIVER, 0.5);
{ let s = 0; river.forEach((p, i) => { if (i) s += Math.hypot(p[0] - river[i - 1][0], p[1] - river[i - 1][1]); p[3] = s; }); }
/** Signed distance to the river bank: negative in the water. */
export function bank(x, z) {
  let best = 1e9, out = null;
  for (let i = 0; i < river.length - 1; i++) {
    const a = river[i], b = river[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), px = x - a[0] - dx * t, pz = z - a[1] - dz * t, d = Math.hypot(px, pz);
    const v = d - mix(a[2], b[2], t) / 2; if (v < best) { best = v; out = { d: v, s: mix(a[3], b[3], t), side: Math.sign(dx * pz - dz * px) }; }
  }
  return out;
}

export const PATHS = {
  south: { w: 3.3, pts: [[13, -8.6], [12.8, -3], [13, 4], [13.2, 11], [13.4, 17], [14.4, 19.4]] },
  gate: { w: 3, pts: [[-4.4, -0.7], [0, -0.7], [6, -0.7], [13, -0.7]] },
  yard: { w: 2.5, pts: [[0, -12.4], [0.1, -6], [0.1, 0], [0, 6], [0, 11.6]] },
  bridge: { w: 3, pts: [[12.4, -8.5], [15.6, -8.5]] },
  north: { w: 3.2, pts: [[13, -8.6], [11.2, -12.4], [6.4, -16.4], [2, -20.6], [-2, -25.6], [-3.9, -32], [-4.1, -40], [-4.6, -47], [-8, -53.2], [-15, -54.2], [-23, -54.6], [-28.6, -57.4]] },
  pub: { w: 2, pts: [[3.8, -18.8], [5.4, -17.2]] },
  tap: { w: 2, pts: [[11, -12.6], [12.4, -14.6], [13.6, -17]] },
  store: { w: 2.2, pts: [[-3.2, -28.4], [-6.6, -28.4]] },
  forge: { w: 2.2, pts: [[-3.9, -36.4], [0.4, -36]] },
  porch: { w: 2.4, pts: [[13.2, 7.6], [16.4, 7.6]] },
  graves: { w: 2, pts: [[13.6, 15.2], [17.4, 14.9], [20.4, 17], [20.6, 21.6], [23.2, 24.6], [25, 25]] },
  back: { w: 2, pts: [[-3.2, -25], [-7, -22.4], [-13, -22.6], [-19.4, -21.4], [-23.6, -15.4], [-24.4, -7], [-24.8, 0], [-25.4, 5], [-25.8, 9.4], [-25, 13]] },
  east: { w: 3, pts: [[29.4, -8.5], [34, -9.4], [40, -9.8], [46.6, -9.8]] },
  farm: { w: 2.8, pts: [[34, -9.4], [36.6, -14], [37.2, -21], [34, -31], [29.6, -39], [27.6, -47], [26.4, -56], [25, -63], [24, -72]] },
  goblin: { w: 2, pts: [[35.6, -12.4], [30, -16], [26.4, -20.6], [24.4, -24.6]] },
  coop: { w: 1.8, pts: [[26.6, -55], [20, -57.6], [15.6, -58.6]] },
};
for (const p of Object.values(PATHS)) p.line = spline(p.pts, 0.55);
export function pathDist(x, z) { let m = 1e9; for (const p of Object.values(PATHS)) for (const q of p.line) { const d = Math.hypot(x - q[0], z - q[1]) - p.w / 2; if (d < m) m = d; } return m; }

export const POOLS = [[-26, 28.4, 4.8, 3.2], [-13.6, 27.4, 5.4, 3.8], [-1, 27.6, 4.6, 3.4], [6.4, 31.6, 3.6, 2.6], [-20, 33.4, 3.6, 1.9], [-33.4, 22, 3, 2.4]];
const FLAT = [[-8, -1, 17, 20], [22, 8, 8, 8], [9, 14, 6, 10], [8, -21.5, 6, 5.5], [-10.5, -29, 5.5, 6.5], [4, -36.5, 7, 7], [24, -28.5, 5, 5], [-27, -48.6, 6, 5]];
const hill = (x, z, hx, hz, r) => smooth(r, 0, Math.hypot(x - hx, z - hz));
export const swampy = (x, z) => smooth(17.5, 22.5, z + noise(x * 0.18, z * 0.18) * 2.2) * smooth(16.5, 11.5, x);
/** Dry-land height, before water is cut in. */
export function land(x, z) {
  let flat = 0; for (const [cx, cz, rx, rz] of FLAT) flat = Math.max(flat, smooth(1.5, 0.95, Math.hypot((x - cx) / rx, (z - cz) / rz)));
  let h = (noise(x * 0.11 + 3, z * 0.11) * 0.34 + noise(x * 0.3, z * 0.3 + 9) * 0.1) * (1 - flat);
  h += smooth(-23.5, -36, x) * (0.75 + noise(x * 0.14, z * 0.14) * 0.6) * smooth(26, 14, z);
  h += 2.3 * hill(x, z, -29.5, -61.5, 13) + 0.9 * hill(x, z, 36, -52, 18) + 0.55 * hill(x, z, 33, -22, 12);
  h -= 0.28 * swampy(x, z);
  const pd = pathDist(x, z); if (pd < 1.4) h *= mix(0.72, 1, smooth(0, 1.4, pd));
  return h;
}
export function ground(x, z) {
  let h = land(x, z); const b = bank(x, z);
  if (b.d < 2.2) h = mix(h, -1.75, smooth(1.5, -1.5, b.d));
  for (const [px, pz, rx, rz] of POOLS) { const q = Math.hypot((x - px) / rx, (z - pz) / rz) + noise(x * 0.6, z * 0.6) * 0.1; h = mix(h, -1, smooth(1.28, 0.62, q)); }
  return h;
}
export const bridgeY = x => { const t = clamp((x - 14.2) / 15.6); return 0.12 + Math.sin(t * Math.PI) ** 1.15 * 1.25; };

const G = { a: 0x7eaa4a, b: 0x6a9a44, c: 0x93b757, yard: 0x8ab257, swamp: 0x5a7446, mud: 0x6d6a45, dirt: 0xa98c58, sand: 0xe2c98d, soil: 0x8b6238, soil2: 0x6f4b2c, rock: 0x8d8878, rock2: 0x6f6a5f };

function sdEdge(x, z) {
  const cx = (EDGE.x0 + EDGE.x1) / 2, cz = (EDGE.z0 + EDGE.z1) / 2, hx = (EDGE.x1 - EDGE.x0) / 2 - EDGE.r, hz = (EDGE.z1 - EDGE.z0) / 2 - EDGE.r;
  const qx = Math.abs(x - cx) - hx, qz = Math.abs(z - cz) - hz;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - EDGE.r + noise(x * 0.09 + 40, z * 0.09) * 2.2 + noise(x * 0.3, z * 0.3 + 70) * 0.6;
}
export const inside = (x, z, pad = 0) => sdEdge(x, z) < -pad;

export function buildLand() {
  const top = new Mesh(11), cliff = new Mesh(12), step = 0.78;
  const id = new Map(), key = (i, j) => i + ',' + j, edges = new Map();
  const nx0 = Math.floor(EDGE.x0 / step) - 4, nx1 = Math.ceil(EDGE.x1 / step) + 4, nz0 = Math.floor(EDGE.z0 / step) - 4, nz1 = Math.ceil(EDGE.z1 / step) + 4;
  const place = (i, j) => {
    let x = i * step + noise(i * 1.7, j * 1.3) * 0.12, z = j * step + noise(i * 1.1 + 50, j * 1.9) * 0.12, s = sdEdge(x, z);
    if (s > 0) for (let k = 0; k < 6; k++) { const e = 0.05, gx = (sdEdge(x + e, z) - sdEdge(x - e, z)) / (2 * e), gz = (sdEdge(x, z + e) - sdEdge(x, z - e)) / (2 * e), l = gx * gx + gz * gz || 1; s = sdEdge(x, z); x -= (s * gx) / l; z -= (s * gz) / l; }
    return [x, z];
  };
  const vert = (i, j) => {
    const k = key(i, j); if (id.has(k)) return id.get(k);
    const [x, z] = place(i, j), y = ground(x, z), e = 0.35, n = [ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)], l = Math.hypot(...n);
    const v = top.vert([x, y, z], n.map(a => a / l), groundColour(x, z, y)); id.set(k, v); return v;
  };
  for (let i = nx0; i < nx1; i++) for (let j = nz0; j < nz1; j++) {
    const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], inn = q.filter(([a, b]) => sdEdge(a * step, b * step) < 0).length;
    if (!inn) continue;
    const v = q.map(([a, b]) => vert(a, b)), tris = (i + j) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
    for (const t of tris) {
      const a = t.map(k => v[k]), P = a.map(k => [top.p[k * 3], top.p[k * 3 + 2]]), area = Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]));
      if (area < 0.012) continue;
      top.i.push(...a); for (let k = 0; k < 3; k++) { const f = a[k], g = a[(k + 1) % 3]; if (!edges.delete(g + '_' + f)) edges.set(f + '_' + g, [f, g]); }
    }
  }
  // Walk the outer edge, then hang soil and rock from it.
  let best = []; const seen = new Set(), next = new Map(edges.values());
  for (const s of next.keys()) { if (seen.has(s)) continue; const loop = []; let k = s; while (k !== undefined && !seen.has(k)) { seen.add(k); loop.push(k); k = next.get(k); } if (loop.length > best.length) best = loop; }
  const rim = best.map(k => [top.p[k * 3], top.p[k * 3 + 1], top.p[k * 3 + 2]]), N = rim.length, mid = [(EDGE.x0 + EDGE.x1) / 2, (EDGE.z0 + EDGE.z1) / 2];
  const out = rim.map((p, i) => { const a = rim[(i - 2 + N) % N], b = rim[(i + 2) % N], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; let n = [dz / l, -dx / l]; if (n[0] * (p[0] - mid[0]) + n[1] * (p[2] - mid[1]) < 0) n = [-n[0], -n[1]]; return n; });
  const ring = (dy, o, nz, col, pull = 0, abs = null) => rim.map((p, i) => {
    const k = nz * noise(p[0] * 0.23 + dy, p[2] * 0.23) + nz * 0.6 * noise(p[0] * 0.7, p[2] * 0.7 + dy), x = mix(p[0] + out[i][0] * (o + k), mid[0], pull), z = mix(p[2] + out[i][1] * (o + k), mid[1], pull);
    return [x, (abs === null ? p[1] + dy : abs + noise(p[0] * 0.3, p[2] * 0.3 + dy) * nz * 1.4), z, col];
  });
  const rings = [ring(0, 0, 0, null), ring(-0.14, 0.34, 0.05, 0x7da645), ring(-0.62, 0.28, 0.12, 0x5f8637), ring(-0.7, 0.02, 0.08, G.soil2), ring(0, 0.05, 0.25, G.soil, 0, -2.7), ring(0, 0.42, 0.3, G.soil2, 0, -3.5), ring(0, 0.34, 0.5, G.rock, 0, -4.3), ring(0, -0.5, 1.2, G.rock, 0.02, -7.4), ring(0, -2.4, 1.6, G.rock2, 0.14, -11.6), ring(0, -2, 2.2, G.rock, 0.4, -17), ring(0, -1, 2, G.rock2, 0.72, -22.4), ring(0, 0, 0.5, G.rock2, 0.98, -27)];
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) {
    const st = r >= 6 ? 2 : 1; if (i % st) continue; const j = Math.min(i + st, N) % N, a = rings[r][i], b = rings[r][j], c = rings[r + 1][j], d = rings[r + 1][i];
    const col = shade(r === 0 ? 0x86ad4a : rings[r + 1][i][3] ?? rings[r][i][3], 0.93 + 0.14 * (noise(a[0] * 0.8 + r * 7, a[2] * 0.8) * 0.5 + 0.5));
    const P = p => [p[0], p[1], p[2]]; let n0 = [out[i][0], r < 3 ? 0.5 : r > 5 ? -0.35 : 0, out[i][1]];
    cliff.face(P(d), P(c), P(b), P(a), col); // winding is settled against the outward normal on export
    const f = cliff.count - 4, gn = [cliff.n[f * 3], cliff.n[f * 3 + 1], cliff.n[f * 3 + 2]]; if (gn[0] * n0[0] + gn[1] * n0[1] + gn[2] * n0[2] < 0) for (let k = 0; k < 4; k++) for (let q = 0; q < 3; q++) cliff.n[(f + k) * 3 + q] *= -1;
  }
  for (let i = 0; i < N; i += 2) if (cliff.r() < 0.36) { // stones caught in the soil
    const p = rim[i], y = -1.1 - cliff.r() * 3.4, s = 0.28 + cliff.r() * 0.55; if (y > p[1] - 0.7) continue;
    cliff.ball(p[0] + out[i][0] * 0.1, y, p[2] + out[i][1] * 0.1, s * 1.2, s * 0.8, s, shade(0xa9a18d, 0.85 + cliff.r() * 0.3), { detail: 1, jit: 0.16, soft: 0.25 });
  }
  return { top, cliff, rim, out };
}

function groundColour(x, z, y) {
  const n = noise(x * 0.16, z * 0.16) * 0.5 + 0.5, m = noise(x * 0.55 + 20, z * 0.55) * 0.5 + 0.5, f = noise(x * 2.3, z * 2.3) * 0.5 + 0.5;
  let c = mixc(mixc(G.b, G.a, n), G.c, m * 0.6);
  if (x > -21 && x < 5 && z > -19 && z < 17) c = mixc(c, G.yard, 0.6);
  c = mixc(c, mixc(G.swamp, 0x4d6a4c, m), swampy(x, z) * 0.94);
  c = mixc(c, G.sand, smooth(39, 45.5, x + noise(x * 0.3, z * 0.3) * 2.4) * smooth(-24, -13, z) * smooth(20, 8, z) * 0.9);
  const pd = pathDist(x, z); c = mixc(c, G.dirt, smooth(0.7, -0.2, pd) * 0.8);
  for (const [cx, cz, rx, rz] of FIELDS) c = mixc(c, mixc(0x8a6238, 0x9b7143, f), smooth(0.4, -0.2, Math.max(Math.abs(x - cx) - rx, Math.abs(z - cz) - rz)));
  c = mixc(c, mixc(0x7a6a44, 0x9a8a5e, f), smooth(0.05, -0.55, y)); // banks and pool beds
  c = mixc(c, 0x4e5a48, smooth(-0.7, -1.3, y) * 0.7);
  return shade(c, 0.95 + f * 0.1);
}
export const FIELDS = [[-16, -60.4, 6, 4], [36.4, -64, 6, 3.4], [-33.6, -45, 2.6, 4]];

/** Roads: ragged-edged ribbons laid a finger above the grass. */
export function buildPaths() {
  const m = new Mesh(21); let lift = 0.045;
  for (const p of Object.values(PATHS)) {
    lift += 0.004; const L = p.line, rows = [];
    L.forEach((q, i) => {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      const end = Math.min(1, 0.72 + Math.min(i, L.length - 1 - i) * 0.14);
      rows.push([-1, -0.86, -0.45, 0, 0.45, 0.86, 1].map(t => {
        const w = (p.w / 2) * end + (Math.abs(t) > 0.8 ? noise(q[0] * 1.1 + t * 9, q[1] * 1.1) * 0.3 : 0), x = q[0] + nx * t * w, z = q[1] + nz * t * w, y = ground(x, z) + (Math.abs(t) === 1 ? -0.03 : lift);
        const n = noise(x * 1.4, z * 1.4) * 0.5 + 0.5, col = mixc(mixc(0xd9c08c, 0xcbaf78, n), 0xb0935c, Math.abs(t) > 0.8 ? 0.75 : Math.abs(t) * 0.25);
        return m.vert([x, y, z], [0, 1, 0], col);
      }));
    });
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 6; k++) m.i.push(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
  }
  return m;
}

/** Water ribbon. Colour carries (across, along, bank distance) for the shader. */
export function buildWater(rimBottom = -21) {
  const verts = [], idx = [], aux = [];
  const push = (x, y, z, a, s, d) => { verts.push(x, y, z); aux.push(a, s, d); return verts.length / 3 - 1; };
  let prev = null;
  for (let i = 0; i < river.length; i += 1) {
    const q = river[i]; if (!inside(q[0], q[1], -0.4)) { prev = null; continue; }
    const a = river[Math.max(0, i - 1)], b = river[Math.min(river.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, hw = q[2] / 2;
    const row = [-1, -0.8, -0.5, -0.2, 0.2, 0.5, 0.8, 1].map(t => { const w = hw + 0.55; return push(q[0] + nx * t * w, WATER_Y, q[1] + nz * t * w, t, q[3], hw - Math.abs(t) * w); });
    if (prev) for (let k = 0; k < 7; k++) idx.push(prev[k], prev[k + 1], row[k + 1], prev[k], row[k + 1], row[k]);
    prev = row;
  }
  // Two falls, where the river leaves the island.
  const falls = [];
  for (const dir of [1, -1]) {
    let i = dir > 0 ? river.length - 1 : 0; while (!inside(river[i][0], river[i][1], -0.4)) i -= dir;
    const q = river[i], p = river[i - dir * 2], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, hw = q[2] / 2 + 0.2; let pr = null;
    falls.push([q[0], q[1], ux, uz, hw]);
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, o = 0.2 + 2 * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2), y = WATER_Y - Math.pow(t, 1.35) * (WATER_Y - rimBottom), spread = 1 + t * 0.12;
      const row = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map(a => push(q[0] + ux * o - uz * a * hw * spread * dir, y, q[1] + uz * o + ux * a * hw * spread * dir, a, q[3] + dir * t * 22, -10 - t));
      if (pr) for (let j = 0; j < 6; j++) idx.push(pr[j], pr[j + 1], row[j + 1], pr[j], row[j + 1], row[j]);
      pr = row;
    }
  }
  const disc = (x, y, z, rx, rz, tag) => { const c = push(x, y, z, 0, x, tag + 0.9), r = Array.from({ length: 22 }, (_, k) => { const a = (k / 22) * Math.PI * 2; return push(x + Math.cos(a) * rx, y, z + Math.sin(a) * rz, Math.cos(a), x + Math.sin(a) * 2, tag); }); r.forEach((v, k) => idx.push(c, r[(k + 1) % 22], v)); };
  return { verts, idx, aux, falls, disc };
}
export { hex };
