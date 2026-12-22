// The walk through town as pure numbers: scroll position in, camera and hunter out.
// Nothing here touches the page or the renderer, so any scroll position can be tested.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/** Six encounters. `at` is where the creature ends up standing, `hide` where it peeks from. */
export const STOPS = [
  { id: 'goblin', figure: 'goblin', size: 0.62, at: [30, -13], hide: [28.3, -14.1], face: 0.75 },
  { id: 'chicken', figure: 'chicken', size: 1, at: [21.4, -8.5], hide: [21.4, -8.5], face: 1.9 },
  { id: 'duck', figure: 'duck', size: 0.92, at: [0.35, 7.9], hide: [-0.35, 7.1], face: 0.45, y: 0.66, swim: true },
  { id: 'unicorn', figure: 'shiny', size: 0.7, at: [22.4, 21.6], hide: [23.2, 21.4], face: -0.6 },
  { id: 'rat', figure: 'rat', size: 0.95, at: [14.2, -17.2], hide: [14.1, -19.2], face: 0.55 },
  { id: 'dragon', figure: 'dragon', size: 0.8, at: [-28.9, 6.5], hide: [-31, 7.6], face: -0.45 },
];

// Camera: position, look-at, field of view, exposure. `m` overrides for upright phones.
export const SHOTS = [
  { p: [92, 56, 74], t: [3, -1, -13], f: 28.5, x: -0.17, y: -0.07, m: { p: [100, 86, 98], t: [4, -4, -14], f: 43, x: 0, y: -0.19 } },
  { p: [39.9, 6, -2.9], t: [29.6, 1.1, -14.6], f: 33, x: -0.14, m: { p: [43.4, 8.6, 1], t: [30.6, 0.6, -13], f: 41, x: 0, y: 0.24 } },
  { p: [32.6, 6, -12.8], t: [19.4, 2.2, -7.2], f: 30, x: 0.14, m: { p: [34.6, 7.6, -13.4], t: [21.6, 1.2, -8.3], f: 42, x: 0, y: 0.23 } },
  { p: [4.6, 7.4, 12.4], t: [-1.6, 1, 4.4], f: 40, x: -0.1, y: 0.08, e: 0.92, m: { p: [4.4, 11.6, 13.4], t: [1.1, 0.2, 6.1], f: 45, x: 0, y: 0.22, e: 0.92 } },
  { p: [12.4, 6.6, 33.4], t: [21.4, 1.7, 19.4], f: 30, x: 0.12, m: { p: [13.6, 8.2, 36], t: [21.6, 0.5, 20.9], f: 40, x: 0, y: 0.26 } },
  { p: [23.4, 6.2, -7.2], t: [12.8, 1.7, -17.4], f: 31, x: -0.18, m: { p: [24.6, 8.2, -5.6], t: [13.3, 0.7, -15.4], f: 41, x: 0, y: 0.23 } },
  { p: [-37, 6.2, 19], t: [-26.8, 1.8, 7], f: 30, x: 0.13, e: 1.06, m: { p: [-38, 7.6, 20.4], t: [-27.2, 0.9, 6.6], f: 40, x: 0, y: 0.23, e: 1.06 } },
  { p: [-6.4, 6.6, -42.4], t: [-13.4, 1.9, -54.6], f: 32, x: -0.12, d: 0.5, m: { p: [-6.6, 8.4, -41], t: [-11.6, 0.8, -53.8], f: 44, x: 0, y: 0.22, d: 0.5 } },
  { p: [70, 46, 88], t: [3, -1, -13], f: 30, x: -0.14, y: -0.05, d: 1, e: 0.94, m: { p: [92, 88, 104], t: [4, -4, -14], f: 43, x: 0, y: -0.18, d: 1, e: 0.94 } },
];

// Lengths are in screens of scrolling: hold at a shot, then travel to the next.
const HOLD = [0.5, 0.78, 0.7, 0.7, 0.75, 0.7, 0.9, 0.55, 0.7], GO = [1.15, 0.7, 0.85, 0.9, 1, 0.95, 1.05, 0.95];
export const MARKS = []; { let s = 0; HOLD.forEach((h, i) => { MARKS.push({ from: s, to: s + h }); s += h + (GO[i] || 0); }); }
export const SCREENS = MARKS.at(-1).to;

// The hunter keeps to the roads. Entries with a number belong to that shot.
const ROUTE = [[[44, -9.8]], [[40.4, -9.8], 0], [[36.4, -9.7]], [[33.4, -11.2], 1], [[33.2, -9.2]], [[30, -8.5]], [[24.8, -8.5], 2], [[19, -8.4]], [[14.2, -7.8]], [[12.8, -3.2]], [[9.6, -0.8]], [[5.4, -0.6]], [[2.6, 1.6]], [[2.3, 4.3], 3], [[2.6, 1.4]], [[6, -0.6]], [[11, -0.4]], [[13, 3.6]], [[13.4, 10.4]], [[14.6, 14.8]], [[18, 15.4]], [[19.8, 18.2], 4], [[18.4, 15.4]], [[14.2, 14.6]], [[13.2, 8]], [[13, 0]], [[12.8, -7.6]], [[11.4, -11.4]], [[12.2, -14], 5], [[10.4, -13.2]], [[5.6, -17]], [[1.6, -20.4]], [[-1.4, -24]], [[-7, -22.5]], [[-13, -22.6]], [[-19.2, -21.4]], [[-23.4, -15.6]], [[-24.3, -7]], [[-24.7, 0.4]], [[-25.4, 6.2], 6], [[-24.9, 0.4]], [[-24.3, -7]], [[-23.4, -15.6]], [[-19.2, -21.4]], [[-13, -22.6]], [[-7, -22.6]], [[-3, -26]], [[-3.9, -32]], [[-4.1, -40]], [[-4.8, -47.4]], [[-8.4, -53.2]], [[-16, -54.35], 7], [[-20, -54.5]], [[-24.4, -55.4], 8]];
const line = [], stopAt = {}; {
  const P = ROUTE.map(r => r[0]), g = i => P[clamp(i, 0, P.length - 1)]; let s = 0;
  for (let i = 0; i < P.length; i++) {
    if (i) for (let k = 1; k <= 12; k++) { const t = k / 12, [a, b, c, d] = [g(i - 2), g(i - 1), g(i), g(i + 1)], q = [0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)), e = line.at(-1); s += Math.hypot(q[0] - e[0], q[1] - e[1]); line.push([...q, s]); }
    else line.push([...P[0], 0]);
    if (ROUTE[i][1] !== undefined) stopAt[ROUTE[i][1]] = s;
  }
}
export function along(s) {
  s = clamp(s, 0, line.at(-1)[2]); let a = 1, b = line.length - 1; while (a < b) { const m = (a + b) >> 1; if (line[m][2] < s) a = m + 1; else b = m; }
  const p = line[a - 1], q = line[a], t = q[2] > p[2] ? (s - p[2]) / (q[2] - p[2]) : 0; return [mix(p[0], q[0], t), mix(p[1], q[1], t)];
}

/** Everything the page needs to draw one scroll position. `at` runs from 0 to SCREENS. */
export function evaluate(at, { upright = false, still = false } = {}) {
  at = clamp(at, 0, SCREENS); let i = 0; while (i < MARKS.length - 1 && at >= MARKS[i + 1].from) i++;
  const here = MARKS[i], leg = i < GO.length ? clamp((at - here.to) / GO[i]) : 0, shot = k => ({ d: 0, e: 1, x: 0, y: 0, ...SHOTS[k], ...(upright ? SHOTS[k].m : null) });
  // Which page is open: it turns just before the camera settles.
  const chapter = leg > (i === 0 ? 0.8 : 0.72) ? i + 1 : leg > 0.16 ? -1 : i, near = leg > 0.5 ? i + 1 : i;
  const from = shot(still ? near : i), to = shot(still ? near : Math.min(i + 1, SHOTS.length - 1)), k = still ? 0 : ease(leg), hold = still ? 0.5 : clamp((at - here.from) / (here.to - here.from));
  const span = Math.hypot(...from.p.map((v, q) => v - to.p[q])), p = mix3(from.p, to.p, k), t = mix3(from.t, to.t, ease(leg * 1.04)), up = i === 0 || i === 7 ? 0 : Math.sin(Math.PI * k) * Math.min(13, span * 0.24);
  // A slow push while a page is open keeps the picture breathing under the scroll.
  const push = i > 0 && i < 8 ? (hold - 0.5) * 0.05 * (1 - k) : (hold - 0.5) * 0.03 * (1 - k), pos = [mix(p[0], t[0], push), mix(p[1], t[1], push * 0.6) + up, mix(p[2], t[2], push)];
  const sa = stopAt[i], sb = stopAt[Math.min(i + 1, 8)], w = still ? (near === i ? 0 : 1) : ease(clamp((leg - 0.04) / 0.9)), s = mix(sa, sb, w), a = along(s - 0.25), b = along(s + 0.25), xz = along(s);
  return { at, index: i, leg, chapter, near, camera: { p: pos, t, f: mix(from.f, to.f, k), e: mix(from.e, to.e, k), x: mix(from.x, to.x, k), y: mix(from.y, to.y, k), wide: i === 0 ? 1 - k : i === 7 ? k : i === 8 ? 1 : 0 }, dusk: mix(from.d, to.d, k), hunter: { x: xz[0], z: xz[1], s, heading: Math.atan2(b[0] - a[0], b[1] - a[1]), walking: !still && leg > 0.04 && leg < 0.94 } };
}

/** One throw. `escapes` lets a stubborn creature break out the first time. */
export const BEATS = { release: 0.42, hit: 1.12, inside: 1.5, land: 1.92, burst: 2.72, click: 3.3, end: 3.9 };
export function createCatch(escapes = 0) {
  const st = { phase: 'ready', time: 0, tries: 0 };
  return {
    state: st,
    throwOrb(instant = false) { if (st.phase !== 'ready') return false; st.phase = 'thrown'; st.time = 0; st.tries++; if (instant) { st.phase = 'caught'; st.time = BEATS.end; } return true; },
    /** Returns 'escaped' or 'caught' on the frame it happens. */
    update(dt) {
      if (st.phase !== 'thrown' || !(dt > 0)) return null; st.time += dt;
      if (st.tries <= escapes && st.time >= BEATS.burst) { st.phase = 'ready'; st.time = 0; return 'escaped'; }
      if (st.time >= BEATS.end) { st.time = BEATS.end; st.phase = 'caught'; return 'caught'; } return null;
    },
    finish() { if (st.phase === 'thrown') { st.phase = 'caught'; st.time = BEATS.end; return true; } return false; },
    reset() { Object.assign(st, { phase: 'ready', time: 0, tries: 0 }); },
  };
}
