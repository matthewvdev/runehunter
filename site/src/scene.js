// The 3D half of the page. Loaded after the words and pictures are already on screen.
import * as THREE from 'three';
import { loadTown } from './load.js';
import { createWorld, createLens } from './world.js';
import { createCast } from './cast.js';

export async function createScene(canvas, { low = false, base = 'assets/town/', force = false, onlost } = {}) {
  // Ask for the graphics context first, so an unsupported machine never downloads the town.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !force });
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); onlost?.(); });
  const town = await loadTown(base), world = createWorld(town, { low }), lens = createLens(renderer, { low }), cast = createCast(world), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 900), at = new THREE.Vector3();
  let w = 1, h = 1;
  const api = {
    renderer, world, cast,
    resize(cw, ch, ratio) { w = cw; h = ch; renderer.setPixelRatio(ratio); renderer.setSize(cw, ch, false); lens.size(Math.round(cw * ratio), Math.round(ch * ratio)); },
    draw(fr, catches, { time, still }) {
      world.tick(time); world.mood(fr.dusk); cast.update(fr, catches, { time, still });
      const c = fr.camera; cam.fov = c.f; cam.position.set(...c.p); cam.lookAt(...c.t); cam.setViewOffset(w, h, w * c.x, h * c.y, w, h);
      lens.out.focus.value.set(0.5 + c.y, c.wide ? 0.3 : 0.22, 1); lens.out.expo.value = c.e; lens.out.warm.value = fr.dusk * 0.16; lens.render(world.scene, cam);
    },
    /** Where creature i is on the page, in CSS pixels. */
    spot(i) { cast.spot(i, at).project(cam); return { x: (at.x * 0.5 + 0.5) * w, y: (0.5 - at.y * 0.5) * h, r: Math.max(44, (h * 0.075)) }; },
    warm() { renderer.shadowMap.needsUpdate = true; return renderer.compileAsync(world.scene, cam); },
    dispose() { lens.dispose(); renderer.dispose(); },
  };
  return api;
}
