// A tiny static server for docs/. `node site/serve.mjs 8080`
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const docs = path.join(path.dirname(fileURLToPath(import.meta.url)), '../docs'), TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', bin: 'application/octet-stream', md: 'text/markdown; charset=utf-8' };
export async function serve(port = 0) {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (u.endsWith('/')) u += 'index.html'; const f = path.normalize(path.join(docs, u)); if (!f.startsWith(docs)) { r.writeHead(403); return r.end(); } try { const b = fs.readFileSync(f); r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404, { 'content-type': 'text/plain' }); r.end('not found'); } });
  await new Promise(r => srv.listen(port, '127.0.0.1', r)); return { url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log((await serve(+(process.argv[2] || 8080))).url);
