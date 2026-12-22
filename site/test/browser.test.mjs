// The page in a real browser: pictures, 3D, keyboard, phone, no script.
import test, { after, before } from 'node:test'; import assert from 'node:assert/strict'; import { serve } from '../serve.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright'); let srv, browser;
before(async () => { srv = await serve(); browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }); });
after(async () => { await browser?.close(); srv?.close(); });
async function open(query = '', opt = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opt }), page = await ctx.newPage(), errors = [], outside = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(e.message)); page.on('request', r => { const h = new URL(r.url()); if (/^http/.test(h.protocol) && h.hostname !== '127.0.0.1') outside.push(r.url()); }); page.on('response', r => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(srv.url + query); return { page, errors, outside, done: async () => { assert.deepEqual(errors, []); assert.deepEqual(outside, [], 'no third-party requests'); await ctx.close(); } };
}
const wide = page => page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, innerWidth]);

test('pictures only: the whole walk works without WebGL', async () => {
  const { page, done } = await open('?pictures'); assert.match(await page.evaluate(() => document.documentElement.className), /flat/); assert.equal(await page.locator('.board:visible').count(), 7);
  for (const [i, id] of ['goblin', 'chicken', 'duck', 'unicorn', 'rat', 'dragon'].entries()) { const p = page.locator(`[data-stop="${id}"]`), b = p.locator('.throw'); await b.click(); if (id === 'dragon') { await p.locator('.say.loose', { hasText: 'broke out' }).waitFor(); assert.equal(await page.locator('#tally').textContent(), '5 of 6 found'); await b.click(); } await p.locator('.say:not(.loose)', { hasText: 'Got it!' }).waitFor(); assert.equal(await page.locator('#tray li.got').count(), i + 1); assert.equal(await b.isVisible(), false); }
  assert.equal(await page.locator('#tally').textContent(), 'All 6 found!'); await done();
});
test('without JavaScript everything can still be read', async () => {
  const { page, done } = await open('', { javaScriptEnabled: false }); assert.equal(await page.locator('.board:visible').count(), 7); assert.equal(await page.locator('.throw:visible').count(), 0); assert.equal(await page.locator('.tray:visible').count(), 0); assert.ok(await page.locator('h1:visible, .hello:visible').count()); assert.ok(await page.getByText('Will this get me banned?').isVisible()); await done();
});
test('nothing spills sideways, on any screen', async () => {
  for (const [w, h] of [[320, 568], [390, 664], [768, 1024], [844, 390], [1024, 768], [2200, 1100]]) for (const q of ['?pictures', '']) { const { page, done } = await open(q, { viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 }); const [sw, cw, iw] = await wide(page); assert.ok(sw <= cw && iw === w, `${w}x${h} ${q}: ${sw} in ${cw}, window ${iw}`); await done(); }
});
test('signs fit their screens', async () => {
  for (const [w, h] of [[320, 568], [360, 640], [390, 664], [768, 1024], [844, 390], [1024, 600], [1280, 800]]) { const { page, done } = await open('?pictures', { viewport: { width: w, height: h } }); const bad = await page.evaluate(() => [...document.querySelectorAll('.board')].flatMap(b => { const p = b.closest('.page').getBoundingClientRect(), r = b.getBoundingClientRect(), over = b.scrollHeight - b.clientHeight; const clear = innerHeight < 540 ? 8 : 100; return r.top - p.top < 44 || r.bottom > p.bottom - clear || r.left < 0 || r.right > innerWidth || over > 1 ? [`${b.querySelector('h2').textContent} top ${Math.round(r.top - p.top)} bottom ${Math.round(p.bottom - r.bottom)} over ${over}`] : []; })); assert.deepEqual(bad, [], `${w}x${h}`); await done(); }
});
test('3D, by keyboard, with motion reduced', { timeout: 240000 }, async () => {
  const { page, done } = await open('?scene', { reducedMotion: 'reduce', viewport: { width: 900, height: 600 } }); await page.waitForSelector('.ready', { timeout: 90000 }); assert.equal(await page.locator('#hush').isVisible(), false);
  await page.getByRole('link', { name: 'Start the hunt' }).focus(); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.querySelector('.page.open')?.dataset.page === '1' && document.activeElement.matches('[data-page="1"] .throw')); await page.keyboard.press('Enter');
  await page.locator('[data-page="1"] .say', { hasText: 'Got it!' }).waitFor(); assert.equal(await page.evaluate(() => document.activeElement.className), 'on', 'focus moves to the way on'); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.querySelector('.page.open')?.dataset.page === '2');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForFunction(() => document.querySelector('.page.open')?.contains(document.activeElement), null, { timeout: 20000 }); assert.equal(await page.locator('#tally').textContent(), '1 of 6 found'); await done();
});
test('3D that fails to load falls back to the pictures', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 } }), page = await ctx.newPage(); await page.route('**/town.bin', r => r.abort()); await page.goto(srv.url + '?scene'); await page.waitForFunction(() => document.documentElement.classList.contains('flat'), null, { timeout: 60000 }); assert.equal(await page.locator('.board:visible').count(), 7); await ctx.close();
});
