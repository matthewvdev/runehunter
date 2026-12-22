// RuneHunter town kit: a small procedural modelling library.
// Everything on the website's 3D town is grown from these shapes. No game files,
// no downloaded models. One unit is one map tile; +x is east, +z is south, +y is up.

export const rng = seed => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const hex = c => (Array.isArray(c) ? c : [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mixc = (a, b, t) => { a = hex(a); b = hex(b); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
export const shade = (c, k) => hex(c).map(v => clamp(v * k));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Value noise on integer lattice, deterministic everywhere.
const h2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return mix(mix(h2(xi, yi), h2(xi + 1, yi), s), mix(h2(xi, yi + 1), h2(xi + 1, yi + 1), s), t) * 2 - 1;
};

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const mul = (a, b) => {
  const r = new Array(12);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++)
    r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
  return r;
};
export const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
export const RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
export const RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
export const RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };

/** Geometry sink with a transform stack and per-vertex colour. */
export class Mesh {
  constructor(seed = 1) { this.p = []; this.n = []; this.c = []; this.i = []; this.m = I; this.stack = []; this.r = rng(seed); this.bright = 1; }
  get count() { return this.p.length / 3; }
  at(...ms) { const fn = ms.pop(); this.stack.push(this.m); for (const m of ms) this.m = mul(this.m, m); fn(this); this.m = this.stack.pop(); return this; }
  vert(p, n, c) {
    const m = this.m;
    this.p.push(m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]);
    const q = norm([m[0] * n[0] + m[1] * n[1] + m[2] * n[2], m[4] * n[0] + m[5] * n[1] + m[6] * n[2], m[8] * n[0] + m[9] * n[1] + m[10] * n[2]]);
    this.n.push(...q); this.c.push(clamp(c[0]), clamp(c[1]), clamp(c[2]));
    return this.count - 1;
  }
  face(...pts) { // flat polygon fan, counter-clockwise from outside; last argument is the colour
    const c = hex(pts.pop()), n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    const k = pts.map(p => this.vert(p, n, c));
    for (let i = 1; i < k.length - 1; i++) this.i.push(k[0], k[i], k[i + 1]);
    return this;
  }
  /** A flat quad split into a grid, so baked light has somewhere to land. */
  grid(a, b, c, d, nu, nv, col, n) {
    const nn = n || norm(cross(sub(b, a), sub(d, a))), base = this.count, fn = typeof col === 'function' ? col : null, cc = fn ? null : hex(col);
    for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) {
      const s = u / nu, t = v / nv, p = [0, 1, 2].map(k => mix(mix(a[k], b[k], s), mix(d[k], c[k], s), t));
      this.vert(p, nn, fn ? fn(s, t, p) : cc);
    }
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) {
      const k = base + v * (nu + 1) + u; this.i.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
    }
    return this;
  }
  /** Rounded-edge block. (x, z) is its centre, y its underside. `top` tapers it, `cell` subdivides big faces. */
  box(x, y, z, w, h, d, col, { b = 0.05, ry = 0, rx = 0, rz = 0, top = 1, topz = top, jit = 0, cell = 0, open = false, roofc = null, vary = 0 } = {}) {
    const c0 = shade(col, 1 + (this.r() - 0.5) * vary), cr = roofc ? hex(roofc) : c0;
    b = Math.min(b, w * 0.45, h * 0.45, d * 0.45);
    const hx = w / 2, hz = d / 2, r = this.r;
    const off = Array.from({ length: 8 }, () => (jit ? [(r() - 0.5) * jit, (r() - 0.5) * jit, (r() - 0.5) * jit] : [0, 0, 0]));
    const P = (sx, sy, sz, ax) => {
      const k = (sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0), tx = sy > 0 ? top : 1, tz = sy > 0 ? topz : 1, o = off[k];
      return [sx * (hx * tx - (ax === 0 ? 0 : b)) + o[0], (sy > 0 ? h - (ax === 1 ? 0 : b) : ax === 1 ? 0 : b) + o[1], sz * (hz * tz - (ax === 2 ? 0 : b)) + o[2]];
    };
    this.at(T(x, y, z), RY(ry), RX(rx), RZ(rz), () => {
      const id = {}, get = (sx, sy, sz, ax) => id[[sx, sy, sz, ax]] ??= this.vert(P(sx, sy, sz, ax), ax === 0 ? [sx, 0, 0] : ax === 1 ? [0, sy, 0] : [0, 0, sz], ax === 1 && sy > 0 ? cr : c0);
      const seg = l => (cell ? Math.max(1, Math.round(l / cell)) : 1);
      const quad = (a, bb, c, dd) => this.i.push(a, bb, c, a, c, dd);
      const big = (k, nu, nv, ax, c) => { // k: four sign triples, counter-clockwise
        if (nu * nv === 1) return quad(...k.map(s => get(...s, ax)));
        const pts = k.map(s => P(...s, ax)), s = k[0][ax]; this.grid(...pts, nu, nv, c, ax === 0 ? [s, 0, 0] : ax === 1 ? [0, s, 0] : [0, 0, s]);
      };
      const nw = seg(w), nh = seg(h), nd = seg(d);
      big([[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], nd, nh, 0, c0); big([[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], nd, nh, 0, c0);
      big([[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], nw, nh, 2, c0); big([[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], nw, nh, 2, c0);
      big([[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], nw, nd, 1, cr);
      if (!open) big([[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], nw, nd, 1, c0);
      const q = (a, ax, bb, bx, c, cx, dd, dx) => quad(get(...a, ax), get(...bb, bx), get(...c, cx), get(...dd, dx));
      for (const s of [1, -1]) { // vertical, then horizontal edge strips
        q([1, -1, s], s > 0 ? 2 : 0, [1, -1, s], s > 0 ? 0 : 2, [1, 1, s], s > 0 ? 0 : 2, [1, 1, s], s > 0 ? 2 : 0);
        q([-1, -1, s], s > 0 ? 0 : 2, [-1, -1, s], s > 0 ? 2 : 0, [-1, 1, s], s > 0 ? 2 : 0, [-1, 1, s], s > 0 ? 0 : 2);
        const u = s;
        if (u < 0 && open) continue;
        q([-1, u, 1], u > 0 ? 2 : 1, [1, u, 1], u > 0 ? 2 : 1, [1, u, 1], u > 0 ? 1 : 2, [-1, u, 1], u > 0 ? 1 : 2);
        q([1, u, -1], u > 0 ? 2 : 1, [-1, u, -1], u > 0 ? 2 : 1, [-1, u, -1], u > 0 ? 1 : 2, [1, u, -1], u > 0 ? 1 : 2);
        q([1, u, 1], u > 0 ? 0 : 1, [1, u, -1], u > 0 ? 0 : 1, [1, u, -1], u > 0 ? 1 : 0, [1, u, 1], u > 0 ? 1 : 0);
        q([-1, u, -1], u > 0 ? 0 : 1, [-1, u, 1], u > 0 ? 0 : 1, [-1, u, 1], u > 0 ? 1 : 0, [-1, u, -1], u > 0 ? 1 : 0);
      }
      for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
        if (sy < 0 && open) continue;
        const a = [0, 1, 2].map(ax => get(sx, sy, sz, ax)); if (sx * sy * sz < 0) a.reverse(); this.i.push(...a);
      }
    });
    return this;
  }
  /** Round drum or cone. `soft` 1 is smooth, 0 is faceted. */
  drum(x, y, z, r0, r1, h, n, col, { b = 0.06, soft = 0.7, cap = true, seg = 1, base = false, roofc = null, phase = 0, vary = 0, rx = 0, rz = 0, ry = 0 } = {}) {
    const c = shade(col, 1 + (this.r() - 0.5) * vary), cc = roofc ? hex(roofc) : c, slope = (r0 - r1) / h;
    this.at(T(x, y, z), RY(ry), RX(rx), RZ(rz), () => {
      const ring = (r, yy) => Array.from({ length: n }, (_, k) => { const a = phase + (k / n) * Math.PI * 2; return [Math.cos(a) * r, yy, Math.sin(a) * r]; });
      const nor = (k, half) => { const a = phase + ((k + half) / n) * Math.PI * 2; return norm([Math.cos(a), slope, Math.sin(a)]); };
      const bb = cap && r1 > 0.02 ? Math.min(b, r1 * 0.6, h * 0.4) : 0, hh = h - bb;
      for (let s = 0; s < seg; s++) {
        const y0 = (hh * s) / seg, y1 = (hh * (s + 1)) / seg, a = ring(mix(r0, r1, y0 / h), y0), d = ring(mix(r0, r1, y1 / h), y1);
        for (let k = 0; k < n; k++) {
          const j = (k + 1) % n, f = nor(k, 0.5), n0 = norm(nor(k, 0).map((v, q) => mix(f[q], v, soft))), n1 = norm(nor(k, 1).map((v, q) => mix(f[q], v, soft)));
          const v = [this.vert(a[j], n1, c), this.vert(a[k], n0, c), this.vert(d[k], n0, c), this.vert(d[j], n1, c)];
          this.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
        }
      }
      if (cap && r1 > 0.02) {
        const e = ring(mix(r0, r1, hh / h), hh), g = ring(r1 - bb, h), up = [0, 1, 0], mid = this.vert([0, h, 0], up, cc), top = g.map(p => this.vert(p, up, cc));
        for (let k = 0; k < n; k++) {
          const j = (k + 1) % n; this.i.push(mid, top[j], top[k]);
          if (bb) { const u = this.vert(e[k], nor(k, 0), c), w = this.vert(e[j], nor(k, 1), c); this.i.push(w, u, top[k], w, top[k], top[j]); }
        }
      }
      if (base) this.face(...ring(r0, 0), c);
    });
    return this;
  }
  /** Lumpy ball: foliage, rocks, wool, bodies. */
  ball(x, y, z, rx, ry, rz, col, { detail = 1, jit = 0.12, soft = 0.45, seed = 0, top = null, flat = 0, low = null } = {}) {
    if (detail === 2 && Math.max(rx, ry, rz) < 0.13) detail = 1; const { v, f } = ico(detail), r = rng(seed || Math.floor(this.r() * 1e9)), c = hex(col), ct = top ? hex(top) : null, cl = low ? hex(low) : null;
    const pts = v.map(p => { const k = 1 + (r() - 0.5) * 2 * jit; return [p[0] * k, Math.max(flat ? -flat : -9, p[1] * k), p[2] * k]; });
    this.at(T(x, y, z), S(rx, ry, rz), () => {
      for (const t of f) {
        const a = t.map(i => pts[i]), fn = norm(cross(sub(a[1], a[0]), sub(a[2], a[0]))), k = t.map((i, q) => {
          const sn = norm(v[i]), nn = norm(fn.map((e, w) => mix(e, sn[w], soft))), hgt = a[q][1] * 0.5 + 0.5;
          let cc = c; if (cl) cc = mixc(cl, cc, smooth(0, 0.5, hgt)); if (ct) cc = mixc(cc, ct, smooth(0.45, 1, hgt));
          return this.vert(a[q], [nn[0] / (rx * rx), nn[1] / (ry * ry), nn[2] / (rz * rz)], cc);
        });
        this.i.push(...k);
      }
    });
    return this;
  }
  /** Lathe: revolve a profile [[radius, y, colour?], ...] for pots, bells, hoods and bodies. */
  lathe(x, y, z, profile, n, col, { soft = 1, rx = 0, ry = 0, rz = 0, sx = 1, sz = 1 } = {}) {
    this.at(T(x, y, z), RY(ry), RX(rx), RZ(rz), S(sx, 1, sz), () => {
      for (let s = 0; s < profile.length - 1; s++) {
        const [r0, y0, c0 = col] = profile[s], [r1, y1, c1 = col] = profile[s + 1];
        const nr = i => { const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)]; return norm([b[1] - a[1], a[0] - b[0], 0]); };
        const f = norm([y1 - y0, r0 - r1, 0]), na = nr(s).map((e, k) => mix(f[k], e, soft)), nb = nr(s + 1).map((e, k) => mix(f[k], e, soft));
        for (let k = 0; k < n; k++) {
          const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, P = (r, yy, a) => [Math.cos(a) * r, yy, Math.sin(a) * r], N = (m, a) => [Math.cos(a) * m[0] / (sx * sx), m[1], Math.sin(a) * m[0] / (sz * sz)];
          const A = this.vert(P(r0, y0, a1), N(na, a1), hex(c0)), B = this.vert(P(r0, y0, a0), N(na, a0), hex(c0)), C = this.vert(P(r1, y1, a0), N(nb, a0), hex(c1)), D = this.vert(P(r1, y1, a1), N(nb, a1), hex(c1));
          if (r0 > 1e-4) this.i.push(A, B, C); if (r1 > 1e-4) this.i.push(A, C, D); if (r0 <= 1e-4) this.i.push(A, C, D);
        }
      }
    });
    return this;
  }
  /** A tube along points, used for handles, ropes, tails, vines and rails. */
  tube(points, radius, n, col, { soft = 1, taper = 1 } = {}) {
    const rings = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], d = norm(sub(b, a));
      const u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u), r = radius * mix(1, taper, i / (points.length - 1));
      return Array.from({ length: n }, (_, k) => { const t = (k / n) * Math.PI * 2, nn = [0, 1, 2].map(q => u[q] * Math.cos(t) + w[q] * Math.sin(t)); return [p.map((e, q) => e + nn[q] * r), nn]; });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, q = [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]], v = q.map(([p, nn]) => this.vert(p, nn, hex(col)));
      this.i.push(v[0], v[2], v[1], v[0], v[3], v[2]);
    }
    return this;
  }
  /** One slope of a roof, laid in overlapping courses of chunky shingles. */
  shingles(o, u, v, len, slope, col, { row = 0.62, w = 0.72, thick = 0.13, vary = 0.16, lap = 0.36 } = {}) {
    u = norm(u); v = norm(v); const n = cross(u, v), rows = Math.max(2, Math.round(slope / row)), rh = slope / rows, cols = Math.max(2, Math.round(len / w)), cw = len / cols;
    const M = [u[0], n[0], -v[0], o[0], u[1], n[1], -v[1], o[1], u[2], n[2], -v[2], o[2]];
    this.at(M, () => {
      for (let r = 0; r < rows; r++) for (let k = r % 2 ? -1 : 0; k < cols; k++) {
        let a = k * cw + (r % 2 ? cw / 2 : 0), b = a + cw; a = Math.max(0, a); b = Math.min(len, b); if (b - a < 0.12) continue;
        const lift = this.r() * 0.03;
        this.box((a + b) / 2, 0.02 + lift, -(r + 0.5) * rh + lap * 0.25, b - a - 0.035, thick, rh + lap, col, { b: 0.045, rx: 0.085 + this.r() * 0.03, vary, jit: 0.03, open: true });
      }
    });
    return this;
  }
}

const icoCache = [];
const OCTA = { v: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f: [[4, 0, 2], [0, 5, 2], [5, 1, 2], [1, 4, 2], [0, 4, 3], [5, 0, 3], [1, 5, 3], [4, 1, 3]] };
function ico(detail) { if (detail < 0) return OCTA;
  if (icoCache[detail]) return icoCache[detail];
  const t = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < detail; d++) {
    const mid = {}, m = (a, b) => (mid[a < b ? a + '_' + b : b + '_' + a] ??= v.push(norm([0, 1, 2].map(k => (v[a][k] + v[b][k]) / 2))) - 1);
    f = f.flatMap(([a, b, c]) => { const x = m(a, b), y = m(b, c), z = m(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; });
  }
  return (icoCache[detail] = { v, f });
}

/** Catmull-Rom sampling of a polyline, evenly spaced. */
export function spline(pts, step = 0.5) {
  const out = [], P = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step) * 2);
    for (let k = 0; k < n; k++) {
      const t = k / n; out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
    }
  }
  out.push(pts.at(-1).slice());
  const res = [out[0]]; let acc = 0;
  for (let i = 1; i < out.length; i++) {
    let a = out[i - 1]; const b = out[i]; let l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (acc + l >= step) { const t = (step - acc) / l; a = a.map((e, q) => mix(e, b[q], t)); res.push(a); l = Math.hypot(b[0] - a[0], b[1] - a[1]); acc = 0; }
    acc += l;
  }
  res.push(out.at(-1)); return res;
}
