// 씽씽 구름 카트 화면
import { TRACKS, SEG, MAX, STEP, buildTrack, segAt, clock } from './kart.js';
import { ITEMS, newRace, stepRace, useItem, placeOf, placeStars } from './race.js';
import { mochiKart, friendKart, cookie, gift, itemSvg, itemArt, RIVAL_COLOR, THEMES } from './kart-art.js';
import { gather } from './art.js';
import { play } from './sound.js';
import { app, $, s, persist, deeper, finish } from './ui.js';
const VIEW = 130, HALF = 1000, CAM = 1000, DEPTH = 1.19, NEAR = CAM * DEPTH * 1.42;
let r = null; // 진행 중인 경주
const rivals = {}; // 상대 카트 그림
const keys = { ArrowLeft: -1, ArrowRight: 1 };
function open(n) {
  close(); deeper(); scrollTo(0, 0);
  const track = buildTrack(n), theme = THEMES[track.theme];
  app.innerHTML = `<div id="race"><canvas id="road3d" aria-label="${track.name} 경주 화면"></canvas><button data-go="home" class="quit" aria-label="그만두기">✕</button><b id="place"></b><div id="progress" aria-hidden="true"></div><div class="hud"><b id="lap"></b><b id="clock"></b></div><div id="big" role="status"></div>
<button class="mode" data-act="mode">조작: ${s.kartPro ? '고수' : '쉬움'}</button><p id="tip">${s.kartPro ? '굽은 길에서 드리프트를 누르다 떼면 부스트!' : '◀ ▶ 를 누르고 있으면 움직여요. 쿠키를 부숴 봐요!'}</p>
${s.kartPro ? `<div class="wheel"><div id="stick" role="slider" aria-label="방향" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" tabindex="0"><span>◀</span><i></i><span>▶</span></div><div class="right"><button id="item" type="button" aria-label="아이템 없음" disabled></button><button id="drift" type="button">드리프트</button></div></div>`
    : '<div class="wheel easy"><button class="turn" data-turn="-1" aria-label="왼쪽">◀</button><button id="item" type="button" aria-label="아이템 없음" disabled></button><button class="turn" data-turn="1" aria-label="오른쪽">▶</button></div>'}</div>`;
  const cv = $('#road3d'), c = cv.getContext('2d');
  const race = newRace(track);
  for (const a of race.karts.slice(1)) rivals[a.who] ??= friendKart(a.who, RIVAL_COLOR[a.who])[0];
  r = { n, track, theme, cv, c, race, k: race.karts[0], place: 0, held: null, input: { steer: 0, drift: false, easy: !s.kartPro }, wait: 3.6, last: 0, acc: 0, bits: [], sky: 0, art: mochiKart(s.wear), shown: '', shake: 0, off: new AbortController(), id: 0 };
  const sig = { signal: r.off.signal };
  if (s.kartPro) {
    const stick = $('#stick'), drift = $('#drift'); let pid = null;
    const steer = e => { const b = stick.getBoundingClientRect(), v = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / (b.width * .34))); r.input.steer = Math.abs(v) < .1 ? 0 : v; stick.style.setProperty('--at', r.input.steer); };
    stick.addEventListener('pointerdown', e => { pid = e.pointerId; stick.setPointerCapture(pid); steer(e); }, sig);
    stick.addEventListener('pointermove', e => { if (e.pointerId === pid) steer(e); }, sig);
    for (const t of ['pointerup', 'pointercancel']) stick.addEventListener(t, e => { if (e.pointerId === pid) { pid = null; r.input.steer = 0; stick.style.setProperty('--at', 0); } }, sig);
    drift.addEventListener('pointerdown', e => { drift.setPointerCapture(e.pointerId); r.input.drift = true; drift.classList.add('on'); }, sig);
    for (const t of ['pointerup', 'pointercancel']) drift.addEventListener(t, () => { r.input.drift = false; drift.classList.remove('on'); }, sig);
  } else {
    // 두 버튼을 번갈아 눌러도 마지막에 누른 쪽으로 간다
    const held = new Map(), turn = () => { if (r) r.input.steer = [...held.values()].at(-1) ?? 0; };
    for (const b of document.querySelectorAll('.turn')) {
      b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); held.set(e.pointerId, +b.dataset.turn); b.classList.add('on'); turn(); }, sig);
      for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, e => { held.delete(e.pointerId); b.classList.remove('on'); turn(); }, sig);
    }
  }
  $('#item').addEventListener('pointerdown', fire, sig);
  addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fire(); } if (keys[e.key]) r.input.steer = keys[e.key]; else if (e.key === ' ') { e.preventDefault(); r.input.drift = true; } }, sig);
  addEventListener('keyup', e => { if (keys[e.key]) r.input.steer = 0; else if (e.key === ' ') r.input.drift = false; }, sig);
  addEventListener('contextmenu', e => e.preventDefault(), sig);
  const fit = () => { const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = b.width * d; cv.height = b.height * d; };
  addEventListener('resize', fit, sig); fit();
  r.id = requestAnimationFrame(frame);
}
function fire() {
  if (!r || r.wait > 0) return; const it = useItem(r.race, r.k); if (!it) return;
  play(it === 'rocket' ? 'smash' : 'good'); flash({ rocket: '로켓 슝!', jelly: '젤리 퐁!', bubble: '방울 발사!', shield: '보호막!' }[it]);
}
function close() { if (!r) return; cancelAnimationFrame(r.id); r.off.abort(); r = null; }
const big = t => { const e = $('#big'); if (r.shown !== t) { r.shown = t; e.textContent = t; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } };
const flash = t => { const me = r; big(t); setTimeout(() => { if (r === me && r.shown === t) big(''); }, 700); };
function frame(now) {
  if (!r) return;
  if (!r.cv.isConnected) return close(); // 결과 화면으로 넘어갔다
  r.id = requestAnimationFrame(frame);
  const dt = r.last ? Math.min(.1, (now - r.last) / 1000) : 0; r.last = now; r.acc += dt; // 화면을 껐다 켜면 멈췄던 곳부터
  while (r.acc >= STEP) { r.acc -= STEP; tick(); if (!r) return; }
  render();
}
function tick() {
  if (r.wait > 0) { const a = Math.ceil(r.wait - .6); r.wait -= STEP; const b = Math.ceil(r.wait - .6); if (r.wait <= 0) return; if (b !== a || !r.shown) { if (b > 0) { big(String(b)); play('tap'); } else if (r.shown !== '출발!') { big('출발!'); play('win'); } } if (r.wait > .6) return; }
  if (r.wait <= 0 && r.shown === '출발!') big('');
  if (r.k.time > 5 && $('#tip')) $('#tip').remove();
  const { k, track, race } = r;
  for (const e of stepRace(race, r.input)) {
    if (e === 'cookie') { play('crack'); navigator.vibrate?.(15); burst('#e0a25c'); }
    else if (e === 'pad') { play('good'); flash('슝!'); burst('#7fe3ff'); }
    else if (e === 'boost') { play('good'); flash('드리프트 부스트!'); }
    else if (e === 'lap') { play('buy'); flash(k.lap === track.laps ? '마지막 바퀴!' : `${k.lap}바퀴째!`); }
    else if (e === 'gift') play('buy');
    else if (e === 'hit') { play('bad'); navigator.vibrate?.(80); flash('어질어질!'); burst('#8ed682'); }
    else if (e === 'block') { play('crack'); flash('막았다!'); }
    else if (e === 'got') { play('smash'); flash('명중!'); }
    else if (e === 'bump') play('tap');
    else if (e === 'finish') return done();
  }
  r.sky += segAt(track, k.z).curve * k.v / MAX * .0016;
  for (const b of r.bits) { b.x += b.vx * STEP; b.y += b.vy * STEP; b.vy += 900 * STEP; b.t -= STEP; } r.bits = r.bits.filter(b => b.t > 0);
}
function burst(color) { for (let i = 0; i < 12; i++) r.bits.push({ x: (Math.random() - .5) * 60, y: -20, vx: (Math.random() - .5) * 420, vy: -120 - Math.random() * 320, t: .6, color, w: 5 + Math.random() * 7 }); }
function done() {
  const { n, track, k } = r, t = k.time, rec = (s.kart ??= {}), best = !rec[n] || t < rec[n]; if (best) rec[n] = Math.round(t * 100) / 100;
  big('도착!'); finish('kart', n, placeStars(k.place), { xp: track.xp, coins: track.coins + Math.min(20, Math.floor(k.cookies / 3)) }, `${k.place}등! ${clock(t)}${best ? ' 새 기록' : ''}`);
}
function render() {
  const { c, cv, k, track, theme } = r, w = cv.width, h = cv.height, cam = k.z - NEAR, base = Math.floor(cam / SEG), part = cam / SEG - base, len = track.segs.length, seg = i => track.segs[((i % len) + len) % len];
  const u = w / 360, ground = (z => { const i = Math.floor(z / SEG), p = (z % SEG) / SEG; return seg(i).y * (1 - p) + seg(i + 1).y * p; })(k.z), hor = h * .4;
  let g = c.createLinearGradient(0, 0, 0, h * .6); g.addColorStop(0, theme.sky[0]); g.addColorStop(1, theme.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (theme.stars) { c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const q = (1 + i % 3 * .6) * u; c.fillRect((((i * 83.7 / 360 - r.sky * .15) % 1) + 1) % 1 * w, (i * 47 % 100) / 100 * hor * .8, q, q); } }
  c.fillStyle = theme.stars ? '#ffffff30' : '#fffb'; for (let i = 0; i < 5; i++) { const x = (((i * .27 - r.sky * .4) % 1.35) + 1.35) % 1.35 * w - w * .15, y = h * (.08 + (i * 37 % 20) / 100); for (const [a, b, q] of [[0, 0, 15], [17, -7, 18], [36, 1, 14]]) { c.beginPath(); c.arc(x + a * u, y + b * u, q * u, 0, 7); c.fill(); } }
  [[theme.hill[1], .13, .7, 5], [theme.hill[0], .08, 1.2, 7]].forEach(([col, amp, sp, f]) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= 24; x++) c.lineTo(x / 24 * w, hor - h * amp * (.55 + .45 * Math.sin(x / 24 * f + r.sky * sp * 6))); c.lineTo(w, h); c.fill(); });
  // 가까운 곳부터 길을 그리고, 언덕 뒤는 가린다
  const pts = []; let x = 0, dx = -seg(base).curve * part;
  for (let i = 0; i <= VIEW; i++) {
    const z = Math.max(60, i * SEG - part * SEG), sc = DEPTH / z;
    pts.push({ z, sc, X: w / 2 + sc * (x - k.x * HALF) * w / 2, Y: Math.round(hor + sc * (CAM + ground - seg(base + i).y) * h * .42), W: sc * HALF * w / 2 });
    x += dx; dx += seg(base + i).curve * 2.6;
  }
  // 굽이에서도 카트가 있는 자리의 길이 화면 가운데에 맞게 옮긴다
  const kq = NEAR / SEG + part, ka = pts[Math.floor(kq)], kb = pts[Math.ceil(kq)], kt = kq % 1, slip = (ka.X * (1 - kt) + kb.X * kt) - (w / 2 - k.x * HALF * DEPTH / NEAR * w / 2);
  for (const p of pts) p.X -= slip;
  let clip = h;
  const quad = (col, a, b, wa, wb, oa = 0, ob = 0) => { c.fillStyle = col; c.beginPath(); c.moveTo(a.X + oa - wa, a.Y); c.lineTo(a.X + oa + wa, a.Y); c.lineTo(b.X + ob + wb, b.Y - 1); c.lineTo(b.X + ob - wb, b.Y - 1); c.fill(); };
  for (let i = 0; i < VIEW; i++) {
    const a = pts[i], b = pts[i + 1], id = ((base + i) % len + len) % len, alt = Math.floor(id / 3) % 2; a.clip = clip;
    if (b.Y >= clip) continue;
    c.fillStyle = theme.grass[alt]; c.fillRect(0, b.Y - 1, w, Math.max(0, Math.min(clip, a.Y) - b.Y));
    quad(theme.edge[alt], a, b, a.W * 1.13, b.W * 1.13); quad(theme.road[alt], a, b, a.W, b.W);
    if (alt) for (const l of [-1 / 3, 1 / 3]) quad(theme.line, a, b, a.W * .018, b.W * .018, a.W * l, b.W * l);
    if (id < 3) for (let q = 0; q < 8; q++) quad((q + id) % 2 ? '#fff' : '#5b4256', a, b, a.W / 8, b.W / 8, a.W * (q / 4 - .875), b.W * (q / 4 - .875));
    clip = b.Y;
  }
  const lap = Math.floor(k.z / track.length) + 1, put = (img, p, off, size, lift = 0) => { const sw = size * p.sc * w / 2, sh = sw * (img.height / img.width || 1), X = p.X + p.W * off, Y = p.Y - lift * p.sc * h * .42; if (Y - sh > p.clip || X + sw < 0 || X - sw > w || sw < 1) return; const cut = Math.max(0, Y - p.clip); if (cut >= sh || !img.width) return; c.drawImage(img, 0, 0, img.width, img.height * (1 - cut / sh), X - sw / 2, Y - sh, sw, sh - cut); };
  const kartAt = Math.floor(k.z / SEG) - base; let drawn = false;
  // 움직이는 것들을 놓일 조각별로 모은다
  const live = {}, add = (z, x, img, size, lift, a) => { const q = (z - cam) / SEG; if (q > 4 && q < VIEW - 1) (live[Math.floor(q)] ??= []).push([q % 1, x, img, size, lift, a]); };
  for (const a of r.race.karts) if (a !== k) add(a.z, a.x, rivals[a.who], 757, -20, a);
  for (const a of r.race.traps) for (const e of [0, 1]) add(a.z + (Math.floor((k.z - a.z) / track.length) + e) * track.length, a.x, itemArt.jelly, 380, 0);
  for (const a of r.race.shots) add(a.z, a.x, itemArt.bubble, 360, 120);
  // 그림은 먼 곳부터. 카트보다 가까운 길가 그림은 화면을 가리므로 빼 준다
  for (let i = VIEW - 1; i > 0; i--) {
    if (!drawn && i <= kartAt) { drawKart(w, h, u); drawn = true; }
    const p = pts[i], raw = base + i, sg = seg(raw);
    if (i >= kartAt) for (const d of sg.side) put(theme.side[d.art % theme.side.length], p, d.x, 760);
    const id = (raw % len + len) % len, L = Math.floor(raw / len) + 1;
    for (const [q, it] of r.at?.[id] ?? []) {
      if (it.type === 'pad') { const b = pts[Math.min(VIEW, i + 2)]; if (b.Y < p.clip) { quad('#53d6ff', p, b, p.W * .2, b.W * .2, p.W * it.x, b.W * it.x); quad('#fff', p, b, p.W * .06, b.W * .06, p.W * it.x, b.W * it.x); } }
      else if (k.gone[q] !== L) put(it.type === 'gift' ? gift : cookie, p, it.x, it.type === 'gift' ? 460 : 400, 50);
    }
    for (const [f, x, img, size, lift, a] of (live[i] ?? []).sort((m, n) => n[0] - m[0])) {
      const b = pts[i + 1], m = { X: p.X + (b.X - p.X) * f, Y: p.Y + (b.Y - p.Y) * f, W: p.W + (b.W - p.W) * f, sc: p.sc + (b.sc - p.sc) * f, clip: p.clip };
      if (a?.spin > 0) { const ww = Math.abs(Math.cos(a.spin * 12)); c.save(); c.translate(m.X + m.W * x, 0); c.scale(Math.max(.15, ww), 1); c.translate(-(m.X + m.W * x), 0); put(img, m, x, size, lift); c.restore(); } else put(img, m, x, size, lift);
      if (a?.shield > 0) put(itemArt.bubble, m, x, size * 1.15, lift - 60);
    }
  }
  if (!r.at) { r.at = {}; track.items.forEach((it, q) => (r.at[it.seg] ??= []).push([q, it])); }
  if (k.boost > .3) { c.strokeStyle = '#fffa'; c.lineWidth = 3 * u; for (let i = 0; i < 9; i++) { const a = i * .7 + k.z * .013, q = w * .34 + (i * 53 % 60) * u; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * q, hor + Math.sin(a) * q * .8); c.lineTo(w / 2 + Math.cos(a) * q * 1.35, hor + Math.sin(a) * q * 1.08); c.stroke(); } }
  const place = k.done ? k.place : placeOf(r.race, k);
  $('#lap').textContent = `${Math.min(track.laps, lap)}/${track.laps} 바퀴 · 쿠키 ${k.cookies}`; $('#clock').textContent = clock(k.time);
  if (place !== r.place) { r.place = place; const e = $('#place'); e.textContent = `${place}등`; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); }
  if (k.item !== r.held) { r.held = k.item; const e = $('#item'); e.disabled = !k.item; e.innerHTML = k.item ? itemSvg(k.item) : ''; e.setAttribute('aria-label', k.item ? `${ITEMS[k.item]} 쓰기` : '아이템 없음'); }
  const all = track.length * track.laps; $('#progress').innerHTML = r.race.karts.slice().reverse().map(a => `<i class="${a === k ? 'me' : ''}" style="bottom:${Math.max(0, Math.min(1, a.z / all)) * 100}%;background:${a === k ? '#ef6f8b' : RIVAL_COLOR[a.who]}"></i>`).join('');
}
function drawKart(w, h, u) {
  const { c, k } = r, size = 96 * u, bob = Math.sin(k.z / 260) * 1.6 * u * Math.min(1, k.v / MAX * 2), y = h * .4 + h * .42 / 1.42 + 8 * u - bob + (Math.abs(k.x) > 1.08 ? Math.sin(k.z / 60) * 3 * u : 0), look = k.steer < -.35 ? 0 : k.steer > .35 ? 2 : 1, img = r.art[look];
  c.save(); c.translate(w / 2, y); c.fillStyle = '#0002'; c.beginPath(); c.ellipse(0, -3 * u, size * .46, 7 * u, 0, 0, 7); c.fill();
  if (k.boost > 0) { c.fillStyle = '#ffb02e'; for (const x of [-22, 22]) { c.beginPath(); c.moveTo((x - 8) * u, -12 * u); c.lineTo(x * u, (8 + Math.random() * 12) * u); c.lineTo((x + 8) * u, -12 * u); c.fill(); } }
  if (k.drift) { c.fillStyle = k.charge > 1.2 ? '#ff5fa2' : k.charge > .55 ? '#38b6ff' : '#ffffffcc'; for (const x of [-34, 34]) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((x - k.drift * Math.random() * 18) * u, -Math.random() * 14 * u, (3 + Math.random() * 4) * u, 0, 7); c.fill(); } }
  c.rotate(k.steer * .05 + k.drift * .13); if (k.spin > 0) c.scale(Math.cos(k.spin * 12) || .1, 1); if (img.width) c.drawImage(img, -size / 2, -size * .97, size, size); c.restore();
  if (k.shield > 0) { c.globalAlpha = k.shield < 1.5 ? .35 + Math.sin(k.shield * 20) * .3 : .8; c.drawImage(itemArt.bubble, w / 2 - size * .62, y - size * 1.08, size * 1.24, size * 1.24); c.globalAlpha = 1; }
  for (const b of r.bits) { c.fillStyle = b.color; c.save(); c.translate(w / 2 + b.x * u, y - 25 * u + b.y * u); c.rotate(b.t * 9); c.fillRect(-b.w * u / 2, -b.w * u / 2, b.w * u, b.w * u); c.restore(); }
}
export default {
  id: 'kart', name: '씽씽! 구름 카트', desc: '친구들과 경주해요', total: TRACKS.length, live: true,
  label: n => `${TRACKS[n - 1].name} ${'●'.repeat(n)}`, gold: () => false, thumb: n => gather(n, 1),
  icon: () => '<svg viewBox="0 0 64 64"><g fill="#3b3446"><rect x="6" y="38" width="12" height="20" rx="5"/><rect x="46" y="38" width="12" height="20" rx="5"/></g><circle cx="32" cy="22" r="17" fill="#fff6f2" stroke="#f0cfd0" stroke-width="2"/><path d="M32 6q0-6 6-6 0 6-6 6" fill="#8fcf8a"/><rect x="11" y="32" width="42" height="22" rx="8" fill="#ef6f8b"/><rect x="21" y="39" width="22" height="7" rx="3" fill="#fff"/></svg>',
  open, leave: close,
  click(d) { if (d.act === 'mode' && r) { s.kartPro = !s.kartPro; persist(); open(r.n); } }, // 조작을 바꾸면 처음부터 다시 달린다
};
