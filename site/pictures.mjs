// Takes every picture the page uses from the same 3D town. `node site/pictures.mjs [stills|bits|card]`
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { openStudio } from './studio.mjs'; import { serve } from './serve.mjs';
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../docs/assets'), only = process.argv[2]; for (const d of ['stills', 'faces', 'trim']) fs.mkdirSync(path.join(out, d), { recursive: true });
/** Pillow writes the WebP; `size` scales down from the render. */
const webp = (buf, file, q, trim) => execFileSync('python3', ['-c', 'import sys,io\nfrom PIL import Image\nim=Image.open(io.BytesIO(sys.stdin.buffer.read()))\nf,q,t=sys.argv[1:4]\nif t:\n b=im.getchannel("A").point(lambda v:255 if v>int(t) else 0).getbbox(); im=im.crop(b); im=im.crop((0,0,im.width+im.width%2,im.height+im.height%2)); print(f.split("/")[-1],im.size)\nim.save(f,"WEBP",quality=int(q),method=6)', path.join(out, file), String(q), trim || ''], { input: buf, maxBuffer: 1 << 28, stdio: ['pipe', 'inherit', 'inherit'] });
const s = await openStudio(1600, 1000);
if (!only || only === 'stills') {
  const caught = (list, on) => s.run(([list, on]) => list.forEach(i => { catches[i].reset(); if (on) { catches[i].state.phase = 'caught'; } }), [list, on]);
  for (const [w, h, tag] of [[1600, 1000, ''], [900, 1600, '-tall']]) { await s.run(([w, h]) => size(w, h), [w, h]);
    for (let k = 0; k < 9; k++) { await caught([0, 1, 2, 3, 4, 5], k >= 7); const at = await s.run(k => (k === 0 ? 0 : k === 8 ? SCREENS : (MARKS[k].from + MARKS[k].to) / 2), k); await s.run(([at, k]) => moment(at, 2, k ? { still: true } : {}), [at, k]); webp(await s.frame(0.98), `stills/${k}${tag}.webp`, 80); } }
}
if (!only || only === 'bits') {
  const cut = async (fn, arg, file, q = 88, trim) => webp(s.bytes(await s.run(fn, arg)), file, q, trim);
  const F = { goblin: ['goblin', { ry: 0.35, t: [0, 0.9, 0.05], p: [0.3, 1.25, 4.4], fov: 21 }], chicken: ['chicken', { ry: 0.6, t: [0.02, 0.66, 0.08], p: [0, 1, 4.2], fov: 15 }], duck: ['duck', { ry: 0.6, t: [0.03, 0.55, 0.08], p: [0, 0.95, 4.2], fov: 14 }], unicorn: ['shiny', { ry: 0.65, t: [0.06, 1.08, 0.16], p: [0, 1.4, 4.6], fov: 17 }], rat: ['rat', { ry: 0.55, t: [0.08, 0.5, 0.14], p: [0, 0.95, 4.4], fov: 14.5 }], dragon: ['dragon', { ry: 0.4, t: [0, 0.94, 0.05], p: [0, 1.25, 4.6], fov: 18 }] };
  for (const [n, [f, o]] of Object.entries(F)) await cut(([f, o]) => portrait(f, 192, o), [f, o], `faces/${n}.webp`);
  await cut(() => meadow(1920, 700, 120, 0.62), null, 'trim/meadow.webp', 82);
  await cut(() => troupe([['hunter', 1.06, 5.1, 0, 1.25, { walk: 1, phase: 0.9 }], ['goblin', 0.62, 3.2, 0.1, 1.3, { walk: 1, phase: 2.1 }], ['chicken', 1, 1.75, -0.05, 1.25, { walk: 1, phase: 0.4, y: 0.1 }], ['duck', 0.92, 0.3, 0.1, 1.3, { walk: 1, phase: 1.7 }], ['shiny', 0.7, -1.35, 0, 1.2, { walk: 1, phase: 2.6, y: 0.06 }], ['rat', 0.95, -3.15, 0.1, 1.25, { walk: 1, phase: 0.8 }], ['dragon', 0.8, -4.95, 0, 1.2, { walk: 1, phase: 1.9, y: 0.12 }]], 1560, 300, { scale: 120, y: 0.92 }), null, 'trim/parade.webp', 88);
  await cut(() => cloudbank(1920, 600, 48, 0.36, [[17, 1.6, -9, 1.9, 3.4, 5], [19, -0.6, -3, 1.8, 3.2, 16], [21, -2.6, 3, 1.7, 2.9, 27], [15, -5, 8, 2.4, 3.4, 31]]), null, 'trim/clouds.webp', 80);
  for (const [n, list, w, h, o] of [['on-guide', [['rat', 1, -0.75, 0, 0.35, { tilt: 0.1 }], ['duck', 1, 0.8, 0.05, -0.3, { y: -0.04 }]], 400, 200, { y: 0.52 }], ['on-satchel', [['goblin', 0.78, 0, 0, 0.3, { tilt: -0.12 }]], 240, 240, { y: 0.66 }], ['on-questions', [['chicken', 1.05, 0, 0, -0.35, { tilt: 0.42 }]], 200, 220, { y: 0.62 }], ['on-status', [['dragon', 0.86, 0, 0, -0.35, { y: 0.1 }]], 300, 240, { y: 0.72 }]]) await cut(([l, w, h, o]) => troupe(l, w, h, { scale: 130, pitch: 0.12, shadow: 0.7, ...o }), [list, w, h, o], `trim/${n}.webp`, 88, '90');
  for (const [n, sc] of [['journal', 98], ['heels', 112], ['trophy', 98], ['trade', 108]]) await cut(([n, sc]) => vignette(n, 600, 380, sc), [n, sc], `trim/${n}.webp`, 88);
  for (const [n, f, ry] of [['cloud-a', 'cloud', 0.3], ['cloud-b', 'cloud2', -0.4]]) await cut(([f, ry]) => cloud(f, 640, 320, 46, ry), [f, ry], `trim/${n}.webp`, 82);
}
await s.close();
if (!only || only === 'card') { // the picture people see when the link is shared
  const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright'), srv = await serve(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto(srv.url + '?scene'); await p.addStyleTag({ content: '.top,.hush,.hint,.go,.skip{display:none!important}.arrive .hello{left:50px;top:40px;width:640px}.arrive .logo{width:600px;margin:14px 0 22px}.kicker{font-size:24px}.line{font-size:44px;max-width:9.5em}' }); await p.waitForSelector('.ready'); await p.evaluate(() => { document.querySelector('#hush').click(); document.fonts.ready; }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(out, '../og.jpg'), type: 'jpeg', quality: 86 }); await b.close(); srv.close();
}
for (const d of ['stills', 'faces', 'trim']) for (const f of fs.readdirSync(path.join(out, d))) console.log(`${d}/${f}`.padEnd(26), (fs.statSync(path.join(out, d, f)).size / 1e3).toFixed(0) + ' KB');
