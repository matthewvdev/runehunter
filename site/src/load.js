// Reads the packed town: little columns of differences, gzipped.
import { BufferAttribute, BufferGeometry } from 'three';

const inflate = async url => {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`);
  const buf = new Uint8Array(await r.arrayBuffer()); if (buf[0] !== 0x1f || buf[1] !== 0x8b) return buf; // already unpacked in transit
  return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
};

export async function loadTown(base) {
  const [raw, height] = await Promise.all([inflate(`${base}town.bin`), inflate(`${base}height.bin`)]);
  const view = new DataView(raw.buffer, raw.byteOffset), len = view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(8, 8 + len))), body = 8 + len + ((4 - ((8 + len) % 4)) % 4);
  const bytes = ([at, n]) => raw.subarray(body + at, body + at + n);
  const f32 = ([at, n]) => new Float32Array(raw.slice(body + at, body + at + n * 4).buffer), u16 = ([at, n]) => new Uint16Array(raw.slice(body + at, body + at + n * 2).buffer);
  const undo = (ref, w, wide, out, stride = w) => { // reverse of planes() in town/build.mjs
    const src = bytes(ref), n = src.length / (w * wide);
    for (let k = 0; k < w; k++) { let v = 0; for (let i = 0; i < n; i++) { let d = 0; for (let b = 0; b < wide; b++) d |= src[(k * wide + b) * n + i] << (8 * b); v = wide > 1 ? v + ((d >>> 1) ^ -(d & 1)) : (v + d) & 255; out[i * stride + k] = v; } }
    return out;
  };
  const rgb = (ref, n) => { const a = undo(ref, 3, 1, new Uint8Array(n * 4), 4); for (let i = 0; i < a.length; i += 4) { const g = a[i]; a[i] = g + a[i + 1]; a[i + 2] = g + a[i + 2]; a[i + 1] = g; } return a; };
  const geometry = m => {
    const g = new BufferGeometry(), p = undo(m.p, 3, 2, new Float32Array(m.n * 3)); for (let i = 0; i < p.length; i++) p[i] /= m.z;
    const o = undo(m.q, 2, 1, new Int8Array(m.n * 2)), n = new Int8Array(m.n * 4);
    for (let i = 0; i < m.n; i++) { let x = o[i * 2] / 127, z = o[i * 2 + 1] / 127; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const t = x; x = (1 - Math.abs(z)) * (t < 0 ? -1 : 1); z = (1 - Math.abs(t)) * (z < 0 ? -1 : 1); } const l = Math.hypot(x, y, z) || 1; n[i * 4] = (x / l) * 127; n[i * 4 + 1] = (y / l) * 127; n[i * 4 + 2] = (z / l) * 127; }
    g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(n, 4, true));
    g.setAttribute('color', new BufferAttribute(rgb(m.c, m.n), 4, true)); g.setAttribute('light', new BufferAttribute(rgb(m.l, m.n), 4, true));
    g.setIndex(new BufferAttribute(undo(m.i, 1, 3, new (m.n > 65535 ? Uint32Array : Uint16Array)(m.t)), 1)); return g;
  };
  const W = 171, ground = (x, z) => { // bilinear height
    const u = Math.min(W - 1.001, Math.max(0, (x + 39) * 2)), v = Math.min(211.999, Math.max(0, (z + 70) * 2)), i = u | 0, j = v | 0, a = u - i, b = v - j, h = (q, w) => height[w * W + q];
    return (((h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b) / 255) * 6 - 2;
  };
  return { head, geometry, f32, u16, bytes, ground };
}
