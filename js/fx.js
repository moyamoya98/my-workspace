// 퍼즐 위에 얹는 연출: 타일이 조각나 튀기, 친구가 튀어나오기, 큰 글자, 꽃종이, 첫 판의 손가락 안내
import { load } from './art.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), pics = {}, pic = n => pics[n] ??= load(n);
let cv = null, c = null, id = 0, last = 0, bits = [], tiles = [], friends = [], words = [];
const R = (a = 1, b = 0) => b + Math.random() * (a - b);
function wake() {
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); c = cv.getContext('2d'); }
  const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(innerWidth * d) || cv.height !== Math.round(innerHeight * d)) { cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); }
  cv.hidden = false; if (!id) { last = 0; id = requestAnimationFrame(frame); }
}
export const preloadFx = () => ['t-tile', 't-tile2', 't-tile3', 't-ice', 't-crate', 't-gold', ...[1, 2, 3, 4, 5, 6, 7].map(i => `t-b${i}`)].forEach(pic);
// 칸들을 차례로 부순다. tile: 그림 이름 또는 (순서 → 이름). 첫 칸에서 먼 칸일수록 늦게 깨진다
export function burst(els, tile, { step = .055, stars = 3 } = {}) {
  if (calm.matches || !els.length) return; wake(); const b0 = els[0].getBoundingClientRect();
  els.forEach((e, i) => { const b = e.getBoundingClientRect(); if (!b.width) return; const far = Math.hypot(b.x - b0.x, b.y - b0.y) / b.width; tiles.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, n: typeof tile === 'function' ? tile(i) : tile, t: -Math.min(.5, far * step), stars, few: els.length > 24 }); });
}
function smash(o) {
  const k = o.few ? 4 : 6, off = R(6), ring = Array.from({ length: k }, (_, i) => { const a = off + (i + R(.35, -.35)) / k * Math.PI * 2, m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [Math.cos(a) / m * o.w / 2, Math.sin(a) / m * o.h / 2]; }), mid = [R(.12, -.12) * o.w, R(.12, -.12) * o.h];
  for (let i = 0; i < k; i++) { const p = [mid, ring[i], ring[(i + 1) % k]], gx = (p[0][0] + p[1][0] + p[2][0]) / 3, gy = (p[0][1] + p[1][1] + p[2][1]) / 3, v = R(230, 110) / Math.hypot(gx, gy || 1); bits.push({ kind: 'shard', p: p.map(([x, y]) => [x - gx, y - gy]), gx, gy, n: o.n, w: o.w, h: o.h, x: o.x + gx, y: o.y + gy, vx: gx * v, vy: gy * v - R(260, 90), a: 0, va: R(9, -9), t: 0, life: R(.95, .65) }); }
  for (let i = 0; i < (o.few ? 1 : o.stars); i++) bits.push({ kind: 'star', x: o.x, y: o.y, vx: R(170, -170), vy: R(-60, -300), a: R(6), va: R(8, -8), r: R(8, 4), t: 0, life: R(.8, .5) });
}
// 갇혀 있던 친구가 뛰어나온다
export function leap(els, name, delay = .1) { if (calm.matches) return; wake(); els.forEach((e, i) => { const b = e.getBoundingClientRect(); friends.push({ n: typeof name === 'function' ? name(i) : name, x: b.x + b.width / 2, y: b.y + b.height / 2, w: Math.max(34, b.width), vx: (innerWidth / 2 - b.x) * .35 + R(50, -50), t: -delay - i * .07 }); }); }
export function word(text, el) { if (calm.matches) return; wake(); const b = el.getBoundingClientRect(); words = [{ text, x: b.x + b.width / 2, y: b.y + b.height / 2, t: 0 }]; }
export function confetti() { if (calm.matches) return; wake(); const C = ['#ff6f91', '#ffd36e', '#7fd0c0', '#8fc3ff', '#c3a6ff', '#ffffff']; for (let i = 0; i < 90; i++) bits.push({ kind: 'paper', col: C[i % 6], x: innerWidth * (i % 2 ? 1.02 : -.02), y: innerHeight * .62, vx: (i % 2 ? -1 : 1) * R(560, 90), vy: R(-420, -1150), a: R(6), va: R(9, -9), r: R(6, 3.5), t: -R(.25), life: 2.6 }); }
function frame(now) {
  const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; const d = cv.width / innerWidth; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.scale(d, d);
  tiles = tiles.filter(o => { if ((o.t += dt) >= 0) { smash(o); return false; } const i = pic(o.n), k = 1 + Math.max(0, .08 + o.t) * 1.6; if (i.width) c.drawImage(i, o.x - o.w * k / 2, o.y - o.h * k / 2, o.w * k, o.h * k); return true; });
  bits = bits.filter(b => { if ((b.t += dt) < 0) return true; if (b.t > b.life) return false; const paper = b.kind === 'paper'; b.vy += (paper ? 900 : 1250) * dt; if (paper) { b.vx *= 1 - 1.6 * dt; if (b.vy > 170) b.vy = 170; } b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
    c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.globalAlpha = Math.min(1, (b.life - b.t) * 4);
    if (b.kind === 'shard') { const i = pic(b.n); c.beginPath(); b.p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.save(); c.clip(); if (i.width) c.drawImage(i, -b.gx - b.w / 2, -b.gy - b.h / 2, b.w, b.h); c.restore(); }
    else if (paper) { c.scale(1, Math.cos(b.t * 9 + b.r)); c.fillStyle = b.col; c.fillRect(-b.r, -b.r * .7, b.r * 2, b.r * 1.4); }
    else { c.fillStyle = '#fff3a0'; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, r = i % 2 ? b.r * .36 : b.r; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.fill(); }
    c.restore(); return true; });
  friends = friends.filter(o => { if ((o.t += dt) < 0) return true; const e = o.t / .95; if (e >= 1) return false; const i = pic(o.n), up = Math.sin(e * Math.PI * .9) * 120, k = (1 + Math.sin(e * Math.PI) * .7) * o.w; c.save(); c.translate(o.x + o.vx * e, o.y - up); c.rotate(Math.sin(e * 9) * .25); c.globalAlpha = Math.min(1, (1 - e) * 5); if (i.width) c.drawImage(i, -k / 2, -k / 2, k, k); c.restore(); return true; });
  words = words.filter(o => { o.t += dt; const e = o.t / .95; if (e >= 1) return false; const k = e < .16 ? .5 + e / .16 * .7 : 1.2 - Math.min(.2, (e - .16) * 2); c.save(); c.translate(o.x, o.y - e * 26); c.rotate(-.05); c.globalAlpha = Math.min(1, (1 - e) * 4); let z = 42; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${z}px system-ui,sans-serif`; z = Math.min(z, z * innerWidth * .8 / c.measureText(o.text).width); c.scale(k, k); c.font = `900 ${z}px system-ui,sans-serif`; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#d9496a'; c.strokeText(o.text, 0, 0); c.fillStyle = '#fff'; c.fillText(o.text, 0, 0); c.restore(); return true; });
  if (tiles.length + bits.length + friends.length + words.length) id = requestAnimationFrame(frame); else { id = 0; cv.hidden = true; }
}
// 첫 두 판: 손가락이 어디를 누를지 보여 준다. 화면을 만지면 사라진다
let stopHand = null;
export function hand(path) {
  stopHand?.(); if (!path?.length) return; const at = q => { const b = document.querySelector(q)?.getBoundingClientRect(); return b && [b.x + b.width / 2 + scrollX, b.y + b.height / 2 + scrollY]; }, p = path.map(at); if (p.some(x => !x)) return;
  const e = document.createElement('div'); e.id = 'hand'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<svg viewBox="0 0 64 72"><path d="M22 36V12a6 6 0 0 1 12 0v18l14 4q8 3 7 11l-2 12q-2 11-13 11H31q-7 0-11-6L9 46a5.500 5.500 0 0 1 8-7z" fill="#fff" stroke="#5b4256" stroke-width="4" stroke-linejoin="round"/></svg>'; document.body.append(e);
  const [a, b] = [p[0], p.at(-1)], T = ([x, y], k) => `translate(${x - 18}px,${y - 6}px) scale(${k})`;
  const an = e.animate([{ transform: T(a, 1.25), opacity: 0 }, { transform: T(a, 1.25), opacity: 1, offset: .12 }, { transform: T(a, .92), offset: .26 }, { transform: T(b, b === a ? .92 : 1), offset: .68 }, { transform: T(b, .9), offset: .76 }, { transform: T(b, 1.2), opacity: 1, offset: .88 }, { transform: T(b, 1.25), opacity: 0 }], { duration: 2100, iterations: Infinity, easing: 'ease-in-out' });
  const off = () => { an.cancel(); e.remove(); removeEventListener('pointerdown', off, true); stopHand = null; }; stopHand = off; addEventListener('pointerdown', off, true);
}
export const clear = () => { stopHand?.(); tiles = []; bits = []; friends = []; words = []; };
