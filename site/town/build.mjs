// Grow the town, light it, and pack it for the page.
//   node site/town/build.mjs            full bake
//   node site/town/build.mjs --draft    quick light, for shape checks
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { Mesh, clamp } from './kit.mjs';
import { buildLand, buildPaths, buildWater, ground, POOLS, WATER_Y } from './land.mjs';
import { castle } from './castle.mjs';
import { church, shops, smithy, camp, bridge, timberworks, farms, street } from './village.mjs';
import { makeKits } from './kits.mjs'; import { makeActors } from './actors.mjs'; import { placements } from './place.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), tmp = path.join(here, '.bake'), out = path.join(here, '../../docs/assets/town'), draft = process.argv.includes('--draft');
fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(out, { recursive: true });
export const SUN = (() => { const v = [0.74, 0.86, 0.42], l = Math.hypot(...v); return v.map(a => a / l); })();

const land = buildLand(), paths = buildPaths(), water = buildWater(), town = new Mesh(5), glow = new Mesh(6), cloth = new Mesh(7), smoke = [];
castle(town, glow, cloth, water); church(town, glow); shops(town, glow, cloth, smoke); smithy(town, glow, smoke); camp(town, glow, smoke); bridge(town); timberworks(town); farms(town, glow, cloth, smoke); street(town, glow, cloth);
for (const [x, z, rx, rz] of POOLS) water.disc(x, WATER_Y, z, rx * 1.3, rz * 1.3, -30);
const kits = makeKits(), actors = makeActors(), inst = placements();

/** Turn every triangle to face the way its normals point. */
function settle(m) {
  const { p, n, i } = m; let flipped = 0;
  for (let t = 0; t < i.length; t += 3) {
    const [a, b, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3], u = [0, 1, 2].map(k => p[b + k] - p[a + k]), v = [0, 1, 2].map(k => p[c + k] - p[a + k]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    let d = 0; for (let k = 0; k < 3; k++) d += g[k] * (n[a + k] + n[b + k] + n[c + k]); if (d < 0) { const q = i[t + 1]; i[t + 1] = i[t + 2]; i[t + 2] = q; flipped++; }
  }
  return flipped;
}
const statics = [['land', 'solid', land.top], ['cliff', 'solid', land.cliff], ['paths', 'solid', paths], ['town', 'solid', town], ['glow', 'glow', glow], ['cloth', 'cloth', cloth]];
statics.forEach(s => settle(s[2])); Object.values(kits).forEach(k => k.parts.forEach(p => settle(p[1]))); actors.forEach(a => a.parts.forEach(p => { settle(p.mesh); if (p.glow) settle(p.glow); }));

// ---- light ----
const f32 = (n, a) => fs.writeFileSync(path.join(tmp, n), Buffer.from(new Float32Array(a).buffer)), exe = path.join(tmp, 'light');
if (!fs.existsSync(exe) || fs.statSync(exe).mtimeMs < fs.statSync(path.join(here, 'light.c')).mtimeMs) execFileSync('gcc', ['-O3', '-march=native', '-ffast-math', '-pthread', '-o', exe, path.join(here, 'light.c'), '-lm'], { stdio: 'inherit' });
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), tris = [], pts = [], emit = { glow: 1.6 };
const addTris = (m, mat, f = q => q) => { const e = emit[mat] || 0; for (let t = 0; t < m.i.length; t += 3) { const k = [m.i[t], m.i[t + 1], m.i[t + 2]]; for (const v of k) tris.push(...f([m.p[v * 3], m.p[v * 3 + 1], m.p[v * 3 + 2]])); const c = [0, 1, 2].map(q => lin((m.c[k[0] * 3 + q] + m.c[k[1] * 3 + q] + m.c[k[2] * 3 + q]) / 3)); tris.push(...c, ...c.map(v => v * e)); } };
// Drop whatever is buried inside something else, then forget the unused corners.
{ const order = ['town', 'glow', 'cliff'].map(n => statics.find(q => q[0] === n)); for (const [, mat, m] of order) addTris(m, mat); const n = tris.length / 15; for (const [name, mat, m] of statics) if (!order.some(o => o[0] === name)) addTris(m, mat);
  f32('cull.f32', tris); f32('none.f32', [0, 0, 0, 0, 1, 0, 0]); console.time('cull'); execFileSync(exe, [path.join(tmp, 'cull.f32'), path.join(tmp, 'none.f32'), path.join(tmp, 'keep.u8'), '0', '0', '1', '0', String(n)], { stdio: 'inherit' }); console.timeEnd('cull'); const keep = fs.readFileSync(path.join(tmp, 'keep.u8')); let at = 0;
  for (const [, , m] of order) { const I = [], re = new Map(), P = [], N = [], K = []; for (let t = 0; t < m.i.length; t += 3) if (keep[at++]) for (let k = 0; k < 3; k++) { const v = m.i[t + k]; let id = re.get(v); if (id === undefined) { id = P.length / 3; re.set(v, id); for (let q = 0; q < 3; q++) { P.push(m.p[v * 3 + q]); N.push(m.n[v * 3 + q]); K.push(m.c[v * 3 + q]); } } I.push(id); } Object.assign(m, { i: I, p: P, n: N, c: K }); }
  tris.length = 0; }
// Each corner is lit over a patch about a third of its triangles' size, so nothing small shouts.
const reach = m => { const s = new Float32Array(m.count), n = new Uint16Array(m.count); for (let t = 0; t < m.i.length; t += 3) for (let k = 0; k < 3; k++) { const a = m.i[t + k], b = m.i[t + ((k + 1) % 3)], l = Math.hypot(m.p[a * 3] - m.p[b * 3], m.p[a * 3 + 1] - m.p[b * 3 + 1], m.p[a * 3 + 2] - m.p[b * 3 + 2]); s[a] += l; n[a]++; s[b] += l; n[b]++; } return s.map((v, i) => (n[i] ? Math.min(0.5, (v / n[i]) * 0.36) : 0)); };
const jobs = [], addPts = (m, f = q => q, floor = false) => { const at = pts.length / 7, R = floor ? null : reach(m); for (let v = 0; v < m.count; v++) pts.push(...f([m.p[v * 3], m.p[v * 3 + 1], m.p[v * 3 + 2]]), m.n[v * 3], m.n[v * 3 + 1], m.n[v * 3 + 2], floor ? -1 : R[v]); jobs.push([m, at]); };
for (const [name, mat, m] of statics) { addTris(m, mat); addPts(m, undefined, name === 'land' || name === 'paths'); }
{ const w = water; for (let t = 0; t < w.idx.length; t += 3) { if (w.aux[w.idx[t] * 3 + 2] < -9.5) continue; for (let k = 0; k < 3; k++) { const v = w.idx[t + k]; tris.push(w.verts[v * 3], w.verts[v * 3 + 1], w.verts[v * 3 + 2]); } tris.push(0.12, 0.3, 0.36, 0, 0, 0); } }
for (const q of inst) { const k = kits[q.kit]; if (k.soft || k.solo) continue; const c = Math.cos(q.ry), s = Math.sin(q.ry); for (const [mat, m] of k.parts) addTris(m, mat, ([x, y, z]) => [q.x + (x * c + z * s) * q.s, q.y + y * q.sy, q.z + (-x * s + z * c) * q.s]); }
let far = 400; const studio = (parts, y = 0) => { const X = far; far += 40; const g = new Mesh(1); g.face([X - 14, y, 14], [X + 14, y, 14], [X + 14, y, -14], [X - 14, y, -14], 0x86b04b); addTris(g, 'solid'); return ([x, yy, z]) => [x + X, yy, z]; };
for (const k of Object.values(kits)) { const f = studio(k.parts, k.solo ? -9 : 0); for (const [mat, m] of k.parts) { if (!k.soft) addTris(m, mat, f); addPts(m, f); } }
for (const a of actors) { const f = studio(a.parts), pos = {}; for (const p of a.parts) { const o = p.parent ? pos[p.parent] : [0, 0, 0], q = (pos[p.n] = [o[0] + p.at[0], o[1] + p.at[1], o[2] + p.at[2]]), g = ([x, y, z]) => f([x + q[0], y + q[1], z + q[2]]); addTris(p.mesh, 'solid', g); addPts(p.mesh, g); if (p.glow) addPts(p.glow, g); } }
const instAt = pts.length / 7, TOP = { tree: 5.1, tree2: 5.2, oak: 6.3, willow: 5.2, yew: 5.4, dead: 3.9, bush: 1, berry: 1, rock: 0.65, wheat: 1.2, hay: 1.5, cactus: 2.1, shroom: 0.6, fence: 1.15 }; for (const q of inst) pts.push(q.x, q.y + (TOP[q.kit] ?? 0.22) * q.sy, q.z, 0, 1, 0, -1); // light just above each piece
console.log('triangles', tris.length / 15, 'samples', pts.length / 7, 'instances', inst.length);
f32('tris.f32', tris); f32('pts.f32', pts);
console.time('light'); execFileSync(exe, [path.join(tmp, 'tris.f32'), path.join(tmp, 'pts.f32'), path.join(tmp, 'light.f32'), String(draft ? 20 : 220), ...SUN.map(String)], { stdio: 'inherit' }); console.timeEnd('light');
const lb = fs.readFileSync(path.join(tmp, 'light.f32')), light = new Float32Array(lb.buffer, lb.byteOffset, lb.length / 4), lightOf = new Map(jobs.map(([m, at]) => [m, at]));
// Corners buried in a neighbouring stone borrow the light of the corners around them.
for (const [m, at] of jobs) { const bad = new Set(); for (let v = 0; v < m.count; v++) if (light[(at + v) * 3 + 2] < 0) bad.add(v); for (let pass = 0; pass < 12 && bad.size; pass++) { const sum = new Map(); for (let t = 0; t < m.i.length; t += 3) for (let k = 0; k < 3; k++) { const a = m.i[t + k]; if (!bad.has(a)) continue; for (let q = 1; q < 3; q++) { const b = m.i[t + ((k + q) % 3)]; if (bad.has(b)) continue; const s = sum.get(a) || [0, 0, 0, 0]; for (let c = 0; c < 3; c++) s[c] += light[(at + b) * 3 + c]; s[3]++; sum.set(a, s); } } if (!sum.size) break; for (const [a, s] of sum) { for (let c = 0; c < 3; c++) light[(at + a) * 3 + c] = s[c] / s[3]; bad.delete(a); } } for (const v of bad) for (let c = 0; c < 3; c++) light[(at + v) * 3 + c] = 0.12; }

// ---- pack: int16 positions, int8 normals, 8-bit colour and light ----
const chunks = []; let size = 0; const put = arr => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (b.length % 4)) % 4, at = size; chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; return [at, arr.length]; };
const enc = v => Math.round(clamp(Math.sqrt(Math.max(0, v) / 2.4)) * 255);
/** Column by column, each value as its difference from the last: gzip does the rest. */
const planes = (a, w, bytes) => { const n = a.length / w, o = new Uint8Array(n * w * bytes); for (let k = 0; k < w; k++) { let last = 0; for (let i = 0; i < n; i++) { const v = a[i * w + k], d = v - last; last = v; for (let b = 0; b < bytes; b++) { const z = bytes > 1 ? ((d << 1) ^ (d >> 31)) >>> 0 : d & 255; o[(k * bytes + b) * n + i] = (z >>> (8 * b)) & 255; } } } return put(o); };
const split = a => { const o = a.slice(); for (let i = 0; i < a.length; i += 3) { o[i] = a[i + 1]; o[i + 1] = a[i] - a[i + 1]; o[i + 2] = a[i + 2] - a[i + 1]; } return o; };
const oct = (x, y, z) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / s, b = z / s; if (y < 0) { const t = a; a = (1 - Math.abs(b)) * (t < 0 ? -1 : 1); b = (1 - Math.abs(t)) * (b < 0 ? -1 : 1); } return [Math.round(a * 127), Math.round(b * 127)]; };
const pack = (m, Q = 160) => { // merge identical corners first
  const at = lightOf.get(m) * 3, map = new Map(), P = [], N = [], K = [], L = [], I = [];
  for (const v of m.i) {
    const p = [0, 1, 2].map(k => Math.round(m.p[v * 3 + k] * Q)), n = oct(m.n[v * 3], m.n[v * 3 + 1], m.n[v * 3 + 2]), c = [0, 1, 2].map(k => Math.round(clamp(m.c[v * 3 + k]) * 63) * 4), key = p + '|' + n + '|' + c;
    let id = map.get(key); if (id === undefined) { id = P.length / 3; map.set(key, id); P.push(...p); N.push(...n); K.push(...c); const [r, g, b] = [0, 1, 2].map(k => enc(light[at + v * 3 + k])), G = Math.min(248, g & 254), tone = c => Math.min(255, Math.max(0, G + Math.round((c - G) / 7) * 7)); L.push(tone(r), G, tone(b)); } I.push(id);
  }
  return { n: P.length / 3, t: I.length, z: Q, p: planes(P, 3, 2), q: planes(N, 2, 1), c: planes(split(K), 3, 1), l: planes(split(L), 3, 1), i: planes(I, 1, 3) };
};
const names = Object.keys(kits), open = [0, 1, 2].map(k => { const s = []; inst.forEach((q, i) => { s.push(light[(instAt + i) * 3 + k]); }); s.sort((a, b) => a - b); return s[Math.floor(s.length * 0.9)]; });
const head = { sun: SUN, statics: statics.filter(s => s[2].count).map(([name, mat, m]) => ({ name, mat, ...pack(m, 96) })), kits: names.map(n => ({ name: n, parts: kits[n].parts.map(([mat, m]) => ({ mat, ...pack(m) })) })), actors: actors.map(a => ({ name: a.name, parts: a.parts.map(p => ({ id: p.n, parent: p.parent, at: p.at, ...pack(p.mesh) })) })),
  inst: names.map((n, k) => { const l = inst.map((q, i) => [q, i]).filter(([q]) => q.kit === n), F = [], B = []; for (const [q, i] of l) { F.push(q.x, q.y, q.z, q.ry, q.s, q.sy); for (let c = 0; c < 3; c++) B.push(Math.round(clamp((Math.max(0.5, light[(instAt + i) * 3 + c] / open[c]) * q.tint) / 1.5) * 255)); } return { kit: k, n: l.length, f: put(new Float32Array(F)), b: put(new Uint8Array(B)) }; }).filter(q => q.n),
  water: { n: water.verts.length / 3, p: put(new Float32Array(water.verts)), a: put(new Float32Array(water.aux)), i: put(new Uint16Array(water.idx)) }, falls: water.falls, smoke };
// zopfli, when it is installed, writes the same gzip a little smaller.
const squeeze = raw => { if (!draft) try { return execFileSync('python3', ['-c', 'import sys,zopfli.gzip as z;sys.stdout.buffer.write(z.compress(sys.stdin.buffer.read(),numiterations=6))'], { input: raw, maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'ignore'] }); } catch {} return zlib.gzipSync(raw, { level: 9 }); };
const js = Buffer.from(JSON.stringify(head)), hp = Buffer.alloc(8); hp.write('RHT1', 0, 'latin1'); hp.writeUInt32LE(js.length, 4); const raw = Buffer.concat([hp, js, Buffer.alloc((4 - ((8 + js.length) % 4)) % 4, 32), ...chunks]), gz = squeeze(raw);
fs.writeFileSync(path.join(out, 'town.bin'), gz);
// A small height map so little feet find the ground.
const hs = [], gx = 0.5; for (let z = -70; z <= 36; z += gx) for (let x = -39; x <= 46; x += gx) hs.push(Math.round(clamp((ground(x, z) + 2) / 6) * 255)); fs.writeFileSync(path.join(out, 'height.bin'), zlib.gzipSync(Buffer.from(hs), { level: 9 }));
console.log('verts', head.statics.map(s => s.name + ' ' + s.n).join(', '), '| kits', head.kits.reduce((a, k) => a + k.parts.reduce((b, p) => b + p.n, 0), 0), '| actors', head.actors.reduce((a, k) => a + k.parts.reduce((b, p) => b + p.n, 0), 0)); console.log('raw', (raw.length / 1e6).toFixed(2), 'MB, gz', (gz.length / 1e3).toFixed(0), 'KB');
