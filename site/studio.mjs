// Opens the studio page in a headless browser and hands back a way to call it.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const here = path.dirname(fileURLToPath(import.meta.url)), docs = path.join(here, '../docs');
export async function openStudio(w, h) {
  const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
  const js = (await build({ entryPoints: [path.join(here, 'src/studio.js')], bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
  const srv = http.createServer((q, s) => { const u = new URL(q.url, 'http://x').pathname; if (u === '/') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end('<body style="margin:0"><canvas></canvas><script>' + js.replace(/<\/script/g, '<\\/script') + '</script>'); } try { const b = fs.readFileSync(path.join(docs, u)); s.writeHead(200); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(0); await new Promise(r => srv.on('listening', r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on('console', m => { if (!/GPU stall/.test(m.text())) console.log(m.type(), m.text().slice(0, 1500)); }); page.on('pageerror', e => console.log('page error', e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); console.log(await page.evaluate(([a, b]) => boot(a, b), [w, h]));
  return {
    run: (fn, arg) => page.evaluate(fn, arg), bytes: url => Buffer.from(url.split(',')[1], 'base64'),
    frame: (q = 0.95) => page.evaluate(q => document.querySelector('canvas').toDataURL('image/jpeg', q), q).then(d => Buffer.from(d.split(',')[1], 'base64')),
    close: async () => { await browser.close(); srv.close(); },
  };
}
