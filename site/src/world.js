// The living town: static set, repeated props, water, sky and the lens.
import * as THREE from 'three';

const SUN = new THREE.Color().setRGB(2.05, 1.72, 1.22, THREE.LinearSRGBColorSpace);
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

/** Lambert, but the ambient term is the light we baked. */
function material(kind, U) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: kind === 'cloth' || kind === 'soft' ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 light; varying vec3 vBake; varying vec3 vView; uniform float uTime;`)
      .replace('#include <color_vertex>', `#include <color_vertex>\nvColor.rgb = pow(color.rgb, vec3(2.2));\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= instanceColor.rgb * 1.5;\n#endif\nvBake = light.rgb * light.rgb * 2.4;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${kind === 'leaf' || kind === 'soft' ? `#ifdef USE_INSTANCING\n vec3 ip = vec3(instanceMatrix[3]); float wv = sin(uTime*1.3 + ip.x*.31 + ip.z*.23) + .5*sin(uTime*2.7 + ip.x*.9); float bend = ${kind === 'soft' ? 'position.y*position.y*.16' : 'max(0.,position.y-1.2)*.017'}; transformed.x += wv*bend; transformed.z += wv*bend*.6; ${kind === 'leaf' ? 'transformed.y += .02*sin(uTime*2.1+position.x*2.+position.z*3.+ip.x);' : ''}\n#endif` : kind === 'cloth' ? 'float fy = position.y; transformed.x += sin(fy*1.9+uTime*2.3+position.z*1.4)*.075; transformed.z += sin(fy*1.6+uTime*1.9+position.x*1.2)*.075;' : ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvView = -mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBake; varying vec3 vView; uniform vec3 uFill;`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\nirradiance = vBake * PI * uFill;`)
      .replace('#include <opaque_fragment>', `${kind === 'glow' ? 'outgoingLight = diffuseColor.rgb * uGlow;' : kind === 'orb' ? 'float lit = max(0., dot(normal, normalize(vec3(.45,.75,.5)))); outgoingLight = diffuseColor.rgb * diffuseColor.rgb * (.95 + lit * .8) + vec3(1.,.86,.6) * pow(lit, 24.) * .8;' : `float rim = pow(1. - clamp(dot(normalize(vView), normal), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * vBake * rim * ${kind === 'leaf' ? '.3' : '.26'};${kind === 'leaf' || kind === 'soft' ? ' outgoingLight += diffuseColor.rgb * vec3(.2,.23,.05) * max(0., dot(-normal, directionalLights[0].direction)*.5+.5) * vBake;' : ''}`}\n#include <opaque_fragment>`);
    if (kind === 'glow') s.fragmentShader = s.fragmentShader.replace('uniform vec3 uFill;', 'uniform vec3 uFill; uniform float uGlow;');
  };
  m.customProgramCacheKey = () => 'rh-' + kind; return m;
}

function waterMaterial(U) {
  const m = new THREE.MeshLambertMaterial({ transparent: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aux; varying vec3 vA; varying vec3 vW; uniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aux; vW = position; if (aux.z > -9.) transformed.y += sin(position.x*.9+uTime*1.3)*.022 + sin(position.z*1.2+uTime*1.1)*.02;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vA; varying vec3 vW; uniform float uTime; ${NOISE}`).replace('#include <color_fragment>', `
      float d = vA.z; vec3 deep = vec3(.02,.16,.27), mid = vec3(.045,.32,.42), pale = vec3(.2,.6,.6), foam = vec3(.93,.98,.95); vec3 c; float a = 1.;
      if (d < -9.) {
        if (d > -19.) { // falling water
          float t = -10. - d, lane = vA.x * 9., s = vA.y * 1.1 - uTime * 3.4 * sign(vA.y - 40.); float n = vn(vec2(lane, s * .55)) * .6 + vn(vec2(lane * 2.3, s * 1.3)) * .4;
          c = mix(mid * 1.2, foam, smoothstep(.42, .72, n) * .85 + smoothstep(.12, 0., t) * .4 + t * .5); a = (1. - smoothstep(.45, 1., t + n * .12)) * smoothstep(1.02, .9, abs(vA.x));
        } else if (d > -25.) { float r = length(vec2(vA.x)); float n = vn(vW.xz * 3.4 + uTime * .7); c = mix(vec3(.28,.68,.74), foam, smoothstep(.62, .8, n) * .7); }
        else { float edge = d + 30.; float n = vn(vW.xz * .8 + uTime * .12); c = mix(vec3(.13,.27,.17), vec3(.22,.38,.2), n); c = mix(c, vec3(.42,.56,.3), smoothstep(.7, .86, vn(vW.xz * 2.2 - uTime * .1)) * .5); a = .94; }
      } else {
        float w = vn(vec2(vA.x * 3.2, vA.y * .55 - uTime * .55)), w2 = vn(vec2(vA.x * 7., vA.y * 1.3 - uTime * .9));
        c = mix(pale, mid, smoothstep(0., .9, d)); c = mix(c, deep, smoothstep(.8, 2.5, d) * .72);
        c = mix(c, pale * 1.05, smoothstep(.6, .78, w * .65 + w2 * .35) * .5); // long lazy streaks
        float shore = d - .13 - .17 * sin(vA.y * 1.4 + uTime * .8) - .22 * (w2 - .5); c = mix(c, foam, smoothstep(.1, .0, shore) * .8); float ring = abs(d - .82 - .12 * sin(vA.y * .9 - uTime * .9) - .2 * (w - .5)); c = mix(c, foam, smoothstep(.065, .02, ring) * .42);
        c += vec3(1.,.93,.75) * smoothstep(.93, .985, vn(vW.xz * 5.5 + vec2(uTime * .5, -uTime * .35)) * .55 + vn(vW.xz * 9. - uTime * .4) * .5) * 1.4;
      }
      diffuseColor = vec4(c, a);`).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nirradiance = vec3(.62,.68,.72) * PI;');
  };
  m.customProgramCacheKey = () => 'rh-water'; return m;
}

/** Cut a big mesh into neighbourhoods that share its corners, so the camera skips what it cannot see. */
function neighbourhoods(g, cell = 22) {
  const p = g.attributes.position.array, ix = g.index.array, bins = new Map(), key = (x, z) => Math.floor((x + 60) / cell) * 64 + Math.floor((z + 80) / cell);
  for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, k = key(p[a], p[a + 2]); let b = bins.get(k); if (!b) bins.set(k, (b = [])); b.push(ix[t], ix[t + 1], ix[t + 2]); }
  return [...bins.values()].map(list => { const q = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(); for (const n of ['position', 'normal', 'color', 'light']) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(new (p.length / 3 > 65535 ? Uint32Array : Uint16Array)(list), 1)); for (const i of list) box.expandByPoint(v.fromArray(p, i * 3)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return q; });
}

export const SKY = { top: new THREE.Color(0x4aa3dd), mid: new THREE.Color(0x9ad4ec), low: new THREE.Color(0xc9ebec), warm: new THREE.Color(0xffe0a8) };

export function createWorld(town, { low = false } = {}) {
  const { head, geometry, f32, u16, bytes } = town, scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);
  const U = { uTime: { value: 0 }, uGlow: { value: 1.75 }, uFill: { value: new THREE.Color().setRGB(1.08, 1.11, 1.18, THREE.LinearSRGBColorSpace) } }, mats = Object.fromEntries(['solid', 'leaf', 'soft', 'glow', 'cloth', 'orb'].map(k => [k, material(k, U)]));
  const add = (g, mat, name, cast = true) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); return m; };
  for (const s of head.statics) { const g = geometry(s); for (const q of s.n > 4000 ? neighbourhoods(g) : [g]) add(q, mats[s.mat], s.name, s.mat !== 'glow' && s.name !== 'paths' && s.name !== 'cliff'); }
  const kits = head.kits.map(k => ({ ...k, parts: k.parts.map(p => ({ mat: p.mat, geo: geometry(p) })) })), byName = Object.fromEntries(kits.map(k => [k.name, k]));
  const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3(), tint = new THREE.Color(), soft = new Set(['grass', 'reeds', 'daisy', 'poppy', 'bell', 'wheat']);
  let sails = null;
  for (const it of head.inst) {
    const kit = kits[it.kit], F = f32(it.f), B = bytes(it.b); if (kit.name === 'sails') { sails = [F[0], F[2], F[3]]; continue; }
    const all = low && soft.has(kit.name) && kit.name !== 'wheat' ? Math.ceil(it.n * 0.55) : it.n, zones = new Map(); // crowds are split up by place, for the same reason
    for (let i = 0; i < all; i++) { const k = it.n < 24 ? 0 : Math.floor((F[i * 6] + 60) / 30) * 16 + Math.floor((F[i * 6 + 2] + 80) / 30); zones.get(k)?.push(i) ?? zones.set(k, [i]); }
    for (const list of zones.values()) for (const p of kit.parts) {
      const mesh = new THREE.InstancedMesh(p.geo, soft.has(kit.name) ? mats.soft : mats[p.mat], list.length);
      list.forEach((i, n) => { const q = F.subarray(i * 6, i * 6 + 6); M.compose(pos.set(q[0], q[1], q[2]), Qn.setFromAxisAngle(up, q[3]), scl.set(q[4], q[5], q[4])); mesh.setMatrixAt(n, M); mesh.setColorAt(n, tint.setRGB(B[i * 3] / 255, B[i * 3 + 1] / 255, B[i * 3 + 2] / 255, THREE.LinearSRGBColorSpace)); });
      mesh.castShadow = !['grass', 'pebble', 'flag', 'lily', 'daisy', 'poppy', 'bell'].includes(kit.name); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = kit.name; root.add(mesh);
    }
  }
  const single = name => { const g = new THREE.Group(); for (const p of byName[name].parts) { const m = new THREE.Mesh(p.geo, mats[name === 'orb' && p.mat === 'glow' ? 'orb' : p.mat]); m.receiveShadow = name !== 'orb'; g.add(m); } return g; };
  const mill = single('sails'); { const [x, z, r] = sails, y = town.ground(x, z) + 8.75; mill.position.set(x + Math.sin(r) * 3.4, y, z + Math.cos(r) * 3.4); mill.rotation.y = r; mill.children.forEach(c => (c.castShadow = true)); root.add(mill); }
  // Water
  const wg = new THREE.BufferGeometry(), wp = f32(head.water.p), wn = new Float32Array(wp.length); for (let i = 1; i < wn.length; i += 3) wn[i] = 1;
  wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('normal', new THREE.BufferAttribute(wn, 3)); wg.setAttribute('aux', new THREE.BufferAttribute(f32(head.water.a), 3)); wg.setIndex(new THREE.BufferAttribute(u16(head.water.i), 1));
  const water = add(wg, waterMaterial(U), 'water', false); water.material.side = THREE.DoubleSide;
  // Sun: one shadow map, drawn once
  const sun = new THREE.DirectionalLight(SUN, Math.PI), dir = new THREE.Vector3(...head.sun); sun.position.copy(dir).multiplyScalar(120).add(new THREE.Vector3(3, 0, -17)); sun.target.position.set(3, 0, -17); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -66, right: 66, top: 52, bottom: -52, near: 20, far: 230 }); sun.shadow.mapSize.set(low ? 2048 : 4096, low ? 2048 : 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = low ? 1.5 : 2.4; scene.add(sun, sun.target);
  // Sky and clouds
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: SKY.top }, mid: { value: SKY.mid }, low: { value: SKY.low }, warm: { value: SKY.warm }, dir: { value: dir } }, vertexShader: 'varying vec3 v; void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v; uniform vec3 top,mid,low,warm,dir; void main(){vec3 d=normalize(v);float h=d.y;vec3 c=mix(mid,top,smoothstep(.0,.55,h));c=mix(c,low,smoothstep(.08,-.35,h));c=mix(c,mix(low,mid,.55),smoothstep(-.35,-.95,h));float g=max(0.,dot(normalize(vec3(d.x,d.y*.6,d.z)),normalize(vec3(dir.x,.12,dir.z))));c+=warm*(pow(g,5.)*.34)*smoothstep(-.7,.1,h);gl_FragColor=vec4(c*1.55,1.);}' })); sky.renderOrder = -10; scene.add(sky);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xbfd6e2, emissiveIntensity: 0.62, transparent: true, opacity: 0.96 }), clouds = [];
  { const spots = [[-74, -11, 24, 2.2], [-60, -18, -30, 2.7], [66, -15, 30, 2.4], [74, -12, -30, 2.3], [20, -21, 58, 2.6], [-30, -23, 50, 2.4], [52, -24, -82, 3], [-22, -20, -96, 3.2], [-84, 9, -62, 1.8], [84, 13, -72, 1.6], [-64, 17, 6, 1.1], [34, 21, -112, 1.9], [-46, 20, -104, 1.6], [92, -26, 6, 3], [-96, -26, -6, 3], [0, -30, 20, 3.2]];
    spots.forEach(([x, y, z, s], i) => { const m = new THREE.Mesh(byName[i % 3 === 1 ? 'cloud2' : 'cloud'].parts[0].geo, cloudMat); m.position.set(x, y, z); m.scale.setScalar(s * (i % 3 === 1 ? 1.3 : 1)); m.rotation.y = i * 1.3; m.userData = { x, w: 0.24 + (i % 5) * 0.06, i }; scene.add(m); clouds.push(m); }); }
  // Chimney smoke
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xcfd8d8, emissiveIntensity: 0.55 }), head.smoke.length * 7); puffs.frustumCulled = false; puffs.renderOrder = 3; scene.add(puffs);
  scene.fog = new THREE.Fog(0xd3e8ea, 170, 420);
  const actors = Object.fromEntries(head.actors.map(a => [a.name, a.parts.map(p => ({ ...p, geo: geometry(p) }))]));
  const blobMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; void main(){float d=dot(u,u);gl_FragColor=vec4(.10,.12,.05,.5*(1.-smoothstep(.05,1.,d)));}' }), blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  /** Assemble a posable figure. */
  const figure = (name, size = 1, shadow = 1) => {
    const g = new THREE.Group(), rig = new THREE.Group(), parts = {}; g.add(rig); g.name = name;
    for (const p of actors[name]) { const j = new THREE.Group(); j.position.fromArray(p.at); j.userData.at = p.at; const m = new THREE.Mesh(p.geo, mats.solid); m.receiveShadow = false; j.add(m); (p.parent ? parts[p.parent] : rig).add(j); parts[p.id] = j; }
    const b = new THREE.Mesh(blobGeo, blobMat); b.scale.set(1.15 * shadow, 1, 1.15 * shadow); b.position.y = 0.05; g.add(b); g.scale.setScalar(size); scene.add(g); return { group: g, rig, parts, blob: b, size, name };
  };
  const pt = new THREE.Vector3(), E = new THREE.Euler(), day = { sun: SUN.clone(), top: SKY.top.clone(), mid: SKY.mid.clone(), low: SKY.low.clone(), fog: scene.fog.color.clone(), cloud: new THREE.Color(0xbfd6e2) }, lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace), eve = { sun: lin(2.35, 1.2, 0.52), top: new THREE.Color(0x3b6fb8), mid: new THREE.Color(0xffc48c), low: new THREE.Color(0x9c8ec6), fog: new THREE.Color(0xd9b3c0), cloud: new THREE.Color(0xd79a9c), fill: lin(0.66, 0.62, 0.98) }, white = lin(1.08, 1.11, 1.18), su = sky.material.uniforms;
  return {
    /** 0 is mid-morning, 1 is the hour before sunset. */
    mood(k) { sun.color.lerpColors(day.sun, eve.sun, k); U.uFill.value.lerpColors(white, eve.fill, k); U.uGlow.value = 1.75 + k * 1.9; su.top.value.lerpColors(day.top, eve.top, k); su.mid.value.lerpColors(day.mid, eve.mid, k); su.low.value.lerpColors(day.low, eve.low, k); scene.fog.color.lerpColors(day.fog, eve.fog, k); cloudMat.emissive.lerpColors(day.cloud, eve.cloud, k); },
    scene, root, sun, mats, U, water, mill, figure, single, ground: town.ground, sky, cloudMat, clouds,
    tick(time) {
      U.uTime.value = time; mill.rotation.z = -time * 0.42; for (const c of clouds) { c.position.x = c.userData.x + Math.sin(time * 0.035 * c.userData.w * 4 + c.userData.i) * 5; }
      let k = 0; for (const [, x, y, z] of head.smoke) for (let i = 0; i < 7; i++) { const t = (time * 0.13 + i / 7 + x * 0.1) % 1, s = 0.13 + t * 0.5; M.compose(pt.set(x - t * t * 2.6 + Math.sin(time * 0.7 + i) * 0.12, y + t * 4.6, z - t * t * 1.4), Qn.setFromEuler(E.set(i, t * 2, 0)), scl.setScalar(s * Math.min(1, t * 9) * (1 - Math.max(0, t - 0.4) / 0.6))); puffs.setMatrixAt(k++, M); } puffs.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Renders through a soft miniature lens: tilt-shift, a little bloom, warm grade. */
export function createLens(renderer, { low = false } = {}) {
  const type = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, opt = { type, depthBuffer: false };
  const full = new THREE.WebGLRenderTarget(4, 4, { type, samples: low ? 2 : 4 }), a = new THREE.WebGLRenderTarget(4, 4, opt), b = new THREE.WebGLRenderTarget(4, 4, opt), c = new THREE.WebGLRenderTarget(4, 4, opt), d = new THREE.WebGLRenderTarget(4, 4, opt);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const quad = new THREE.Mesh(geo), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  const vs = 'varying vec2 u; void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mk = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: `varying vec2 u; ${f}`, depthTest: false, depthWrite: false });
  const blur = mk({ t: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 0 } }, 'uniform sampler2D t; uniform vec2 s; uniform float k; void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)*.09);vec3 q=texture2D(t,u+s*float(i)).rgb;q=min(q,vec3(6.));c+=mix(q,max(q-.95,0.)*q,k)*g;w+=g;}gl_FragColor=vec4(c/w,1.);}');
  const out = mk({ t: { value: null }, b: { value: null }, g: { value: null }, focus: { value: new THREE.Vector3(0.5, 0.2, 1) }, expo: { value: 1 }, vig: { value: 0.26 }, warm: { value: 0 } }, `uniform sampler2D t,b,g; uniform vec3 focus; uniform float expo,vig,warm;
    vec3 film(vec3 c){ float x=min(c.r,min(c.g,c.b)), o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.74) return c; float d=.26, n=1.-d*d/(p+d-.74); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
    void main(){ float f=smoothstep(focus.y,focus.y+.5,abs(u.y-focus.x))*focus.z; vec3 s=texture2D(t,u).rgb, q=texture2D(b,u).rgb; vec3 c=mix(s,q,f); c+=texture2D(g,u).rgb*.62; c*=expo;
      c=mix(c,c*vec3(1.16,.97,.78),warm); c=clamp(film(c*.66),0.,1.); c=mix(c,c*c*(3.-2.*c),.22);
      float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.02); vec2 v=u-.5; c*=1.-vig*smoothstep(.16,.85,dot(v,v)*1.9); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }`);
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
  return {
    out: out.uniforms, size(w, h) { full.setSize(w, h); const q = low ? 4 : 3; for (const r of [a, b]) r.setSize(Math.ceil(w / q), Math.ceil(h / q)); for (const r of [c, d]) r.setSize(Math.ceil(w / 6), Math.ceil(h / 6)); },
    render(scene, camera) {
      renderer.setRenderTarget(full); renderer.render(scene, camera); const u = blur.uniforms, go = (src, dst, x, y, k) => { u.t.value = src.texture; u.s.value.set(x / dst.width, y / dst.height); u.k.value = k; pass(blur, dst); };
      go(full, a, 0.62, 0, 0); go(a, b, 0, 0.62, 0); go(full, c, 1, 0, 1); go(c, d, 0, 1.2, 0); out.uniforms.t.value = full.texture; out.uniforms.b.value = b.texture; out.uniforms.g.value = d.texture; pass(out, null);
    },
    dispose() { for (const r of [full, a, b, c, d]) r.dispose(); },
  };
}
