// 파티 섬 화면: 미니게임 고르기, 방법 안내, 진행, 시상
import { MINIS, LEVELS, STEP, newMini, stepMini, miniOrder, miniPlace, miniPay } from './mini.js';
import { DRAW, SKY, faces, look, put, pal } from './mini-draw.js';
import { placeStars } from './race.js';
import { friend, gather, load } from './art.js';
import { mochi } from './mochi.js';
import { play, music } from './sound.js';
import { app, $, s, top, deeper, finish, starsOf, next } from './ui.js';
let r = null;
const PARTY = 2800;
const idOf = m => `p_${m}`;
function open(m, L) {
  close(); deeper(); scrollTo(0, 0); const M = MINIS[m];
  app.innerHTML = `<div id="mini"><canvas aria-label="${M.name}"></canvas><button data-go="home" class="quit" aria-label="그만두기">✕</button><div id="scores"></div><b id="secs"></b><div id="big" role="status"></div><div id="podium"></div>
<section id="how"><h2>${M.name} <small>${L}단계</small></h2>${mochi('happy', 120, s.wear)}<p>${M.how}</p><button class="main" data-act="go">시작!</button></section></div>`;
  const cv = $('#mini canvas'), io = { x: null, down: false, taps: [] };
  r = { m, L, cv, c: cv.getContext('2d'), g: newMini(m, L), io, f: faces(s.wear), bg: load(SKY[m]), on: false, last: 0, acc: 0, bits: [], words: [], paper: [], shake: 0, view: { q: 0, qv: 0, tilt: 0, t: 0, x: 50 }, rings: [], free: [], combo: 0, count: 0, hold: 0, bump: 0, off: new AbortController(), id: 0, shown: '' };
  const sig = { signal: r.off.signal }, at = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - r.ox) / r.k, (e.clientY - b.top - r.oy) / r.k]; };
  const fit = () => { const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = b.width * d; cv.height = b.height * d; r.d = d; r.k = Math.min(b.width / 100, b.height / 150); r.ox = (b.width - 100 * r.k) / 2; r.oy = (b.height - 150 * r.k) / 2; };
  addEventListener('resize', fit, sig); fit();
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const p = at(e); io.down = true; io.x = p[0]; if (r.on) io.taps.push(p); }, sig);
  cv.addEventListener('pointermove', e => { if (io.down) io.x = at(e)[0]; }, sig);
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { io.down = false; io.x = null; }, sig);
  addEventListener('keydown', e => { if (e.repeat || !r.on) return; if (e.key === ' ') { e.preventDefault(); io.down = true; io.taps.push([50, 80]); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { io.x = e.key === 'ArrowLeft' ? 0 : 100; if (m === 'sort') io.taps.push([io.x, 80]); } }, sig);
  addEventListener('keyup', () => { io.down = false; io.x = null; }, sig); addEventListener('contextmenu', e => e.preventDefault(), sig);
  scores(); r.id = requestAnimationFrame(frame);
}
function close() { if (!r) return; cancelAnimationFrame(r.id); r.off.abort(); r = null; }
function big(t, ms = 700) { const e = $('#big'), me = r; e.textContent = t; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); r.shown = t; if (ms) setTimeout(() => { if (r === me && r.shown === t) e.textContent = ''; }, ms); }
function scores() {
  const { g, m } = r, show = MINIS[m].show ?? (v => v), best = Math.max(g.score, ...g.rivals.map(a => a.score)), html = [{ who: 0, score: g.score }, ...g.rivals].map(a => `<div class="${a.who ? '' : 'me'} ${a.out ? 'out' : ''} ${best > 0 && a.score === best ? 'ahead' : ''} ${!a.who && r.bump ? 'up' : ''}">${a.who ? friend(a.who) : mochi('happy', 34, s.wear)}<b>${show(a.score)}</b></div>`).join('');
  if (html !== r.html) { r.html = html; $('#scores').innerHTML = html; } const left = `${Math.max(0, Math.ceil(g.time - g.t))}`; if ($('#secs').textContent !== left) $('#secs').textContent = left;
}
function frame(now) {
  if (!r) return; if (!r.cv.isConnected) return close();
  r.id = requestAnimationFrame(frame); r.acc += r.last ? Math.min(.1, (now - r.last) / 1000) : 0; r.last = now;
  while (r.acc >= STEP) { r.acc -= STEP; tick(); if (!r) return; }
  draw();
}
function tick() {
  const { g, io, view: v } = r; v.t += STEP;
  v.qv += (-v.q * 420 - v.qv * 17) * STEP; v.q += v.qv * STEP; { const x = g.x ?? 50, d = r.m === 'catch' ? (x - v.x) / STEP : r.m === 'fly' ? g.v * 1.2 : 0; v.x = x; v.tilt += (Math.max(-.22, Math.min(.22, d * .0022)) - v.tilt) * .16; }
  for (const o of [...r.rings, ...r.free]) o.t += STEP; r.rings = r.rings.filter(o => o.t < .4); r.free = r.free.filter(o => o.t < .9); r.bump = Math.max(0, r.bump - STEP);
  if (r.count > 0 && (r.count -= STEP) <= 0) { r.on = true; io.taps = []; big('시작!'); play('buy'); }
  if (r.hold > 0) r.hold -= STEP; else if (r.on && !g.over) { const who = g.who, sec = Math.ceil(g.time - g.t); stepMini(g, io); const now = Math.ceil(g.time - g.t); if (now !== sec && now <= 5 && now > 0) { play('tap'); $('#secs').classList.toggle('hurry', true); }
    if (r.m === 'ice' && g.fx.some(e => e.kind === 'smash')) r.free.push({ who, t: 0 }); io.taps = []; for (const e of g.fx) effect(e); g.fx = []; if (g.over) end(); }
  for (const b of r.bits) { b.x += b.vx * STEP; b.y += b.vy * STEP; b.vy += 190 * STEP; b.t -= STEP; } r.bits = r.bits.filter(b => b.t > 0);
  for (const w of r.words) { w.y -= 16 * STEP; w.t -= STEP; } r.words = r.words.filter(w => w.t > 0);
  for (const p of r.paper) { p.y += p.v * STEP; p.a += STEP * 5; } r.shake = Math.max(0, r.shake - STEP);
}
function effect({ kind, x, y, text }) {
  const v = r.view; if (kind === 'good') { r.combo++; r.bump = .3; v.qv += 4.5; if (r.combo % 5 === 0 && r.m !== 'stack') r.words.push({ x: 50, y: 60, t: 1, text: `${r.combo}번 연속!`, big: true }); } else if (kind === 'bad') { r.combo = 0; v.qv -= 6; } else if (kind === 'smash') { v.qv += 6; r.hold = .05; } else if (kind === 'crack') v.qv += 3; else if (kind === 'hop') v.qv -= 5;
  if (kind === 'good' || kind === 'smash') r.rings.push({ x, y, t: 0, big: kind === 'smash' });
  play({ good: 'good', bad: 'bad', smash: 'smash', crack: 'crack', hop: 'tap', tick: 'tap', warn: 'buy', out: 'tap' }[kind], (r.combo - 1) % 8);
  if (kind === 'bad') { r.shake = .3; navigator.vibrate?.(70); } else if (kind === 'smash') navigator.vibrate?.(30);
  const n = { good: 7, smash: 18, crack: 4, bad: 6 }[kind] ?? 0, col = { good: '#e0a25c', smash: r.m === 'ice' ? '#a9e2ff' : '#ffd36e', crack: '#d9f2ff', bad: '#e02b3c' }[kind];
  for (let i = 0; i < n; i++) r.bits.push({ x, y, vx: (Math.random() - .5) * 110, vy: -20 - Math.random() * 75, t: .6, w: 1.5 + Math.random() * 2.5, col, a: Math.random() * 6, star: i % 3 === 0 && kind !== 'bad' });
  if (text) r.words.push({ x: Math.max(16, Math.min(84, x)), y, t: .8, text, bad: kind === 'bad' });
}
function end() {
  const { g, m, L } = r, place = miniPlace(g), order = miniOrder(g), C = ['#ff6f91', '#ffd36e', '#7fd0c0', '#8fc3ff', '#c3a6ff', '#fff'];
  $('#mini').classList.add('party'); music(''); $('#secs').classList.remove('hurry'); big(place === 1 ? '1등! 최고예요!' : `${place}등!`, 0);
  $('#podium').innerHTML = [1, 0, 2].map(i => `<div class="p${i + 1}">${order[i].who ? friend(order[i].who) : mochi('cheer', 74, s.wear)}<b>${i + 1}</b></div>`).join('') + (place > 3 ? '<p>괜찮아요, 다시 해 봐요!</p>' : '');
  r.paper = Array.from({ length: place === 1 ? 80 : 30 }, (_, i) => ({ x: Math.random(), y: .35 - Math.random() * 1.2, v: .28 + Math.random() * .3, a: Math.random() * 6, w: 5 + Math.random() * 5, c: C[i % 6] }));
  finish(idOf(m), L, placeStars(place), miniPay(L), `${MINIS[m].name} ${place}등!`, PARTY);
}
function draw() {
  const { c, cv, g, m, d, k } = r, w = cv.width, h = cv.height, z = r.bg.width ? Math.max(w / r.bg.width, h / r.bg.height) * ({ mole: 1.42, freeze: 1.18, sort: 1.1 }[m] ?? 1) : 0;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#ffe9f2'; c.fillRect(0, 0, w, h); if (z) c.drawImage(r.bg, (w - r.bg.width * z) / 2, h - r.bg.height * z, r.bg.width * z, r.bg.height * z); c.fillStyle = m === 'echo' ? '#1d104422' : '#ffffff3d'; c.fillRect(0, 0, w, h);
  c.setTransform(d * k, 0, 0, d * k, d * r.ox + (r.shake ? (Math.random() - .5) * 9 * d : 0), d * r.oy); look(r.view); DRAW[m](c, g, r.f);
  for (const o of r.free) put(c, pal(o.who), 50 + (o.who % 2 ? 1 : -1) * o.t * 46, 84 - Math.sin(o.t / .9 * 2.6) * 46, 30, undefined, o.t * 7 * (o.who % 2 ? 1 : -1));
  for (const o of r.rings) { const e = o.t / .4; c.globalAlpha = 1 - e; c.strokeStyle = '#fff'; c.lineWidth = 2.4 * (1 - e) + .3; c.beginPath(); c.arc(o.x, o.y, (o.big ? 30 : 15) * (1 - (1 - e) ** 3), 0, 7); c.stroke(); } c.globalAlpha = 1;
  for (const b of r.bits) { c.globalAlpha = Math.min(1, b.t * 4); c.fillStyle = b.star ? '#fff6b0' : b.col; c.beginPath(); if (b.star) for (let i = 0; i < 8; i++) { const q = b.a + b.t * 5 + i * Math.PI / 4, d = b.w * (i % 2 ? .35 : 1); c.lineTo(b.x + Math.cos(q) * d, b.y + Math.sin(q) * d); } else c.ellipse(b.x, b.y, b.w * .6, b.w * .45, b.a + b.t * 6, 0, 7); c.fill(); } c.globalAlpha = 1;
  for (const t of r.words) { c.globalAlpha = Math.min(1, t.t * 3); const pop = 1 + Math.max(0, t.t - .65) * 1.6; c.font = `900 ${(t.big ? 11 : 9) * pop}px system-ui,sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 2.2; c.strokeStyle = '#fff'; c.strokeText(t.text, t.x, t.y); c.fillStyle = t.bad ? '#d92525' : '#d9496a'; c.fillText(t.text, t.x, t.y); } c.globalAlpha = 1;
  c.setTransform(1, 0, 0, 1, 0, 0); for (const p of r.paper) { if (p.y < 0 || p.y > 1) continue; c.save(); c.translate(p.x * w, p.y * h); c.rotate(p.a); c.fillStyle = p.c; c.fillRect(-p.w * d / 2, -p.w * d / 2, p.w * d, p.w * d * .7); c.restore(); }
  scores();
}
const picks = Object.keys(MINIS);
export const party = picks.map((m, i) => ({
  id: idOf(m), name: MINIS[m].name, party: true, live: true, total: LEVELS, label: n => `${n}단계`, gold: n => n === LEVELS, thumb: n => gather(n + i * 3, i % 3), icon: () => friend(i % 9 + 1),
  open: L => open(m, L), leave: close, click(d) { if (d.act === 'go' && r && !r.on && !r.count) { $('#how').remove(); r.count = .8; big('준비…', 800); play('tap'); music('party'); } },
}));
export function partyIsle() {
  deeper(); const all = party.reduce((a, g) => a + Object.values(starsOf(g.id)).reduce((x, y) => x + y, 0), 0);
  app.innerHTML = `${top('파티 섬')}<p class="lead">친구 셋과 겨루는 짧은 게임이에요. 모은 별 ${all}/${party.length * LEVELS * 3}</p><div class="cards">${party.map((g, i) => { const st = starsOf(g.id), n = next(g.id); return `<section class="card mini m${i % 6}"><button class="face" data-play="${g.id}" aria-label="${g.name} ${n}단계 시작">${g.icon()}<b>${g.name}</b><small>${n}단계 시작</small></button><button class="sub" data-list="${g.id}">단계 고르기 ★${Object.values(st).reduce((a, b) => a + b, 0)}</button></section>`; }).join('')}</div>`;
}
