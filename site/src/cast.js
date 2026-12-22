// Little performances: walking, peeking, throwing, being caught.
import * as THREE from 'three';
import { BEATS, STOPS, clamp, ease, mix } from './journey.js';

const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bridgeTop = (x, z) => (x > 13.6 && x < 30.4 && Math.abs(z + 8.5) < 1.9 ? 0.15 + Math.sin(clamp((x - 14.2) / 15.6) * Math.PI) ** 1.15 * 1.25 : -9);

/** Pose any figure. Every number is relative to its rest pose. */
export function pose(f, { t = 0, walk = 0, phase = 0, nod = 0, turn = 0, tilt = 0, hop = 0, arm = null, squash = 0, seed = 0, graze = 0, flap = 0 } = {}) {
  const q = f.parts, b = Math.sin(t * 2.1 + seed), s = Math.sin(phase) * walk, y = Math.abs(Math.cos(phase)) * walk;
  f.rig.position.y = y * 0.07 + hop; f.rig.scale.set(1 + squash * 0.5 - b * 0.006, 1 - squash + b * 0.012, 1 + squash * 0.5 - b * 0.006); f.rig.rotation.z = Math.sin(phase) * walk * 0.05; f.rig.rotation.x = walk * 0.07;
  if (q.head) { q.head.rotation.set(nod + graze * 0.9 - y * 0.05, turn + Math.sin(t * 0.7 + seed * 2) * 0.09 * (1 - walk), tilt + Math.sin(t * 0.53 + seed) * 0.05); q.head.position.y = q.head.userData.at[1] - graze * 0.16; }
  for (const [n, k] of [['legL', 1], ['legR', -1], ['legBL', -1], ['legBR', 1]]) if (q[n]) q[n].rotation.x = s * k * 0.75;
  if (q.armL) q.armL.rotation.set(-s * 0.7, 0, -0.04 + b * 0.02); if (q.armR) q.armR.rotation.set(arm ?? s * 0.7, 0, 0.04 - b * 0.02);
  const w = flap ? Math.sin(t * 22) * 0.9 * flap : Math.sin(t * 1.9 + seed) * 0.06; if (q.wingL) { q.wingL.rotation.z = w; q.wingR.rotation.z = -w; if (f.name === 'dragon') { q.wingL.rotation.y = 0.25 + Math.sin(t * 2.6) * 0.14; q.wingR.rotation.y = -0.25 - Math.sin(t * 2.6) * 0.14; } }
  if (q.tail) q.tail.rotation.y = Math.sin(t * 2.4 + seed) * 0.28;
}

export function createCast(world) {
  const { figure, single, ground, scene } = world, V = THREE.Vector3, floor = (x, z) => Math.max(ground(x, z) + 0.05, bridgeTop(x, z));
  const put = (f, x, z, ry, y = null) => { f.group.position.set(x, y ?? floor(x, z), z); f.group.rotation.y = ry; };
  const hunter = figure('hunter', 1.06), minis = STOPS.map(s => { const f = figure(s.figure, s.size, s.swim ? 0.001 : 1); return { ...s, f }; });
  // Townsfolk and livestock, full size, so the miniatures read as miniature.
  const extras = [];
  const add = (n, size, x, z, ry, o = {}) => { const f = figure(n, size, n === 'cow' ? 1.35 : 1.1); put(f, x, z, ry); extras.push({ f, x, z, ry, seed: extras.length * 1.7, ...o }); };
  add('goblin', 1.16, 27.9, -20.6, -2.1); add('goblin', 1.1, 24.6, -20.7, 1.9); add('cow', 1.85, 36.4, -45.4, 0.7, { graze: 1 }); add('cow', 1.8, 40.4, -51.4, -1.2, { graze: 1 }); add('cow', 1.7, 33.8, -52.6, 2.2);
  for (const [x, z, r, g] of [[-12.6, -44, 0.6, 1], [-15.4, -47.8, 2.2, 0], [-18.6, -43.6, -0.8, 1], [-11.6, -49.4, 1.7, 1], [-17, -49.8, 0.1, 0]]) add('sheep', 1.45, x, z, r, { graze: g });
  for (const [x, z, r] of [[16.4, -59, 0.8], [18.6, -62.6, -2], [14.4, -65, 2.6]]) add('chicken', 1.05, x, z, r, { peck: 1 });
  add('villager', 1.05, 14.9, 11.6, -1.9); add('villager2', 1.02, -3.6, -28.6, -1.2); add('villager', 1.05, -1.6, -39.8, 0.4, { stroll: [[-4, -44], [-4, -33]], pace: 0.055 }); add('villager2', 1.02, 13, 2, 0, { stroll: [[12.6, -5], [13.2, 10]], pace: 0.045 });
  const orb = single('orb'); scene.add(orb); orb.visible = false;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: glowMap(), color: 0xffa63d, opacity: 0.85 })); orb.add(halo); halo.scale.setScalar(1.5);
  const N = 34, bits = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new V(), S = new V(), C = new THREE.Color(), hand = new V(), from = new V(), aim = new V(); bits.frustumCulled = false; scene.add(bits);
  for (let i = 0; i < N; i++) bits.setColorAt(i, C.set(i % 3 ? 0xffd66b : 0xfff6dc).multiplyScalar(1.9));
  const birds = new THREE.InstancedMesh(birdGeo(), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9fb4bd, emissiveIntensity: 0.6, side: THREE.DoubleSide }), 5); birds.frustumCulled = false; birds.material.onBeforeCompile = s => { s.uniforms.uTime = world.U.uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += abs(position.x) * sin(uTime * 7. + instanceMatrix[3].x * .4) * .75;'); }; scene.add(birds);
  const flies = new THREE.InstancedMesh(birdGeo(0.16), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), 14); flies.frustumCulled = false; flies.material.onBeforeCompile = s => { s.uniforms.uTime = world.U.uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += abs(position.x) * sin(uTime * 19. + instanceMatrix[3].x * 3.) * 1.6;'); }; scene.add(flies); for (let i = 0; i < 14; i++) flies.setColorAt(i, C.set([0xffd24a, 0xfff3e0, 0x8fc6ff, 0xff9c6b][i % 4]));
  const flyAt = [[30, -12], [18, 20], [24, 19], [2, 10], [-3, 5], [-25, 6], [-27, 10], [33, -7], [-14, -42], [16, 18], [-18, -53], [0, -24], [27, -13], [9, -14]];
  let last = 0, faceTo = null, heading = 0;

  function sparkle(x, y, z, k, spread = 1, n = N) { bits.count = n; for (let i = 0; i < n; i++) { const a = i * 2.39996, r = (0.25 + (i % 5) * 0.2) * spread * Math.sqrt(k), s = Math.max(0, (1 - k) * (0.6 + (i % 4) * 0.3)); M.compose(P.set(x + Math.cos(a) * r, y + 0.2 + k * (0.7 + (i % 6) * 0.22) - k * k * 0.9, z + Math.sin(a) * r), Q.setFromEuler(E.set(k * 6 + i, i, k * 4)), S.setScalar(s)); bits.setMatrixAt(i, M); } bits.instanceMatrix.needsUpdate = true; }

  return {
    hunter, minis, extras,
    /** Draw one moment. `catches[i]` is the state of encounter i; `trail` lists who follows at the end. */
    update(fr, catches, { time = 0, still = false } = {}) {
      const h = fr.hunter, dt = clamp(time - last, 0, 0.1); last = time; const active = fr.chapter >= 1 && fr.chapter <= 6 ? fr.chapter - 1 : -1, c = active >= 0 ? catches[active].state : null, mini = active >= 0 ? minis[active] : null, throwing = c && c.phase === 'thrown' ? c.time : null;
      let goal = h.heading; if (!h.walking && mini) goal = Math.atan2(mini.at[0] - h.x, mini.at[1] - h.z); let d = goal - heading; d = Math.atan2(Math.sin(d), Math.cos(d)); heading = still || faceTo === null ? goal : heading + d * (1 - Math.exp(-dt * 9)); faceTo = goal;
      put(hunter, h.x, h.z, heading); const wind = throwing === null ? null : throwing < BEATS.release ? -3.0 * ease(throwing / (BEATS.release * 0.8)) : mix(-3.0, 0.5, ease((throwing - BEATS.release) / 0.16)) * (1 - ease((throwing - 0.8) / 0.5));
      pose(hunter, { t: time, walk: h.walking ? 1 : 0, phase: h.s * 2.5, arm: wind ?? (mini && c.phase === 'ready' ? -0.75 + Math.sin(time * 2) * 0.05 : null) });
      orb.visible = false; bits.visible = false;
      const held = () => { hunter.group.updateMatrixWorld(true); return hunter.parts.armR.localToWorld(hand.set(0.1, -0.56, 0.16)); };
      minis.forEach((m, i) => {
        const st = catches[i].state, on = i === active, close = Math.abs(fr.near - 1 - i) <= 1 || fr.camera.wide > 0; m.f.group.visible = st.phase !== 'caught' && close; if (!m.f.group.visible) return;
        const out = on ? 1 : fr.index === i + 1 || fr.near === i + 1 ? sm(0.42, 0.74, fr.index === i ? fr.leg : 1 - fr.leg) : 0, peek = (1 - out) * (0.5 + 0.5 * Math.sin(time * 1.3 + i)) * 0.4, k = still ? 1 : Math.max(out, peek), x = mix(m.hide[0], m.at[0], k), z = mix(m.hide[1], m.at[1], k), look = Math.atan2(h.x - x, h.z - z);
        const y = m.y !== undefined ? m.y + Math.sin(time * 1.7) * 0.025 : null, p = st.phase === 'thrown' ? st.time : null, gone = p === null ? 0 : sm(BEATS.hit, BEATS.inside, p), pop = p === null && st.tries && st.phase === 'ready' ? 1 : 0;
        put(m.f, x, z, on ? m.face + Math.atan2(Math.sin(look - m.face), Math.cos(look - m.face)) * 0.42 : m.face, y); const alarm = p !== null && p > 0.3 && p < BEATS.hit ? Math.sin(sm(0.3, BEATS.hit, p) * Math.PI) : 0;
        pose(m.f, { t: time, seed: i, hop: alarm * 0.42 + (on && p === null && !still ? Math.max(0, Math.sin(time * 2.4 + i) - 0.86) * 1.5 : 0), squash: alarm * -0.12, tilt: on ? Math.sin(time * 0.9) * 0.12 : 0, walk: out > 0.02 && out < 0.98 ? 1 : 0, phase: k * 14, flap: alarm || (pop ? 0.25 : 0) });
        m.f.group.scale.setScalar(Math.max(0.001, m.size * (1 - gone))); if (gone) m.f.group.position.y += gone * 0.5; m.f.blob.visible = gone < 0.5 && !m.swim;
      });
      if (mini && c.phase === 'ready' && !h.walking) { orb.visible = true; orb.position.copy(held()); orb.scale.setScalar(0.95 + Math.sin(time * 3) * 0.05); halo.material.opacity = 0.55; }
      if (mini && c.phase === 'thrown') {
        const p = c.time, gy = mini.y !== undefined ? mini.y + 0.06 : floor(...mini.at), rest = gy + 0.2; orb.visible = true; aim.set(mini.at[0], gy + 0.55 * mini.size, mini.at[1]);
        if (p < BEATS.release) orb.position.copy(held()); else if (p < BEATS.hit) { const t = (p - BEATS.release) / (BEATS.hit - BEATS.release); from.set(h.x, floor(h.x, h.z) + 1.9, h.z); orb.position.lerpVectors(from, aim, t); orb.position.y += Math.sin(t * Math.PI) * 1.7; } else if (p < BEATS.inside) { orb.position.copy(aim); orb.position.y += sm(BEATS.hit, BEATS.inside, p) * 0.75; } else { const t = clamp((p - BEATS.inside) / (BEATS.land - BEATS.inside)), b = t < 0.55 ? 1 - (t / 0.55) ** 2 : 0.24 * (1 - ((t - 0.775) / 0.225) ** 2); orb.position.set(aim.x, rest + Math.max(0, b) * (aim.y + 0.75 - rest), aim.z); }
        const wob = p > BEATS.land && p < BEATS.click ? Math.sin((p - BEATS.land) * 13) * 0.55 * Math.max(0, Math.sin(((p - BEATS.land) / (BEATS.click - BEATS.land)) * Math.PI * 3)) : 0; orb.rotation.set(p < BEATS.hit ? p * 9 : 0, 0, wob); orb.scale.setScalar(p < BEATS.hit ? 1 : 1.35); halo.material.opacity = p > BEATS.hit && p < BEATS.inside ? 1 : 0.6; halo.material.depthTest = !(p > BEATS.hit && p < BEATS.inside + 0.1); halo.scale.setScalar(p > BEATS.hit && p < BEATS.inside ? 1.5 + 2.6 * Math.sin(sm(BEATS.hit, BEATS.inside, p) * Math.PI) : 1.5);
        if (p >= BEATS.click) { bits.visible = true; sparkle(aim.x, rest, aim.z, (p - BEATS.click) / (BEATS.end - BEATS.click), 1.7); }
      } else if (mini && mini.figure === 'shiny' && c.phase === 'ready') { bits.visible = true; const g = mini.f.group.position; bits.count = 12; for (let i = 0; i < 12; i++) { const k = (time * 0.42 + i / 12) % 1, a = i * 2.4 + time * 0.3; M.compose(P.set(g.x + Math.cos(a) * 0.75, g.y + 0.1 + k * 1.25, g.z + Math.sin(a) * 0.75), Q.setFromEuler(E.set(time + i, i, 0)), S.setScalar(Math.sin(k * Math.PI) * 0.85)); bits.setMatrixAt(i, M); } bits.instanceMatrix.needsUpdate = true; }
      else if (mini && c.phase === 'caught' && active >= 0) { orb.visible = true; orb.position.set(mini.at[0], (mini.y !== undefined ? mini.y + 0.06 : floor(...mini.at)) + 0.2, mini.at[1]); orb.rotation.set(0, 0, 0); orb.scale.setScalar(1.35); halo.material.opacity = 0.5; halo.scale.setScalar(1.5); }
      // The walk home: everyone you caught falls in behind.
      if (fr.near >= 7) { let n = 0; minis.forEach((m, i) => { if (catches[i].state.phase !== 'caught') return; n++; const b = fr.trail(h.s - 1.2 - n * 1.02), g = fr.trail(h.s - 0.95 - n * 1.02), bounce = Math.abs(Math.sin(time * 6 + i * 1.3)); m.f.group.visible = true; m.f.blob.visible = true; m.f.group.scale.setScalar(m.size * 1.12); put(m.f, b[0], b[1], Math.atan2(g[0] - b[0], g[1] - b[1])); pose(m.f, { t: time, seed: i, walk: 1, phase: time * 9 + i, hop: still ? 0 : bounce * 0.2, squash: still ? 0 : (0.5 - bounce) * 0.09 }); }); if (n) { hunter.rig.position.y += 0; if (!h.walking) pose(hunter, { t: time, walk: still ? 0 : 1, phase: time * 8 }); } }
      for (const e of extras) { let { x, z, ry } = e, walk = 0, phase = 0; if (e.stroll) { const u = (time * e.pace + e.seed) % 2, k = u < 1 ? u : 2 - u, [a, b] = e.stroll, l = Math.hypot(b[0] - a[0], b[1] - a[1]); x = mix(a[0], b[0], k); z = mix(a[1], b[1], k); ry = Math.atan2(b[0] - a[0], b[1] - a[1]) + (u < 1 ? 0 : Math.PI); walk = 0.8; phase = u * l * 2.6; put(e.f, x, z, ry); } const pk = e.peck ? Math.max(0, Math.sin(time * 1.4 + e.seed) - 0.3) * Math.abs(Math.sin(time * 9)) : 0; pose(e.f, { t: time, seed: e.seed, walk, phase, graze: e.graze ? 0.55 + Math.sin(time * 0.6 + e.seed) * 0.4 : 0, nod: pk }); }
      for (let i = 0; i < 5; i++) { const a = time * 0.16 + i * 0.42, r = 17 + i * 1.6; M.compose(P.set(-9 + Math.cos(a) * r, 21 + Math.sin(time * 0.5 + i) * 0.8 + i * 0.5, -3 + Math.sin(a) * r), Q.setFromEuler(E.set(0, -a, 0.24)), S.setScalar(1)); birds.setMatrixAt(i, M); } birds.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 14; i++) { const [x, z] = flyAt[i], a = time * 0.6 + i * 2; M.compose(P.set(x + Math.sin(a * 1.3) * 1.5, ground(x, z) + 0.9 + Math.sin(a * 2.3) * 0.35, z + Math.cos(a) * 1.4), Q.setFromEuler(E.set(0, a * 1.7, 0)), S.setScalar(1)); flies.setMatrixAt(i, M); } flies.instanceMatrix.needsUpdate = true;
    },
    /** Where a creature is, for hit-testing. */
    spot(i, out = new V()) { const m = minis[i]; return out.copy(m.f.group.position).add(P.set(0, 0.5 * m.size, 0)); },
  };
}
function glowMap() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.3, 'rgba(255,220,170,.35)'); r.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function birdGeo(s = 0.85) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.35, 0, 0, -0.3, 1, 0.08, -0.12, 0, 0, 0.35, -1, 0.08, -0.12, 0, 0, -0.3].map(v => v * s)), 3)); g.computeVertexNormals(); return g; }
