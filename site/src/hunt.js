// The page: scroll, signs, the tray and the throw. Works with pictures alone; the 3D town joins when it is ready.
import { MARKS, SCREENS, STOPS, along, clamp, createCatch, evaluate } from './journey.js';

const root = document.documentElement, one = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
const hunt = one('#hunt'), stage = one('#stage'), canvas = one('#town'), pages = all('.page'), slots = all('#tray li'), tally = one('#tally'), hush = one('#hush');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), test = /[?&]scene\b/.test(location.search);
const catches = STOPS.map(s => createCatch(s.id === 'dragon' ? 1 : 0));
const GOT = {
  goblin: 'Got it! One small goblin, safe in your journal.', chicken: 'Got it! It never stood a chance.', duck: 'Got it! The orb is a bit damp.',
  unicorn: 'Got it! And it is golden. Nobody will believe you.', rat: 'Got it! Allegedly giant, definitely yours.', dragon: 'Got it! Now nobody can say you imagined it.',
};
let scene = null, live = root.classList.contains('live'), chapter = -2, shown = null, time = 2, last = 0, raf = 0, visible = true, dirty = true, hushed = false, ratio = 1, slow = 0, frames = 0;

// ---- finds -------------------------------------------------------------
const caught = i => catches[i].state.phase === 'caught';
function record(i) {
  const s = STOPS[i], page = pages[i + 1], n = catches.filter((_, k) => caught(k)).length;
  page.dataset.done = ''; const say = one('.say', page); say.classList.remove('loose'); say.textContent = GOT[s.id];
  slots[i].classList.add('got'); const a = one('a', slots[i]); a.setAttribute('aria-label', a.getAttribute('aria-label').replace(/(, found)?$/, ', found'));
  tally.textContent = n === 6 ? 'All 6 found!' : `${n} of 6 found`;
  all('[data-home]').forEach(el => { el.hidden = el.dataset.home !== 'some'; });
  // Keyboard users were on the button that has just gone.
  if (page.contains(document.activeElement) || document.activeElement === document.body) one('.on', page)?.focus({ preventScroll: true });
  dirty = true;
}
function loose(i) {
  const page = pages[i + 1], say = one('.say', page), b = one('.throw', page); say.classList.add('loose'); say.textContent = 'It broke out! Dragons do that.';
  b.disabled = false; one('span', b).textContent = 'Throw another'; if (document.activeElement === document.body) b.focus({ preventScroll: true }); dirty = true;
}
function toss(i) {
  if (!catches[i] || catches[i].state.phase !== 'ready') return;
  const page = pages[i + 1], b = one('.throw', page), animate = scene && !calm.matches && !hushed; catches[i].throwOrb(false); one('.say', page).textContent = ''; b.disabled = true; dirty = true;
  if (!animate) setTimeout(() => settle(i), calm.matches ? 0 : 900);
}
/** Finish a throw at once: the reader moved on, or there is nothing to animate. */
function settle(i) { const st = catches[i].state; if (st.phase !== 'thrown') return; if (st.tries <= (STOPS[i].id === 'dragon' ? 1 : 0)) { st.phase = 'ready'; st.time = 0; loose(i); } else { catches[i].finish(); record(i); } }
pages.forEach((p, k) => one('.throw', p)?.addEventListener('click', () => toss(k - 1)));

// ---- the walk ----------------------------------------------------------
const size = () => ({ w: stage.clientWidth || innerWidth, h: stage.clientHeight || innerHeight }), travel = () => Math.max(1, hunt.offsetHeight - stage.offsetHeight);
const target = () => clamp((scrollY - hunt.offsetTop) / travel()) * SCREENS, middle = k => (k === 0 ? 0 : k === 8 ? MARKS[8].to : (MARKS[k].from + MARKS[k].to) / 2);
let at = 0;
function visit(k, { focus = false, jump = false } = {}) {
  if (!live) { pages[k].scrollIntoView({ behavior: calm.matches || jump ? 'auto' : 'smooth' }); } else scrollTo({ top: hunt.offsetTop + (middle(k) / SCREENS) * travel(), behavior: calm.matches || jump ? 'instant' : 'smooth' });
  if (focus) wanted = k;
}
let wanted = -1; const note = url => { try { history.replaceState(null, '', url); } catch { /* some frames forbid it */ } };
addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a) return; const m = /^#stop-(\d)$/.exec(a.hash);
  if (m) { e.preventDefault(); note(a.hash); visit(+m[1], { focus: true }); }
  else if (a.hash === '#top') { e.preventDefault(); note(location.pathname + location.search); scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }); }
});
// Tabbing onto a sign that is still up in the air brings the walk to it.
pages.forEach((p, k) => p.addEventListener('focusin', () => { if (live && chapter !== k && wanted !== k) visit(k); }));

function open(k) {
  if (k === chapter) return; const left = chapter; chapter = k;
  if (left >= 1 && left <= 6) settle(left - 1);
  pages.forEach((p, i) => p.classList.toggle('open', i === k)); if (k >= 0) pages[k].classList.add('seen');
  slots.forEach((li, i) => { li.classList.toggle('here', i === k - 1); const a = one('a', li); if (i === k - 1) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  if (wanted === k) { wanted = -1; const el = one('.throw:not([disabled])', pages[k]), to = el && el.offsetParent ? el : one('.on, .btn', pages[k]); to?.focus({ preventScroll: true }); }
}

function step(now) {
  raf = 0; if (!live || !visible || document.hidden) return; const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  const goal = target(), flat = calm.matches; at = flat || test ? goal : Math.abs(goal - at) > 3 ? at + (goal - at) * (1 - Math.exp(-dt * 14)) : at + (goal - at) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - at) < 0.0004) at = goal;
  const { w, h } = size(), fr = evaluate(at, { upright: w / h < 0.9, still: flat || !scene }); fr.trail = along;
  const i = fr.index; stage.classList.toggle('moving', at > MARKS[0].to * 0.6); stage.classList.toggle('closing', fr.near === 8 && at > MARKS[8].from - 0.35); root.classList.toggle('moved', at > 0.55);
  open(scene || flat ? fr.chapter : fr.near); void i;
  if (scene) {
    if (!hushed && !flat) time += dt;
    let busy = !hushed && !flat; catches.forEach((c, k) => { if (c.state.phase !== 'thrown') return; busy = true; const r = c.update(flat ? 9 : dt); if (r === 'caught') record(k); else if (r === 'escaped') loose(k); });
    const key = `${at.toFixed(4)}|${w}|${h}|${hushed}`; if (busy || dirty || key !== shown) { scene.draw(fr, catches, { time, still: flat }); shown = key; dirty = false; tune(dt, busy); }
  }
  queue();
}
const queue = () => { if (!raf && live && visible && !document.hidden) raf = requestAnimationFrame(step); };

// ---- keep it smooth: fewer pixels before fewer frames ------------------
function fit() { if (!scene) return; const { w, h } = size(); scene.resize(w, h, ratio); dirty = true; }
function tune(dt, busy) {
  if (!busy || test || dt <= 0 || dt > 0.09) return; frames++; if (frames < 30) return;
  slow = slow * 0.95 + (dt > 0.0235 ? 1 : 0) * 0.05; if (slow > 0.6 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.82); slow = 0; frames = 0; fit(); }
}

// ---- pointing at a creature works as well as the button -----------------
const near = e => { if (!scene || chapter < 1 || chapter > 6 || catches[chapter - 1].state.phase !== 'ready') return false; const s = scene.spot(chapter - 1), b = canvas.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - s.x, e.clientY - b.top - s.y) < s.r; };
let down = null; canvas.addEventListener('pointerdown', e => { down = near(e) ? [e.clientX, e.clientY] : null; }); canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 12) toss(chapter - 1); down = null; });
canvas.addEventListener('pointermove', e => { canvas.style.cursor = near(e) ? 'pointer' : ''; });

hush.addEventListener('click', () => { hushed = !hushed; hush.setAttribute('aria-pressed', String(hushed)); hush.textContent = hushed ? 'Play' : 'Pause'; hush.setAttribute('aria-label', hushed ? 'Play the moving scene' : 'Pause the moving scene'); if (hushed) catches.forEach((_, i) => settle(i)); dirty = true; queue(); });
calm.addEventListener('change', () => { hush.hidden = calm.matches; dirty = true; queue(); }); hush.hidden = calm.matches;

// The bar steps aside while you read down the signs, and returns when you scroll up.
let lastY = scrollY; addEventListener('scroll', () => { const y = scrollY, past = y > hunt.offsetTop + hunt.offsetHeight - 160; if (!past) root.classList.remove('away'); else if (Math.abs(y - lastY) > 6) root.classList.toggle('away', y > lastY); if (Math.abs(y - lastY) > 6 || !past) lastY = y; }, { passive: true });

/** No 3D here: the same walk as nine pictures. */
function pictures() { const k = clamp(chapter, 0, 8); live = false; scene = null; root.classList.remove('live'); root.classList.add('flat', 'moved'); pages.forEach(p => p.classList.remove('open')); if (k) pages[k].scrollIntoView({ behavior: 'instant' }); }

async function begin() {
  hunt.style.setProperty('--screens', SCREENS.toFixed(3));
  if (!live) { root.classList.add('moved'); return; }
  const hash = /^#stop-(\d)$/.exec(location.hash); if (hash) visit(+hash[1], { jump: true }); at = target(); queue();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = performance.now(); queue(); } else root.classList.add('moved'); }).observe(hunt);
  document.addEventListener('visibilitychange', () => { last = performance.now(); queue(); });
  let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { fit(); queue(); }, 60); }).observe(stage);
  const coarse = matchMedia('(pointer: coarse)').matches, low = coarse || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
  try {
    const { createScene } = await import('./scene.js'); ratio = Math.min(devicePixelRatio || 1, low ? 1.5 : 2);
    const s = await createScene(canvas, { low: low && !test, base: new URL('town/', import.meta.url).href, force: test, onlost: pictures });
    { const { w, h } = size(); if (w * h * ratio * ratio > (low ? 1.6e6 : 4.2e6)) ratio = Math.max(0.8, Math.sqrt((low ? 1.6e6 : 4.2e6) / (w * h))); if (test) ratio = 1; s.resize(w, h, ratio); }
    await s.warm(); if (!live) return; scene = s; dirty = true; last = performance.now(); step(last); requestAnimationFrame(() => stage.classList.add('ready')); if (test) window.hunt = { scene, catches, visit, evaluate, along, at: () => at, record, get chapter() { return chapter; } };
  } catch (err) { console.warn('RuneHunter: showing pictures instead of the 3D town.', err); pictures(); }
}
begin();
