// 3D 도구함: 재질, 하늘, 떠 있는 섬, 나무와 풀, 빛 조각, 캐릭터. 모든 모양은 코드로 만든다
import * as T from './vendor/three.js';
export { T };
export const clock = { value: 0 }; // 바람과 물결이 함께 쓰는 시계
export const peek = { value: new T.Vector4(0, 0, 0, 0) }; // 모찌의 화면 위치(x, y), 거리, 반지름
export const C = h => new T.Color(h);
const V = (x, y, z) => new T.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); }
export function rand(seed) { let a = seed * 2654435761 >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 말랑한 점토 재질: 가장자리에 빛 테두리, 잎에는 바람
export function clay(color, o = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: o.rough ?? .78, metalness: o.metal ?? 0, vertexColors: !!o.vertex, emissive: o.glow ?? 0, emissiveIntensity: o.power ?? 1, transparent: !!o.alpha, opacity: o.alpha ?? 1, side: o.double ? T.DoubleSide : 0, map: o.map ?? null, envMapIntensity: o.env ?? 1 });
  const see = !!o.see, rim = C(o.rim ?? '#ffffff'), k = o.rimPower ?? .28, wind = o.wind ?? 0;
  m.userData = { rim: o.rim ?? '#ffffff', rimK: k };
  m.onBeforeCompile = s => {
    s.uniforms.uRim = { value: rim }; s.uniforms.uK = { value: k }; s.uniforms.uTime = clock;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uK;').replace('#include <opaque_fragment>', 'float rimv = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6); outgoingLight += uRim * rimv * uK;\n#include <opaque_fragment>');
    if (see) { s.uniforms.uPeek = peek; s.fragmentShader = s.fragmentShader.replace('uniform float uK;', 'uniform float uK; uniform vec4 uPeek;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uPeek.w > 0. && vViewPosition.z < uPeek.z - 1.2) { float pk = distance(gl_FragCoord.xy, uPeek.xy) / uPeek.w; if (pk < 1. && fract(sin(dot(floor(gl_FragCoord.xy / 2.), vec2(12.99, 78.23))) * 43758.5) > (pk - .6) * 2.6) discard; }'); }
    if (wind) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
 vec3 wp = instanceMatrix[3].xyz;
#else
 vec3 wp = modelMatrix[3].xyz;
#endif
 float sway = sin(uTime * 1.6 + wp.x * .35 + wp.z * .28 + position.y * .6) * ${wind.toFixed(3)} * max(0., position.y); transformed.x += sway; transformed.z += sway * .5;`);
  };
  m.customProgramCacheKey = () => `clay${wind}${see}`;
  return m;
}
// 움직이지 않는 부품들을 한 덩어리로 합쳐 그리는 횟수를 줄인다
export function fuse(G) {
  const list = G.children.filter(o => o.isMesh && !o.isInstancedMesh && o.visible && !o.material.transparent && !o.material.map && !o.children.length && !o.userData.keep); if (list.length < 2) return G; const sets = new Map(), q = new T.Color(), w = new T.Color();
  for (const o of list) { const m = o.material, k = `${m.isMeshBasicMaterial ? 'b' : ''}${m.emissive?.getHex() && m.emissiveIntensity > .3 ? m.emissive.getHex() : ''}${m.metalness > .3}${m.roughness < .3}${m.side}${o.castShadow}`; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); }
  for (const s of sets.values()) { if (s.length < 2) continue; const m = s[0].material, gs = s.map(o => { o.updateMatrix(); let g = o.geometry.clone(); g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, old = o.material.vertexColors && g.attributes.color, c = new Float32Array(n * 3); q.copy(o.material.color); if (o.material.emissive && o.material.emissiveIntensity <= .3) q.add(w.copy(o.material.emissive).multiplyScalar(o.material.emissiveIntensity * .5)); for (let i = 0; i < n; i++) { c[i * 3] = q.r * (old ? old.getX(i) : 1); c[i * 3 + 1] = q.g * (old ? old.getY(i) : 1); c[i * 3 + 2] = q.b * (old ? old.getZ(i) : 1); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g.applyMatrix4(o.matrix); });
    const mat = m.isMeshBasicMaterial ? new T.MeshBasicMaterial({ vertexColors: true }) : clay('#ffffff', { vertex: true, rough: m.roughness, metal: m.metalness, glow: m.emissiveIntensity > .3 ? m.emissive : 0, power: m.emissiveIntensity, env: m.envMapIntensity, double: m.side === T.DoubleSide, rim: m.userData.rim, rimPower: m.userData.rimK }), o = new T.Mesh(T.mergeVertices(T.mergeGeometries(gs), 1e-4), mat); o.castShadow = s[0].castShadow; o.receiveShadow = true; G.remove(...s); G.add(o); }
  return G;
}
export const mesh = (g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; return o; };
const ball = (r = 1, a = 24, b = 16) => new T.SphereGeometry(r, a, b);
// 울퉁불퉁한 덩어리에 위는 밝고 아래는 어두운 색을 입힌다
export function lump(r, detail, bump, seed, lo, hi) {
  const g = T.mergeVertices(new T.IcosahedronGeometry(r, detail).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, col = [], a = C(lo), b = C(hi), q = new T.Color();
  for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), n = 1 + (noise(v.x * 2.4 / r + seed, v.y * 2.4 / r + v.z * 2.1 / r) - .5) * bump; v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); q.copy(a).lerp(b, smooth(-.7, .9, v.y / r)); col.push(q.r, q.g, q.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
export const paint = (g, hex, top) => { const p = g.attributes.position, a = C(hex), b = C(top ?? hex), q = new T.Color(), c = []; g.computeBoundingBox(); const { min, max } = g.boundingBox; for (let i = 0; i < p.count; i++) { q.copy(a).lerp(b, clamp((p.getY(i) - min.y) / (max.y - min.y || 1))); c.push(q.r, q.g, q.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
const bare = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
export const join = list => T.mergeGeometries(list.map(bare));
const at = (g, x, y, z) => g.translate(x, y, z);

// 분위기: 하늘 위/아래, 해, 안개, 풀과 길, 나뭇잎
export const MOOD = {
  meadow: { top: '#3f8fe8', mid: '#9fdcff', low: '#fff0d9', sun: '#fff2cf', power: 3.1, sky: '#cfe9ff', ground: '#b5d68a', fog: '#cfeaf7', grass: ['#5fb34a', '#8fd45c', '#c6ec7c'], path: '#e2b878', rock: ['#a98467', '#7a5a4e'], leaf: [['#e86b98', '#ffc4d8'], ['#4d9f4a', '#b2e06a'], ['#f08fb2', '#ffdbe6']], trunk: '#8a5f45', flower: ['#ffffff', '#ffd84d', '#ff8fb5', '#b79bff'], mote: '#ffd3e2', stars: 0, height: .62 },
  forest: { top: '#1c2a68', mid: '#5a57b5', low: '#ffb39a', sun: '#ffc6a0', power: 2.3, sky: '#c3c8ff', ground: '#5f9a88', fog: '#8a7cc0', grass: ['#2c7a68', '#46ab7c', '#97e8a4'], path: '#a994c4', rock: ['#6d5a86', '#443a63'], leaf: [['#1f6e6a', '#5fd0a4'], ['#3b4f9e', '#8fa9ff'], ['#7a4aa8', '#e0a0ff']], trunk: '#5b4468', flower: ['#8ff7ff', '#ffb8f0', '#fff7a8'], mote: '#b8ff9a', stars: .5, height: .22 },
  snow: { top: '#3c6fc9', mid: '#a9d4ff', low: '#ffe3ee', sun: '#fff0e0', power: 2.8, sky: '#dcecff', ground: '#c3d5f0', fog: '#d9e8fa', grass: ['#c9dcf2', '#eaf3ff', '#ffffff'], path: '#b9cbe8', rock: ['#8fa3c4', '#5d6f99'], leaf: [['#3b7f86', '#f2fbff'], ['#4a6fa8', '#ffffff'], ['#5b9aa0', '#eafcff']], trunk: '#7a6470', flower: ['#9fd6ff', '#ffffff', '#c9b8ff'], mote: '#ffffff', stars: 0, height: .4 },
  sunset: { top: '#5a3f9a', mid: '#ff8f7a', low: '#ffe08f', sun: '#ffb878', power: 3, sky: '#ffc9b0', ground: '#d9a05e', fog: '#ffb58f', grass: ['#c98a45', '#eebb62', '#ffe39a'], path: '#fff0c4', rock: ['#b5654a', '#7d3f45'], leaf: [['#d9572f', '#ffc04d'], ['#b83a5a', '#ff9a7a'], ['#e08a2a', '#ffe680']], trunk: '#7a4636', flower: ['#ff6f7d', '#ffffff', '#ffe04d'], mote: '#ffe9a8', stars: .15, height: .16 },
  night: { top: '#0b1040', mid: '#33308f', low: '#c77ddb', sun: '#bcc8ff', power: 2.5, sky: '#c0bcff', ground: '#7a6fc0', fog: '#4d3f9c', grass: ['#4a52a8', '#6f7bd6', '#b5c8ff'], path: '#d9c9ff', rock: ['#5b4a9a', '#332a66'], leaf: [['#4b46b5', '#a8c0ff'], ['#8a3fa8', '#ffb0f5'], ['#2f7fb5', '#9ff3ff']], trunk: '#54407d', flower: ['#fff3a0', '#9ff3ff', '#ffb8f0'], mote: '#fff3b0', stars: 1, height: .5 },
};
MOOD.shore = { ...MOOD.sunset, grass: ['#dfae72', '#f3cd92', '#ffe6b4'], path: '#fff3d4', rock: ['#c89468', '#8a5f58'], leaf: [['#2f7f5a', '#9fd06a'], ['#3a8f6a', '#b8dc78'], ['#2a7060', '#8fc878']], trunk: '#9a6a48', flower: ['#ff8fa0', '#ffffff', '#ffd0a0'], prop: 'palm', lawn: .16, sea: ['#3f8fb0', '#ff9f88'], height: .1 }; // 바다에 닿은 모래섬
Object.assign(MOOD, {
  candy: { top: '#6fb2ff', mid: '#ffc9e6', low: '#fff2dc', sun: '#fff1d8', power: 3, sky: '#ffe6f4', ground: '#c9e8c0', fog: '#ffdcec', grass: ['#7ed3a0', '#a4e8b8', '#d6ffdc'], path: '#fff3f7', rock: ['#d99a8a', '#a86a78'], leaf: [['#f27fae', '#ffd3e6'], ['#6cc9a0', '#d2ffd8'], ['#b48cf0', '#ecdcff']], trunk: '#c98a5a', flower: ['#ffffff', '#ffe066', '#ff8fb5'], mote: '#ffffff', stars: 0, height: .6 },
  sea: { top: '#1f8fe8', mid: '#8fe0ff', low: '#fff6dc', sun: '#fff3cf', power: 3.2, sky: '#d6f3ff', ground: '#f0d9a0', fog: '#c4ecf8', grass: ['#e9c67c', '#f8dfa0', '#fff3cc'], path: '#ffffff', rock: ['#d9b37a', '#a8845a'], leaf: [['#2f9a5a', '#a8ea7a'], ['#3aa878', '#c8f58a'], ['#4aae5a', '#d8f08a']], trunk: '#a8743f', flower: ['#ffffff', '#ff8f6b', '#ffd84d'], mote: '#ffffff', stars: 0, height: .7 },
  autumn: { top: '#4f8fd8', mid: '#ffd9a0', low: '#fff0cf', sun: '#ffdca8', power: 3.1, sky: '#ffe8c8', ground: '#d9b06a', fog: '#ffe2ba', grass: ['#c99a45', '#e6bd62', '#ffe08a'], path: '#f7ead6', rock: ['#a87a55', '#74503f'], leaf: [['#d9502a', '#ffb04d'], ['#e8a020', '#ffe880'], ['#b83f3f', '#ff9a6a']], trunk: '#7a5232', flower: ['#ffffff', '#ff7f5f', '#ffd84d'], mote: '#ffcf80', stars: 0, height: .34 },
});
// 두 번째 이야기의 다섯 곳. prop: 나무 대신 세우는 것, lawn: 풀의 양
Object.assign(MOOD, {
  maple: { top: '#3a4fa8', mid: '#e89ac0', low: '#ffd9a0', sun: '#ffcf98', power: 2.9, sky: '#ffdcd8', ground: '#c98a5e', fog: '#e8b0b8', grass: ['#b5753a', '#dfa048', '#ffd070'], path: '#f7e0c8', rock: ['#9a6a5a', '#5f4050'], leaf: [['#d23f2e', '#ff9a3c'], ['#e87a1f', '#ffd860'], ['#b52f4a', '#ff7f6a']], trunk: '#6f4436', flower: ['#ffffff', '#ffd84d', '#ff9ac0'], mote: '#ff9a4d', stars: .35, height: .22 },
  desert: { top: '#2f7fd8', mid: '#ffdc9a', low: '#fff3cf', sun: '#fff0c0', power: 3.4, sky: '#fff0d0', ground: '#e8c078', fog: '#ffe4b0', grass: ['#dfae5a', '#f3cb78', '#ffe6a8'], path: '#fff2d0', rock: ['#d08f5a', '#8f5a45'], leaf: [['#3f9a5a', '#b8e07a'], ['#4fae6a', '#d8f08a'], ['#e8a050', '#ffe08a']], trunk: '#a8743f', flower: ['#ff7fb0', '#ffffff', '#ffd84d'], mote: '#fff0b0', stars: 0, height: .7, prop: 'cactus', lawn: .3 },
  crystal: { top: '#120a3a', mid: '#3a2f90', low: '#4fd0d8', sun: '#b8f0ff', power: 2.5, sky: '#a8d8ff', ground: '#5a5ab8', fog: '#34308a', grass: ['#6f86cc', '#93aee6', '#c8e6ff'], path: '#e6efff', rock: ['#5a4f98', '#2f2560'], leaf: [['#4f7fe8', '#c8f4ff'], ['#9a5ae0', '#f0c8ff'], ['#2fa8b0', '#c0fff0']], trunk: '#4a3f80', flower: ['#8ff7ff', '#ffb8f0', '#ffffff'], mote: '#a8f4ff', stars: .8, height: .5, prop: 'gem', lawn: .5 },
  clock: { top: '#2f3f98', mid: '#a8a8f0', low: '#ffe0c8', sun: '#ffe4c0', power: 2.9, sky: '#e8e4ff', ground: '#b8b0d8', fog: '#c0b8ec', grass: ['#7fae9a', '#a0ceb0', '#dcf4d0'], path: '#f0dcc0', rock: ['#a88f98', '#6f5a78'], leaf: [['#6fa88f', '#d0f0c8'], ['#9a8ad0', '#e4dcff'], ['#e0a070', '#ffe4b8']], trunk: '#8a6a5a', flower: ['#ffe27a', '#ffffff', '#b8c8ff'], mote: '#fff0c0', stars: .4, height: .3, prop: 'gear' },
  shadow: { top: '#0a0620', mid: '#3f2470', low: '#c05aa8', sun: '#d8c0ff', power: 2.6, sky: '#b8a0f0', ground: '#6a4fa0', fog: '#3a2468', grass: ['#6a58a8', '#8c78cc', '#c4b0f4'], path: '#e4d8f8', rock: ['#4f3f7a', '#241a45'], leaf: [['#4a3580', '#9a78e0'], ['#7a3080', '#e080d0'], ['#3a4590', '#90b0ff']], trunk: '#3a2a50', flower: ['#ffe27a', '#d0a0ff', '#ff90d0'], mote: '#ffe08a', stars: 1, height: .5, prop: 'bare', lawn: .6 },
});
export function sky(m) {
  const sun = V(-.45, m.height, -.75).normalize();
  const mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C(m.top) }, b: { value: C(m.mid) }, c: { value: C(m.low) }, sc: { value: C(m.sun) }, sun: { value: sun }, st: { value: m.stars }, t: clock },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .9999; }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,c,sc,sun; uniform float st,t;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 q = normalize(d); float y = q.y; vec3 k = mix(c, b, smoothstep(-.12, .22, y)); k = mix(k, a, smoothstep(.15, .85, y));
 float s = max(0., dot(q, sun)); k += sc * (pow(s, 5.) * .22 + pow(s, 40.) * .4 + smoothstep(.9975, .9985, s) * 1.2);
 if (st > 0. && y > 0.) { vec3 g = q * 70.; vec3 id = floor(g); float r = h(id); float dd = length(fract(g) - .5); k += st * smoothstep(.1, .8, y + .25) * step(.965, r) * smoothstep(.32, .0, dd) * (.6 + .4 * sin(t * 2. + r * 900.)); k += st * vec3(.55,.4,.9) * .35 * pow(n(q.xz * 3. + y * 2. + 3.), 2.) * smoothstep(.5, .0, abs(y - .45 - q.x * .5)); }
 if (y > -.05) { vec2 p = q.xz / (y + .16) * 1.1 + t * .008; float w = n(p) * .55 + n(p * 2.3) * .3 + n(p * 5.) * .15; k = mix(k, mix(c, vec3(1.), .55), smoothstep(.55, .85, w) * .6 * smoothstep(-.02, .2, y) * (1. - st * .75)); }
 gl_FragColor = vec4(k, 1.);
#include <colorspace_fragment>
}` });
  const o = new T.Mesh(ball(1, 32, 20), mat); o.scale.setScalar(380); o.frustumCulled = false; o.renderOrder = -1; o.userData.sun = sun; return o;
}
// 무대: 화가(renderer), 하늘, 빛
// 같은 곳도 시간에 따라 빛이 다르다
const LIGHT = { dream: { top: '#24103c', mid: '#7a4a9c', low: '#ffb0c8', sun: '#ffe0f0', sky: '#e8c0f4', fog: '#75487f', stars: .7, height: .5, dim: .92 }, blue: { top: '#0e1f58', mid: '#3f70b8', low: '#b4d8f4', sun: '#d4e6ff', sky: '#a4c8ff', fog: '#7aa4d4', stars: .85, height: .4, dim: .82 }, deep: { top: '#04081a', mid: '#0f2c46', low: '#2c6f78', sun: '#9fe0e8', sky: '#7fb8d0', fog: '#123448', stars: .55, height: .55, dim: .7 }, predawn: { top: '#12173c', mid: '#565a96', low: '#e0a08a', sun: '#c4c8f4', sky: '#8a90d0', fog: '#75709c', stars: .7, height: .3, dim: .55 }, dust: { top: '#7a5236', mid: '#c98f56', low: '#ecc88a', sun: '#ffd9a0', sky: '#e8c090', fog: '#cf9a60', stars: 0, height: .5, dim: .72 }, eclipse: { top: '#05040f', mid: '#1c1440', low: '#5a2c58', sun: '#a8a0e8', sky: '#6a64b0', fog: '#241a46', stars: 1, height: .4, dim: .5 }, dawn: { top: '#5a86d8', mid: '#ffc9c0', low: '#fff0c8', sun: '#ffdcb0', fog: '#f3d8d8', height: .2, dim: .92, stars: .1 }, dusk: { top: '#4a3f98', mid: '#ff9a86', low: '#ffd79a', sun: '#ffb27a', sky: '#ffc8b8', fog: '#e8a098', stars: .35, height: .15, dim: .95 }, night: { top: '#0b1040', mid: '#2f3a94', low: '#8a6ac0', sun: '#b4c4ff', sky: '#a4b0ff', fog: '#3a4090', stars: 1, height: .5, dim: .78 }, storm: { top: '#232b4a', mid: '#5a6890', low: '#a0a8c0', sun: '#c8d4f0', sky: '#b8c4e0', fog: '#66719a', stars: 0, height: .4, dim: .72 }, still: { top: '#c25a6a', mid: '#ff9f7a', low: '#ffe9a8', sun: '#ffc890', fog: '#ffb898', stars: 0, height: .1, dim: 1 } };
export function stage(canvas, mood, old, light) {
  const l = LIGHT[light], m = l ? { ...MOOD[mood], ...l, power: MOOD[mood].power * l.dim } : MOOD[mood], r = old ?? new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .86;
  const scene = new T.Scene(), dome = sky(m), cam = new T.PerspectiveCamera(42, 1, .1, 800); scene.add(dome); scene.fog = new T.Fog(m.fog, 34, 150);
  const pm = new T.PMREMGenerator(r), es = new T.Scene(); es.add(sky({ ...m, stars: 0 })); let env = pm.fromScene(es, .04, 1, 1000); scene.environment = env.texture; scene.environmentIntensity = .42; pm.dispose();
  // 다른 앱에 다녀와 그래픽이 끊겼다 돌아오면 빛을 다시 만든다
  canvas.addEventListener('webglcontextrestored', () => { const p = new T.PMREMGenerator(r); env = p.fromScene(es, .04, 1, 1000); scene.environment = env.texture; p.dispose(); sun.shadow.map?.dispose(); sun.shadow.map = null; });
  const hemi = new T.HemisphereLight(m.sky, m.ground, .95), sun = new T.DirectionalLight(m.sun, m.power); scene.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 19, bottom: -17, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .09; sun.shadow.radius = 4;
  const st = { r, scene, cam, sun, hemi, dome, m, scale: Math.min(devicePixelRatio || 1, 2), slow: 0, frames: 0, wide: 1,
    look(x, y, z) { sun.target.position.set(x, y, z); sun.position.set(x - 14, y + 26, z + 10); dome.position.copy(cam.position); },
    size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setPixelRatio(st.scale); r.setSize(w, h, false); cam.aspect = w / h; cam.fov = Math.max(36, Math.min(64, 2 * Math.atan(.29 * st.wide / cam.aspect) * 180 / Math.PI)); cam.updateProjectionMatrix(); },
    // 폰이 버거워하면 화질을 조금씩 낮춘다
    pace(dt) { if (++st.frames < 40) return; st.slow = st.slow * .95 + dt * .05; if (st.slow > .027 && st.scale > .8) { st.scale = Math.max(.8, st.scale - .25); st.slow = 0; st.frames = 0; st.size(); } else if (st.slow > .034 && sun.castShadow && st.scale <= .8) { sun.castShadow = false; st.slow = 0; st.frames = 0; } },
    draw() { r.render(scene, cam); },
    dispose() { // 모든 무대가 함께 쓰는 빛 표(dfgLUT)도 놓아 줘야 닫은 화면이 메모리에 남지 않는다
      scene.traverse(o => { o.geometry?.dispose(); for (const q of [o.material].flat()) if (q) { r.properties.get(q).uniforms?.dfgLUT?.value?.dispose(); q.map?.dispose(); q.dispose(); } }); env.dispose(); r.dispose(); r.forceContextLoss(); canvas.remove(); } };
  st.size(); return st;
}

// 떠 있는 섬. blobs: [x, z, 반지름]을 부드럽게 이어 붙인 모양, route: 길
export function shape(blobs) { return (x, z) => { let s = 0; for (const [a, b, r] of blobs) s += Math.exp((r - Math.hypot(x - a, z - b)) * .55); return Math.log(s) / .55 + (noise(x * .35 + 9, z * .35) - .5) * 1.6; }; }
export const pathDist = (route, x, z) => { let d = 1e9; for (let i = 1; i < route.length; i++) { const [a, b] = route[i - 1], [c, e] = route[i], u = c - a, v = e - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1)); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };
export function ground(blobs, route, seed = 1, flat = []) {
  const f = shape(blobs), hill = (x, z) => (noise(x * .11 + seed * 7, z * .11) - .5) * 2.6 + (noise(x * .3, z * .3 + seed) - .5) * .5;
  return { f, y: (x, z) => hill(x, z) * smooth(1, 5, pathDist(route, x, z)) * smooth(0, 5, f(x, z)) * flat.reduce((k, [a, b, r]) => k * smooth(r * .7, r * 1.2, Math.hypot(x - a, z - b)), 1) };
}
export function island(m, blobs, route, land, depth = 1) {
  const G = new T.Group(), step = .75, pad = 3, xs = blobs.flatMap(b => [b[0] - b[2], b[0] + b[2]]), zs = blobs.flatMap(b => [b[1] - b[2], b[1] + b[2]]), x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
  const nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step), W = 1024, H = Math.min(2048, Math.round(W * (z1 - z0) / (x1 - x0)));
  // 바닥 그림: 풀 얼룩, 길, 조약돌
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), rnd = rand(5), px = x => (x - x0) / (x1 - x0) * W, pz = z => (z - z0) / (z1 - z0) * H, k = W / (x1 - x0);
  c.fillStyle = m.grass[1]; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { const x = rnd() * W, y = rnd() * H, r = (1 + rnd() * 4) * k, g = c.createRadialGradient(x, y, 0, x, y, r), col = m.grass[i % 3]; g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  const line = (w, col) => { c.strokeStyle = col; c.lineWidth = w * k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); route.forEach(([x, z], i) => { if (!i) c.moveTo(px(x), pz(z)); else { const [a, b] = route[i - 1]; c.quadraticCurveTo(px((a + x) / 2 + (z - b) * .08), pz((b + z) / 2), px(x), pz(z)); } }); c.stroke(); };
  c.filter = `blur(${k * .22}px)`; line(3.7, m.grass[0]); line(3.1, m.path); c.filter = `blur(${k * .4}px)`; line(1.5, '#ffffff66'); c.filter = 'none';
  for (let i = 0; i < 700; i++) { const j = 1 + Math.floor(rnd() * (route.length - 1)), t = rnd(), [a, b] = route[j - 1], [d, e] = route[j], x = mix(a, d, t) + (rnd() - .5) * 3, z = mix(b, e, t) + (rnd() - .5) * 3; c.fillStyle = i % 2 ? '#ffffff55' : '#7a5a4e22'; c.beginPath(); c.ellipse(px(x), pz(z), k * (.06 + rnd() * .16), k * (.05 + rnd() * .1), rnd() * 3, 0, 7); c.fill(); }
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; tex.flipY = false;
  const top = [], uv = [], bot = [], bc = [], idx = [], ok = [], hi = C(m.rock[0]), lo = C(m.rock[1]), q = new T.Color(), lip = -.9;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    let x = x0 + i * step, z = z0 + j * step, d = land.f(x, z); const near = d > lip - 1.1;
    if (d < lip && near) for (let n = 0; n < 3; n++) { const e = .2, gx = (land.f(x + e, z) - land.f(x - e, z)) / (2 * e), gz = (land.f(x, z + e) - land.f(x, z - e)) / (2 * e), l = gx * gx + gz * gz || 1; x += gx * (lip - d) / l; z += gz * (lip - d) / l; d = land.f(x, z); }
    ok.push(near); const y = land.y(x, z) - (d < .5 ? (.5 - d) ** 2 * .42 : 0); top.push(x, y, z); uv.push((x - x0) / (x1 - x0), (z - z0) / (z1 - z0));
    const deep = Math.max(0, d - lip), n = noise(x * .45, z * .45), y2 = y - .02 - (deep ** .8 * 1.25 + smooth(0, 1.4, deep) * (1.1 + n * 2.4)) * depth; bot.push(x, y2, z); q.copy(hi).lerp(lo, clamp((y - y2) / 9 + n * .3)); bc.push(q.r, q.g, q.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; if (ok[a] && ok[b] && ok[d] && ok[e]) idx.push(a, d, b, b, d, e); }
  const mk = (p, id) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); return g; };
  const g1 = mk(top, idx); g1.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g1.computeVertexNormals();
  const back = []; for (let i = 0; i < idx.length; i += 3) back.push(idx[i], idx[i + 2], idx[i + 1]); const g2 = mk(bot, back); g2.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); g2.computeVertexNormals();
  const t1 = new T.Mesh(g1, clay('#ffffff', { map: tex, rough: .95, rim: m.grass[2], rimPower: .12, env: .7 })); t1.receiveShadow = true; const t2 = new T.Mesh(g2, clay('#ffffff', { vertex: true, rough: 1, rimPower: .1 })); G.add(t1, t2); return G;
}
// 넓은 섬은 앞뒤로 나누어, 화면 밖 구역을 건너뛰게 한다
export function strips(geo, mat, spots, o) { const G = new T.Group(), by = new Map(); for (const s of spots) { const k = Math.floor(s[2] / 14); if (!by.has(k)) by.set(k, []); by.get(k).push(s); } for (const l of by.values()) G.add(scatter(geo, mat, l, o)); return G; }
// 같은 모양을 여러 곳에 한 번에 그린다. spots: [x, y, z, 크기, 돌림, 세로배율?]
export function scatter(geo, mat, spots, { shadow = true, colors, flat: o0 = false } = {}) {
  const o = new T.InstancedMesh(geo, mat, spots.length), d = new T.Object3D(); spots.forEach(([x, y, z, s = 1, a = 0, t = 1], i) => { d.position.set(x, y, z); d.rotation.set(0, a, 0); d.scale.set(s, s * t, s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (colors) o.setColorAt(i, C(colors[i % colors.length])); });
  o.castShadow = shadow; o.receiveShadow = !o0; o.computeBoundingSphere(); return o;
}
export const GEO = {
  tree(lo, hi, trunk, seed = 1, fine = 3) { const L = [[0, 2.7, 0, 1.25], [.85, 2.25, .25, .85], [-.8, 2.35, -.1, .9], [.15, 2.2, -.8, .85], [-.1, 2.15, .8, .8], [.1, 3.5, .05, .8]]; const tr = paint(new T.CylinderGeometry(.17, .34, 2, 9, 3), '#ffffff', '#ffffff'); paint(tr, trunk, trunk); return join([at(tr, 0, 1, 0), ...L.map(([x, y, z, r], i) => { const g = lump(r, fine, .42, seed + i * 3, lo, hi); const c = g.attributes.color, p = g.attributes.position, a = C(lo), b = C(hi), q = new T.Color(); for (let k = 0; k < p.count; k++) { q.copy(a).lerp(b, smooth(1.5, 4.1, p.getY(k) + y)); c.setXYZ(k, q.r, q.g, q.b); } return at(g, x, y, z); })]); },
  pine(lo, hi, trunk) { return join([at(paint(new T.CylinderGeometry(.14, .26, 1, 8), trunk), 0, .5, 0), ...[[1.25, 1.5, 1.4], [1, 1.35, 2.3], [.7, 1.2, 3.1]].map(([r, h, y]) => at(paint(new T.ConeGeometry(r, h, 14, 3), lo, hi), 0, y, 0))]); },
  mushroom(cap, dot) { const g = [at(paint(new T.CylinderGeometry(.2, .3, 1, 12), '#d9cdb8', '#fff8ea'), 0, .5, 0), at(paint(new T.SphereGeometry(.8, 24, 12, 0, 7, 0, 1.65), cap, cap).scale(1, .75, 1), 0, .85, 0)]; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .5 : 0, y = Math.sqrt(Math.max(0, 1 - (r / .8) ** 2)) * .6; g.push(at(paint(new T.SphereGeometry(i ? .1 : .14, 8, 6), dot).scale(1, .5, 1), Math.cos(a) * r, .86 + y, Math.sin(a) * r)); } return join(g); },
  rock(lo, hi, seed) { return lump(.7, 2, .75, seed, lo, hi).scale(1, .75, 1); },
  bush(lo, hi, seed) { return join([[0, .4, 0, .62], [.55, .3, .1, .45], [-.5, .32, -.05, .48], [.05, .32, .45, .42]].map(([x, y, z, r], i) => at(lump(r, 2, .35, seed + i, lo, hi), x, y, z))); },
  crystal(lo, hi) { return join([[0, 0, 0, 1.6, 0], [.35, 0, .1, 1, .35], [-.32, 0, .05, 1.1, -.3], [.05, 0, -.3, .8, .1]].map(([x, , z, h, a]) => at(paint(new T.CylinderGeometry(.02, .2, h, 6), lo, hi).translate(0, h / 2, 0).rotateZ(-a), x, 0, z))); },
  grass(lo, hi) { const g = []; for (let i = 0; i < 5; i++) { const b = new T.BufferGeometry(), a = i * 1.26, h = .32 + (i % 3) * .1, w = .045, lean = .13; b.setAttribute('position', new T.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * .6, h * .55, lean * .35, w, 0, 0, w * .6, h * .55, lean * .35, -w * .6, h * .55, lean * .35, -w * .6, h * .55, lean * .35, w * .6, h * .55, lean * .35, 0, h, lean], 3)); b.setAttribute('normal', new T.Float32BufferAttribute(Array(9).fill([0, 1, .15]).flat(), 3)); b.rotateY(a).translate(Math.cos(a) * .09, 0, Math.sin(a) * .09); paint(b, lo, hi); g.push(b); } return T.mergeGeometries(g); },
  flower() { const g = [paint(new T.CylinderGeometry(.018, .022, .4, 5), '#4f9a45').translate(0, .2, 0)]; for (let i = 0; i < 5; i++) { const a = i * 1.257; g.push(at(paint(new T.SphereGeometry(.085, 6, 4), '#ffffff').scale(1, .45, 1), Math.cos(a) * .09, .42, Math.sin(a) * .09)); } return join(g); },
  palm(lo, hi, trunk, seed = 1) { const tr = new T.CylinderGeometry(.13, .27, 3.6, 9, 8), p = tr.attributes.position, lean = .5 + seed % 3 * .22; for (let i = 0; i < p.count; i++) { const y = (p.getY(i) + 1.8) / 3.6; p.setX(i, p.getX(i) * (1 + (Math.round(y * 8) % 2) * .14) + y * y * lean); } const L = [at(paint(tr, trunk, trunk), 0, 1.8, 0)]; for (let i = 0; i < 9; i++) { const g = new T.SphereGeometry(1, 12, 6).scale(1.3, .09, .34).translate(1.2, 0, 0), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k); q.setY(k, q.getY(k) + .32 * x - .26 * x * x - Math.abs(q.getZ(k)) * .35); } g.rotateY(i * .7 + (i % 2) * .12); L.push(at(paint(g, lo, hi), lean, 3.6 + (i % 2) * .1, 0)); } for (let i = 0; i < 3; i++) L.push(at(paint(new T.SphereGeometry(.17, 10, 8), '#7a4a30', '#a87048'), lean + Math.cos(i * 2.1) * .2, 3.42, Math.sin(i * 2.1) * .2)); const o = join(L); o.computeVertexNormals(); return o; },
  cactus(lo, hi) { const l = [at(paint(new T.CapsuleGeometry(.45, 2, 6, 14), lo, hi), 0, 1.35, 0), at(paint(new T.SphereGeometry(.2, 10, 8), '#ff6fa8', '#ffc0d8').scale(1, .6, 1), 0, 2.85, 0)]; for (const s of [-1, 1]) l.push(at(paint(new T.CapsuleGeometry(.24, .6, 5, 10).rotateZ(Math.PI / 2), lo, hi), s * .7, s > 0 ? 1.5 : 1.1, 0), at(paint(new T.CapsuleGeometry(.24, .75, 5, 10), lo, hi), s * 1.1, s > 0 ? 1.95 : 1.5, 0)); return join(l); },
  gear(lo, hi) { const l = [at(paint(new T.CylinderGeometry(.13, .2, 2.4, 10), '#8a6a4a', '#c9a070'), 0, 1.2, 0)]; for (const [y, r, z] of [[2.7, .95, 0], [1.5, .55, .22]]) { l.push(at(paint(new T.CylinderGeometry(r, r, .2, 24).rotateX(Math.PI / 2), lo, hi), r < .6 ? .45 : 0, y, z)); for (let i = 0; i < 10; i++) { const a = i * .6283; l.push(at(paint(new T.BoxGeometry(r * .3, r * .3, .2).rotateZ(a), lo, hi), (r < .6 ? .45 : 0) + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08, z)); } l.push(at(paint(new T.SphereGeometry(r * .28, 10, 8), '#fff3d0'), r < .6 ? .45 : 0, y, z + .1)); } return join(l); },
  bare(lo, hi, trunk) { const c = (p, r) => paint(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => V(...q))), 12, r, 7), trunk, lo), l = [c([[0, -.2, 0], [.25, 1.1, 0], [-.15, 2.2, .1], [.2, 3.2, 0]], .22)]; for (let i = 0; i < 5; i++) { const a = i * 1.35, y = 1.3 + i * .4, x = Math.cos(a), z = Math.sin(a); l.push(c([[0, y, 0], [x * .7, y + .35, z * .7], [x * 1.25, y + 1, z * 1.25], [x * 1.1, y + 1.4, z * 1.1]], .09), at(paint(new T.OctahedronGeometry(.17), '#ffd060', '#fff3b0'), x * 1.25, y + .75, z * 1.25)); } return join(l); },
  heart: () => paint(new T.SphereGeometry(.06, 8, 6), '#ffc928').translate(0, .45, 0),
  cloud(seed = 1) { const g = []; for (let i = 0; i < 9; i++) g.push(at(lump(1 + noise(i * 3.1, seed) * 1.1, 2, .2, i + seed, '#dfe9ff', '#ffffff').scale(1, .72, 1), (i - 4) * .95, noise(i, seed * 2) * .8 - Math.abs(i - 4) * .16, (noise(seed, i * 5) - .5) * 1.8)); return join(g); },
  house(wall, roof) { return join([at(paint(new T.CylinderGeometry(1.25, 1.4, 1.7, 20), '#f3dfc2', wall), 0, .85, 0), at(paint(new T.SphereGeometry(1.95, 28, 14, 0, 7, 0, 1.6), roof, roof).scale(1, .92, 1), 0, 1.55, 0), at(paint(new T.TorusGeometry(1.88, .13, 8, 32), '#fff3df').rotateX(Math.PI / 2), 0, 1.58, 0), at(paint(new T.CylinderGeometry(.42, .42, .16, 18), '#8a5f45').rotateX(Math.PI / 2), 0, .62, 1.33), at(paint(new T.BoxGeometry(.84, .62, .16), '#8a5f45'), 0, .31, 1.33), at(paint(new T.SphereGeometry(.06, 8, 6), '#ffd84d'), .24, .55, 1.44), ...[-.72, .72].map(x => at(paint(new T.SphereGeometry(.24, 14, 10), '#ffe9a0').scale(1, 1, .4), x, 1.05, 1.12)), at(paint(new T.CylinderGeometry(.2, .24, .9, 12), '#e8c9a5'), .95, 3, -.2), ...[[0, 1.1, 1.35], [-1.1, .8, .8], [1.05, .9, .95], [.2, 1.6, .3], [-.8, 1.2, -.9]].map(([x, y, z], i) => at(paint(new T.SphereGeometry(.24 + (i % 2) * .08, 12, 8), '#fff8ea').scale(1, .4, 1), x * 1.05, 1.62 + y, z * .92))]); },
  star(r = 1, d = .35) { const pts = [], v = [], id = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * .52 : r; pts.push([Math.cos(a) * q, Math.sin(a) * q]); } for (let i = 0; i < 10; i++) { const [a, b] = pts[i], [c, e] = pts[(i + 1) % 10]; v.push(0, 0, d, a, b, 0, c, e, 0, 0, 0, -d, c, e, 0, a, b, 0); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; },
};
let dotTex = null;
export function softDot() { if (dotTex) return dotTex; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffffffaa'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return dotTex = new T.CanvasTexture(cv); }
export const glow = (color, size, alpha = .7) => { const o = new T.Sprite(new T.SpriteMaterial({ map: softDot(), color, transparent: true, opacity: alpha, blending: T.AdditiveBlending, depthWrite: false, fog: false })); o.scale.setScalar(size); return o; };
// 떠다니는 빛 조각이나 꽃잎
export function motes(n, color, box, size = .16, rise = .25) {
  const p = [], s = []; for (let i = 0; i < n; i++) { p.push((Math.random() - .5) * box[0], Math.random() * box[1], (Math.random() - .5) * box[2]); s.push(Math.random()); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('seed', new T.Float32BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: clock, col: { value: C(color) }, map: { value: softDot() }, size: { value: size }, h: { value: box[1] }, up: { value: rise }, px: { value: 900 } }, vertexShader: 'attribute float seed; uniform float t,size,h,up,px; varying float a; void main(){ vec3 p = position; p.y = mod(p.y + t * up * (.5 + seed), h); p.x += sin(t * .7 + seed * 40.) * .9; p.z += cos(t * .5 + seed * 30.) * .7; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; a = (.45 + .55 * sin(t * 2.2 + seed * 60.)) * smoothstep(0., .8, p.y) * smoothstep(h, h * .7, p.y); gl_PointSize = size * px * (.6 + seed) / -q.z; }', fragmentShader: 'uniform sampler2D map; uniform vec3 col; varying float a; void main(){ gl_FragColor = vec4(col, texture2D(map, gl_PointCoord).a * a); }' });
  const o = new T.Points(g, m); o.frustumCulled = false; return o;
}
// 섬을 꾸민다: 나무, 풀, 꽃, 바위, 구름, 떠다니는 빛. rich: 풀의 양
export function dress(st, { blobs, route, land, seed = 1, clear = [], open = [], rich = 1, trees = 30, back = true }) {
  const m = st.m, r = rand(seed * 31 + 7), G = new T.Group(), xs = blobs.map(b => [b[0], b[2]]), zs = blobs.map(b => [b[1], b[2]]), x0 = Math.min(...xs.map(q => q[0] - q[1])), x1 = Math.max(...xs.map(q => q[0] + q[1])), z0 = Math.min(...zs.map(q => q[0] - q[1])), z1 = Math.max(...zs.map(q => q[0] + q[1])), vc = (o = {}) => clay('#ffffff', { vertex: true, ...o });
  const spots = (n, { near = 0, edge = [1.2, 99], size = [1, 1], gap = 0, sink = .05, free = 0 }) => { const o = []; let t = 0; while (o.length < n && t++ < n * 30) { const x = mix(x0, x1, r()), z = mix(z0, z1, r()), d = land.f(x, z); if (d < edge[0] || d > edge[1] || pathDist(route, x, z) < near || clear.some(([a, b, q]) => Math.hypot(x - a, z - b) < q + free) || ((free || gap) && open.some(([a, b]) => Math.hypot(x - a, z - b) < (gap ? 7.5 : 3.4))) || (gap && o.some(p => Math.hypot(p[0] - x, p[2] - z) < gap))) continue; o.push([x, land.y(x, z) - sink, z, mix(size[0], size[1], r()), r() * 6.28]); } return o; };
  G.add(island(m, blobs, route, land));
  const snowy = m === MOOD.snow, T3 = spots(trees, { near: 4.2, edge: [1.5, 4.6], size: [.85, 1.35], gap: 2.6 });
  m.leaf.forEach((l, i) => { const s = T3.filter((_, k) => k % 3 === i); if (s.length) G.add(strips(m.tree ? m.tree(l, i, seed) : snowy || (m === MOOD.forest && i === 1) ? GEO.pine(l[0], l[1], m.trunk) : m.prop === 'palm' ? GEO.palm(l[0], l[1], m.trunk, i + seed) : m.prop === 'cactus' && i < 2 ? GEO.cactus(...l) : m.prop === 'gem' ? GEO.crystal(...l).scale(2.1, 2.3, 2.1) : m.prop === 'gear' && i === 2 ? GEO.gear(...l) : m.prop === 'bare' && i < 2 ? GEO.bare(l[0], l[1], m.trunk) : GEO.tree(l[0], l[1], m.trunk, i + seed), vc({ wind: .012, rough: .9, see: true }), s)); });
  G.add(strips(GEO.grass(m.grass[0], m.grass[2]), vc({ double: true, wind: .35, rough: 1, rimPower: 0 }), spots(Math.round(blobs.length * 700 * rich * (m.lawn ?? 1)), { near: 1.75, size: [.7, 1.45] }), { shadow: false }));
  G.add(strips(GEO.flower(), vc({ wind: .1 }), spots(blobs.length * 26, { near: 1.8, size: [.8, 1.3] }), { colors: m.flower, shadow: false }), scatter(GEO.rock(m.rock[0], m.path, seed + 2), vc(), spots(blobs.length * 3, { near: 2.6, size: [.35, .9], free: .5 })), scatter(GEO.bush(...m.leaf[1], seed), vc({ wind: .02, see: true }), spots(blobs.length * 3, { near: 3, edge: [1.2, 5], size: [.7, 1.2], free: .5 })));
  if (m === MOOD.maple || m === MOOD.crystal) G.add(scatter(GEO.mushroom(...(m === MOOD.maple ? ['#d9582e', '#fff3d0'] : ['#7fe8ff', '#ffffff'])), vc(m === MOOD.crystal ? { glow: '#3fb0ff', power: .5 } : {}), spots(blobs.length * 4, { near: 2.2, size: [.35, .9], free: .3 })));
  if (m === MOOD.forest || m === MOOD.meadow) G.add(scatter(GEO.mushroom(...(m === MOOD.forest ? ['#5fe0ff', '#ffffff'] : ['#ff6f5e', '#ffffff'])), vc(m === MOOD.forest ? { glow: '#1f8fd0', power: .55 } : {}), spots(blobs.length * 4, { near: 2.2, size: [.3, .85], free: .3 })));
  if (m === MOOD.shadow || m === MOOD.crystal) G.add(scatter(GEO.crystal(m === MOOD.shadow ? '#8a3fd0' : '#4fb0ff', '#fbeaff'), vc({ rough: .1, env: 2, glow: m === MOOD.shadow ? '#a03cff' : '#3f8fff', power: .4 }), spots(blobs.length * 5, { near: 2.6, size: [.6, 1.4], free: .4 })));
  if (m === MOOD.night || m === MOOD.snow) G.add(scatter(GEO.crystal(m === MOOD.night ? '#7a5cff' : '#6fb8f0', '#eafcff'), vc({ rough: .12, env: 2, glow: m === MOOD.night ? '#6a3cff' : '#2a80d0', power: .3 }), spots(blobs.length * 4, { near: 2.6, size: [.6, 1.3], free: .4 })));
  m.extra?.(G, spots, blobs.length, vc);
  if (m.sea) { // 바다: 섬 바로 아래까지 물이 차 있고, 물가에는 거품이 인다
    const wave = document.createElement('canvas'); wave.width = wave.height = 256; const c = wave.getContext('2d'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256, w = 14 + r() * 40; c.strokeStyle = i % 3 ? '#ffffff' : '#9fc8d8'; c.globalAlpha = .3 + r() * .4; c.lineWidth = 1 + r() * 2; for (const [u, v] of [[0, 0], [-256, 0], [0, -256]]) { c.beginPath(); c.moveTo(x + u, y + v); c.quadraticCurveTo(x + w / 2 + u, y - 5 + v, x + w + u, y + v); c.stroke(); } }
    const tex = new T.CanvasTexture(wave); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(70, 70); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const water = new T.Mesh(new T.CircleGeometry(420, 48).rotateX(-Math.PI / 2), clay(m.sea[0], { map: tex, rough: .22, env: 1.5, rim: m.sea[1], rimPower: .9 })); water.position.set((x0 + x1) / 2, -.72, (z0 + z1) / 2); water.receiveShadow = true; G.add(water);
    const P = [], I = [], N = 1.1, nx = Math.ceil((x1 - x0 + 16) / N), nz = Math.ceil((z1 - z0 + 16) / N), al = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 - 8 + i * N, z = z0 - 8 + j * N, d = land.f(x, z); P.push(x, -.66, z); const a = smooth(-3.4, -1.5, d) * (.55 + .45 * Math.sin(d * 5 + Math.sin(x * .7) + Math.cos(z * .6))); al.push(1, 1, 1, clamp(a, 0, 1)); if (i < nx && j < nz) { const q = j * (nx + 1) + i; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); } }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); fg.setAttribute('color', new T.Float32BufferAttribute(al, 4)); fg.setIndex(I); G.add(new T.Mesh(fg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .7, depthWrite: false })));
  }
  if (back && !m.sea) {
    G.add(scatter(GEO.cloud(3), vc({ rough: 1, rimPower: .35, glow: m.low, power: .18 }), Array.from({ length: 34 }, () => [mix(x0 - 60, x1 + 60, r()), -13 - r() * 13, mix(z0 - 70, z1 + 20, r()), 2 + r() * 3.6, r() * 6.28]), { shadow: false, flat: true }));
    for (let i = 0; i < 4; i++) { const b = [[0, 0, 5 + r() * 3], [4, -3, 3.5]], rt = [[0, 2], [0, 0], [3, -2]], l = ground(b, rt, i + 9), g = new T.Group(); g.add(island(m, b, rt, l, 1.2), scatter(GEO.tree(...m.leaf[i % 3], m.trunk, i), vc({ rough: .9 }), [[-2, 0, -1, 1.2], [2.5, 0, -2, .9, 1], [0, 0, -4, 1.4, 2]], { shadow: false })); g.position.set((i % 2 ? 1 : -1) * (30 + r() * 16) + (x0 + x1) / 2, r() * 11 - 5, mix(z0 - 20, z1 - 20, i / 3)); g.scale.setScalar(1 + r() * .8); G.add(g); }
  }
  st.scene.add(G); return { spots, vc, G };
}
// 등대: 줄무늬 탑과 불 켜진 등, 난간의 종
export function lighthouse() {
  const G = new T.Group(), white = clay('#fff4e4', { rough: .7 }), red = clay('#d8484a', { rough: .6 }), dark = clay('#5a4660'), r = y => 1.75 - y * .085;
  G.add(mesh(new T.CylinderGeometry(2.5, 2.8, .9, 28), clay('#b09a8c', { rough: 1 }), 0, .3)); for (let i = 0; i < 6; i++) G.add(mesh(new T.CylinderGeometry(r((i + 1) * 1.5), r(i * 1.5), 1.5, 30), i % 2 ? red : white, 0, 1.4 + i * 1.5));
  G.add(mesh(new T.BoxGeometry(1.1, 1.7, .3), dark, 0, 1.5, 1.72), mesh(new T.CylinderGeometry(.55, .55, .3, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), dark, 0, 2.35, 1.72)); for (const y of [4.6, 7.4]) G.add(mesh(new T.BoxGeometry(.5, .75, .2), clay('#ffd98a', { glow: '#ffae3a', power: .9 }), 0, y, r(y) + .02));
  G.add(mesh(new T.CylinderGeometry(1.55, 1.4, .25, 28), dark, 0, 9.8), mesh(new T.CylinderGeometry(.72, .72, 1.3, 20), clay('#fff0b0', { glow: '#ffc040', power: 1.2 }), 0, 10.55), mesh(new T.ConeGeometry(1.15, 1.1, 24), red, 0, 11.75), mesh(S2(.16), clay('#ffd84d'), 0, 12.35)); for (let i = 0; i < 12; i++) G.add(mesh(new T.CylinderGeometry(.04, .04, .6, 6), dark, Math.cos(i * .5236) * 1.42, 10.2, Math.sin(i * .5236) * 1.42));
  const h = glow('#ffd880', 8, .8); h.position.y = 10.6; G.add(h, mesh(new T.CylinderGeometry(.18, .36, .5, 16), clay('#e0b040', { metal: .6, rough: .3 }), 0, 9.25, 1.75)); return G;
}
const S2 = r => new T.SphereGeometry(r, 14, 10);
// 하늘의 금: 가운데가 굵고 끝으로 갈수록 가는 까만 틈. 가장자리만 빛난다
// 까맣게 가려진 달: 테두리만 남아 빛난다
export function blackMoon() { const G = new T.Group(), b = (r, c, z) => { const m = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: c, fog: false, depthWrite: false })); m.position.z = z; m.renderOrder = -1; G.add(m); }; const h = glow('#b06aff', 24, .8); h.material.fog = false; h.renderOrder = -2; G.add(h); b(5.25, '#e8c8ff', .1); b(5, '#07040f', .2); return G; }
export function skyCrack() {
  const G = new T.Group(), arm = (pts, w) => { for (const [k, c, z] of [[1.9, '#ffd8ff', 0], [1, '#05030c', .3]]) { const P = [], I = []; pts.forEach(([x, y], i) => { const [a, b] = pts[Math.max(0, i - 1)], [d, e] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(d - a, e - b) || 1, t = w * k * Math.sin(Math.PI * (i + .15) / (pts.length - .7)) * (i ? 1 : .6); P.push(x - (e - b) / l * t, y + (d - a) / l * t, z, x + (e - b) / l * t, y - (d - a) / l * t, z); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false })); m.userData.keep = true; G.add(m); } };
  arm([[-17, 7], [-11, 9], [-7, 5.5], [-3, 7], [0, 2], [4, 3.5], [8, -1], [13, .5], [19, -3]], .62); arm([[-3, 7], [-1, 11], [1.5, 12.5], [3, 17]], .4); arm([[4, 3.5], [6, 7.5], [10, 8.5], [13, 12]], .36); arm([[0, 2], [-2, -2], [-1, -5], [-3.5, -8]], .34); const h = glow('#d8a8ff', 30, .35); h.position.set(0, 4, -.5); G.add(h); return G;
}
// 부러진 별나무: 삐죽삐죽한 그루터기와 옆으로 쓰러진 줄기
export function brokenTree() {
  const G = new T.Group(), bark = clay('#75589e', { rough: .9, rim: '#ffd9ff', rimPower: .4 }), inner = clay('#e8d0ff', { rough: .8, glow: '#a070ff', power: .35 }), tube = (p, r) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => V(...q))), 22, r, 12), bark);
  G.add(mesh(new T.CylinderGeometry(.95, 1.35, 2.1, 22), bark, 0, .9), mesh(new T.CylinderGeometry(.82, .9, .3, 22), inner, 0, 1.95)); for (let i = 0; i < 9; i++) { const a = i * .698, c = mesh(new T.ConeGeometry(.27, .7 + (i * 5 % 4) * .32, 6), i % 3 ? bark : inner, Math.cos(a) * .76, 2.2, Math.sin(a) * .76); c.rotation.set(Math.sin(a) * .22, a, -Math.cos(a) * .22); G.add(c); }
  for (let i = 0; i < 7; i++) { const a = i * .9 + .3; G.add(tube([[Math.cos(a) * .6, .7, Math.sin(a) * .6], [Math.cos(a) * 1.7, .16, Math.sin(a) * 1.7], [Math.cos(a) * 2.9, -.25, Math.sin(a) * 2.9]], .27)); }
  G.add(tube([[1.9, .5, .9], [3.6, .75, .2], [5.4, .7, -.8], [7.2, 1.2, -1.6]], .62)); for (const [a, b, c] of [[4.6, 2.2, -1.5], [6, 2.5, .6], [7.6, 2.4, -2.6]]) G.add(tube([[a, .7, -.4], [a + .4, 1.5, (c - .4) / 2], [a + 1, b, c]], .17));
  const leaf = clay('#ffffff', { vertex: true, rough: .9 }); for (let i = 0; i < 6; i++) G.add(mesh(lump(.8 + (i % 3) * .2, 3, .35, i, '#5a4c86', '#8f9cc0'), leaf, 6.2 + (i % 3) * 1.1, .8 + (i % 2) * .9, -2.4 + i * .55)); const h = glow('#b088ff', 4, .45); h.position.y = 2.1; G.add(h); return G;
}
// 별나무: 섬 한가운데 빛나는 큰 나무
export function starTree(lit = 1) {
  const G = new T.Group(), bark = clay('#8a6cc0', { rough: .8, rim: '#ffd9ff', rimPower: .5 }), curve = (p, r) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => V(...q))), 24, r, 10), bark);
  G.add(curve([[0, -.5, 0], [.3, 1.5, .1], [-.2, 3.2, 0], [.1, 5, 0]], .62)); for (let i = 0; i < 6; i++) { const a = i * 1.047; G.add(curve([[Math.cos(a) * .3, .7, Math.sin(a) * .3], [Math.cos(a) * 1.1, .12, Math.sin(a) * 1.1], [Math.cos(a) * 2, -.2, Math.sin(a) * 2]], .2), curve([[0, 3.6, 0], [Math.cos(a) * 1.4, 4.7, Math.sin(a) * 1.4], [Math.cos(a) * 2.6, 5.3 + (i % 2) * .5, Math.sin(a) * 2.6]], .17)); }
  const leaf = clay('#ffffff', { vertex: true, rough: .7, rim: '#ffffff', rimPower: .6, glow: '#7a5cff', power: .22 * lit, wind: .006 }); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = i ? 1.3 + (i % 4) * .55 : 0; G.add(mesh(lump(1.25 + (i % 3) * .25, 4, .35, i, '#8f6cf0', '#c8f0ff'), leaf, Math.cos(a) * r, 5.6 + (1 - r / 3.2) * 1.9 + (i % 2) * .4, Math.sin(a) * r)); }
  const star = mesh(GEO.star(1.15, .45), clay('#ffe88a', { glow: '#ffb400', power: .9, rough: .25 }), 0, 9.2, 0), halo = glow('#ffdf80', 9, .75); halo.position.y = 9.2; const fruit = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.6 + (i % 5) * .4, f = mesh(GEO.star(.2, .09), clay('#fff0a0', { glow: '#ffb400', power: 1 }), Math.cos(a) * r, 4.6 + (i % 4) * .35, Math.sin(a) * r), h = glow('#ffd84d', .95, .55); h.position.copy(f.position); fruit.push(f); G.add(f, h); }
  G.add(star, halo); Object.assign(G.userData, { star, halo, fruit }); return G;
}
