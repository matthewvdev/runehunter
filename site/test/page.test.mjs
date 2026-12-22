// What the page says and links to, checked against the plugin's own source.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), docs = path.join(root, 'docs'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), html = read('docs/index.html'), css = read('docs/assets/hunt.css');
const text = html.replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

test('every local file the page asks for exists', () => {
  const refs = [...html.matchAll(/(?:src|srcset|href)="(?!https?:|data:|#)([^"]+)"/g)].map(m => m[1]), fromCss = [...css.matchAll(/url\(([^)"']+)\)/g)].map(m => 'assets/' + m[1]);
  for (const f of new Set([...refs, ...fromCss, 'assets/scene.js', 'assets/town/town.bin', 'assets/town/height.bin', 'CNAME', 'discord/index.html', 'og.jpg'])) assert.ok(fs.existsSync(path.join(docs, f)), f);
});
test('links inside the page land somewhere', () => { const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1])); for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), id); assert.equal(ids.size, [...html.matchAll(/ id="/g)].length, 'ids are unique'); });
test('nothing is fetched from anyone else', () => {
  const hosts = new Set([...html.matchAll(/(?:src|srcset)="https?:\/\/([^/"]+)/g)].map(m => m[1])); assert.equal(hosts.size, 0, [...hosts].join()); assert.doesNotMatch(css, /url\(["']?https?:/); assert.doesNotMatch(html + read('docs/assets/hunt.js'), /google-analytics|gtag|plausible|segment\.io|sendBeacon/);
  for (const [, h] of html.matchAll(/href="https?:\/\/([^/"]+)/g)) assert.ok(['runehunter.gg', 'github.com'].includes(h), h);
});
test('creature counts and catch rates match the plugin', () => {
  const tiers = Object.fromEntries([...read('src/main/java/com/runehunter/data/Tier.java').matchAll(/^\t([A-Z]+)\("(\w+)", ([\d.]+),/gm)].map(m => [m[1], { name: m[2], odds: Math.round(m[3] * 100), n: 0 }]));
  for (const [, line] of read('src/main/java/com/runehunter/data/CreatureRoster.java').matchAll(/^\t\tl\.add\(new CreatureDef\((.*)$/gm)) { const t = /\b(COMMON|UNCOMMON|RARE|EPIC|LEGENDARY)\b/.exec(line); if (t) tiers[t[1]].n++; }
  let total = 0; for (const [k, t] of Object.entries(tiers)) { total += t.n; const row = new RegExp(`<li class="${k.toLowerCase()}">.*?</li>`).exec(html)[0]; assert.match(row, new RegExp(`<b>${t.n}</b> creatures`), k); assert.match(row, new RegExp(`--n:${t.odds / 5}"><b>${t.odds}%</b>`), k); }
  assert.equal(total, 87); assert.ok(text.includes(`${total} creatures`)); assert.match(read('src/main/java/com/runehunter/spawn/SpawnManager.java') + read('src/main/java/com/runehunter/RuneHunterConfig.java'), /512/);
});
test('the wording keeps its promises', () => {
  assert.doesNotMatch(html, /[\u2013\u2014]/, 'no long dashes'); assert.match(text, /Not affiliated with or endorsed by Jagex/); assert.match(text, /Nintendo, Game Freak or The Pokémon Company/); assert.match(text, /in testing/); assert.doesNotMatch(text, /available now|install now|download now/i);
});
test('pictures are described or marked as decoration, and sized', () => { for (const [tag] of html.matchAll(/<img [^>]+>/g)) { assert.match(tag, / alt="/, tag); assert.match(tag, /width="[1-9]\d*" height="[1-9]\d*"/, tag); } });
test('it stays light', () => {
  const size = f => fs.statSync(path.join(docs, f)).size; assert.ok(size('assets/town/town.bin') < 1.5e6, 'town'); assert.ok(size('assets/hunt.js') < 16e3, 'page script'); assert.ok(size('assets/hunt.css') < 32e3, 'styles'); assert.ok(size('assets/scene.js') < 7e5, 'scene'); assert.ok(size('assets/stills/0.webp') < 2.6e5, 'first picture');
});
