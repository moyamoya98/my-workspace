// 씽씽 구름 카트 화면
import { TRACKS, SEG, MAX, STEP, buildTrack, segAt, clock, cupSpec, goalTimes, FULL, mapPoints, mapPath, POINTS, PARTS, COST } from './kart.js';
import { ITEMS, newRace, stepRace, useItem, placeOf, placeStars, ranking } from './race.js';
import { mochiKart, cheerKart, friendKart, cookie, gift, itemSvg, itemArt, RIVAL_COLOR, THEMES } from './kart-art.js';
import { friend } from './art.js';
import { mochi } from './mochi.js';
import { play, music } from './sound.js';
import { app, $, s, persist, saved, top, buddy, say, toast, deeper, finish } from './ui.js';
const VIEW = 130, HALF = 1000, CAM = 1000, DEPTH = 1.19, NEAR = CAM * DEPTH * 1.42;
let r = null; // 진행 중인 경주
const rivals = {}; // 상대 카트 그림
const keys = { ArrowLeft: -1, ArrowRight: 1 };
// 경주 하나를 연다. cfg: { track, level, solo, best, ghost, done(결과) }
export function openRace(cfg) {
  close(); music('race'); deeper(); scrollTo(0, 0);
  const track = cfg.track, theme = THEMES[track.theme];
  app.innerHTML = `<div id="race"><canvas id="road3d" aria-label="${track.name} 경주 화면"></canvas><div id="rush"></div>${s.flat ? '' : `<div id="grid"><b>${track.name}</b><span>경주장으로 가는 중…</span></div>`}<button data-go="home" class="quit" aria-label="그만두기">✕</button><b id="place"></b><svg id="map" viewBox="0 0 100 100" aria-hidden="true"><path d="${mapPath(track.n)}" class="rim"/><path d="${mapPath(track.n)}" class="lane"/><g id="dots"></g></svg><div id="podium"></div><div id="fuel" aria-label="쿠키 게이지"><span></span><div><i></i></div></div><div id="feed" aria-live="off"></div><div class="hud"><b id="lap"></b><b id="clock"></b></div><div id="big" role="status"></div>
<button class="mode" data-act="mode">조작: ${s.kartPro ? '고수' : '쉬움'}</button><p id="tip">${cfg.tip ?? (s.kartPro ? '굽은 길에서 드리프트를 누르다 떼면 부스트!' : '◀ ▶ 를 누르고 있으면 움직여요. 쿠키 10개를 모으면 무적 대시!')}</p>
${s.kartPro ? `<div class="wheel"><div id="stick" role="slider" aria-label="방향" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" tabindex="0"><span>◀</span><i></i><span>▶</span></div><div class="right"><button id="item" type="button" aria-label="아이템 없음" disabled></button><button id="drift" type="button">드리프트</button></div></div>`
    : '<div class="wheel easy"><button class="turn" data-turn="-1" aria-label="왼쪽">◀</button><button id="item" type="button" aria-label="아이템 없음" disabled></button><button class="turn" data-turn="1" aria-label="오른쪽">▶</button></div>'}</div>`;
  const cv = $('#road3d'), c = s.flat ? cv.getContext('2d') : null;
  const race = newRace(track, cfg.level, Math.random, { up: s.parts, solo: cfg.solo });
  for (const a of race.karts.slice(1)) rivals[a.who] ??= friendKart(a.who, RIVAL_COLOR[a.who])[0];
  r = { cfg, track, trail: [], theme, cv, c, race, k: race.karts[0], place: 0, held: null, input: { steer: 0, drift: false, easy: !s.kartPro }, wait: 3.6, last: 0, acc: 0, bits: [], sky: 0, art: mochiKart(s.wear), cheer: cheerKart(s.wear), party: 0, paper: [], pts: mapPoints(track.n), flag: startFlag(mapPoints(track.n)), shown: '', shake: 0, off: new AbortController(), id: 0, ready: !!s.flat };
  if (!s.flat) scene3d(r);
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
  const fit = () => { if (!r?.c) return r?.three?.size(); const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = b.width * d; cv.height = b.height * d; };
  addEventListener('resize', fit, sig); fit();
  r.id = requestAnimationFrame(frame);
}
// 3D 경주장을 짓는다. 열 수 없는 기기에서는 그림 화면으로 바꾼다
function scene3d(me) {
  const { cfg, track } = me; import('./kart3d.js').then(async m => { await new Promise(f => setTimeout(f, 60)); if (r !== me) return; me.three = m.raceScene(me.cv, { track, hat: s.wear, colors: RIVAL_COLOR, ghost: cfg.ghost, art: itemArt }); me.three.size(); me.three.draw(me, .001, false); me.ready = true; me.last = 0; $('#grid')?.classList.add('off'); })
    .catch(e => { console.warn(e); if (r !== me) return; me.three?.dispose(); me.three = null; const cv = me.cv.cloneNode(); me.cv.replaceWith(cv); me.cv = cv; me.c = cv.getContext('2d'); me.ready = true; $('#grid')?.remove(); dispatchEvent(new Event('resize')); });
}
// 미니맵의 출발선: 길을 가로지르는 바둑판 줄과 깃발
function startFlag(m) {
  const [x, y] = m[0], [a, b] = m[6], deg = Math.atan2(b - y, a - x) * 180 / Math.PI, side = x > 50 ? -1 : 1;
  return `<g transform="translate(${x} ${y}) rotate(${deg})"><rect x="-4" y="-10" width="8" height="20" fill="#fff" stroke="#3b2a3a" stroke-width="1.5"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${i % 2 ? 0 : -4}" y="${-10 + i * 4}" width="4" height="4" fill="#3b2a3a"/>`).join('')}</g><text x="${x + side * 13}" y="${y + 4}" text-anchor="${side > 0 ? 'start' : 'end'}" font-size="12" font-weight="900" fill="#fff" stroke="#5b4256" stroke-width="3" paint-order="stroke">출발</text>`;
}
function fire() {
  if (!r || r.wait > 0) return; const it = useItem(r.race, r.k); if (!it) return;
  play(it === 'rocket' ? 'smash' : 'good'); flash({ rocket: '로켓 슝!', jelly: '젤리 퐁!', bubble: '방울 발사!', shield: '보호막!' }[it]);
}
export function close() { if (!r) return; cancelAnimationFrame(r.id); r.off.abort(); r.three?.dispose(); r = null; }
const big = t => { const e = $('#big'); if (r.shown !== t) { r.shown = t; e.textContent = t; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } };
const flash = t => { const me = r; big(t); setTimeout(() => { if (r === me && r.shown === t) big(''); }, 700); };
function frame(now) {
  if (!r) return;
  if (!r.cv.isConnected) return close(); // 결과 화면으로 넘어갔다
  r.id = requestAnimationFrame(frame);
  const dt = r.last ? Math.min(.1, (now - r.last) / 1000) : 0; r.last = now; if (!r.ready) return; r.acc += dt; // 화면을 껐다 켜면 멈췄던 곳부터
  while (r.acc >= STEP) { r.acc -= STEP; tick(); if (!r) return; }
  if (r.three) { r.three.pace(dt); r.three.draw(r, dt, true); } else render(); hud();
}
function tick() {
  if (r.wait > 0) { const a = Math.ceil(r.wait - .6); r.wait -= STEP; const b = Math.ceil(r.wait - .6); if (r.wait <= 0) return; if (b !== a || !r.shown) { if (b > 0) { big(String(b)); play('tap'); } else if (r.shown !== '출발!') { big('출발!'); play('win'); } } if (r.wait > .6) return; }
  if (r.wait <= 0 && r.shown === '출발!') big('');
  if (r.k.time > 5 && $('#tip')) $('#tip').remove();
  const { k, track, race } = r;
  if (r.cfg.solo && !k.done && r.trail.length <= k.time * 10) r.trail.push([Math.round(k.z), Math.round(k.x * 100)]); // 0.1초마다 발자국
  for (const e of stepRace(race, r.input)) {
    if (e === 'cookie') { play('crack'); navigator.vibrate?.(15); burst('#e0a25c'); }
    else if (e === 'dash') { play('win'); navigator.vibrate?.([40, 30, 40]); flash('무적 대시!'); burst('#ffd36e'); }
    else if (e === 'pad') { play('good'); flash('슝!'); burst('#7fe3ff'); }
    else if (e === 'boost') { play('good'); flash('드리프트 부스트!'); }
    else if (e === 'lap') { play('buy'); flash(k.lap === track.laps ? '마지막 바퀴!' : `${k.lap}바퀴째!`); }
    else if (e === 'gift') play('buy');
    else if (e === 'hit') { play('bad'); navigator.vibrate?.(80); flash('쿠키를 떨어뜨렸어요!'); burst('#d98a3a'); }
    else if (e === 'block') { play('crack'); flash('막았다!'); }
    else if (e === 'got') { play('smash'); flash('명중!'); }
    else if (e === 'bump') play('tap');
    else if (e === 'finish') return done();
  }
  while (race.news.length) { const [who, it] = race.news.shift(), e = $('#feed'); e.innerHTML = `${friend(who)}<b>${it === 'dash' ? '무적 대시!' : `${ITEMS[it]} 사용!`}</b>`; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); }
  if (r.party) { r.party = Math.max(.01, r.party - STEP); for (const q of r.paper) { q.y += q.v * STEP; q.a += STEP * 5; } }
  r.sky += segAt(track, k.z).curve * k.v / MAX * .0016;
  for (const b of r.bits) { b.x += b.vx * STEP; b.y += b.vy * STEP; b.vy += 900 * STEP; b.t -= STEP; } r.bits = r.bits.filter(b => b.t > 0);
}
function burst(color) { if (r.three) { if (color === '#d98a3a') r.three.hit(); return r.three.burst(color); } for (let i = 0; i < 12; i++) r.bits.push({ x: (Math.random() - .5) * 60, y: -20, vx: (Math.random() - .5) * 420, vy: -120 - Math.random() * 320, t: .6, color, w: 5 + Math.random() * 7 }); }
// 결승선: 보상은 바로 저장하고, 화면에서는 잠시 축하한다
const PARTY = 4200;
function done() {
  const { cfg, k, race, trail } = r, order = ranking(race).map(a => a.who), solo = cfg.solo;
  r.party = PARTY / 1000; r.input = { steer: 0, drift: false, easy: true }; k.boost = 0; k.shield = 0; k.top = .4; k.item = '';
  $('#race').classList.add('party'); $('#tip')?.remove(); big(solo ? '도착!' : k.place === 1 ? '1등! 우승!' : `${k.place}등 도착!`);
  $('#podium').innerHTML = solo ? `<p>${clock(k.time)}</p>` : [1, 0, 2].map(i => `<div class="p${i + 1}">${order[i] ? friend(order[i]) : mochi('cheer', 74, s.wear)}<b>${i + 1}</b></div>`).join('') + (k.place > 3 ? '<p>끝까지 달린 모찌, 멋져요!</p>' : '');
  navigator.vibrate?.([60, 60, 120]); play('win');
  const n = solo || k.place <= 3 ? 90 : 45, C = ['#ff6f91', '#ffd36e', '#7fd0c0', '#8fc3ff', '#c3a6ff', '#ffffff'];
  r.paper = Array.from({ length: n }, (_, i) => ({ x: Math.random(), y: .35 - Math.random() * 1.3, v: .28 + Math.random() * .3, w: 5 + Math.random() * 6, a: Math.random() * 6, c: C[i % 6] }));
  cfg.done({ place: k.place, time: k.time, cookies: k.cookies, order, trail });
}
const record = (n, t) => { const best = !s.kart[n] || t < s.kart[n]; if (best) s.kart[n] = Math.round(t * 100) / 100; return best; };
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
  const put = (img, p, off, size, lift = 0) => { const sw = size * p.sc * w / 2, sh = sw * (img.height / img.width || 1), X = p.X + p.W * off, Y = p.Y - lift * p.sc * h * .42; if (Y - sh > p.clip || X + sw < 0 || X - sw > w || sw < 1) return; const cut = Math.max(0, Y - p.clip); if (cut >= sh || !img.width) return; c.drawImage(img, 0, 0, img.width, img.height * (1 - cut / sh), X - sw / 2, Y - sh, sw, sh - cut); };
  const kartAt = Math.floor(k.z / SEG) - base; let drawn = false;
  // 움직이는 것들을 놓일 조각별로 모은다
  const live = {}, add = (z, x, img, size, lift, a) => { const q = (z - cam) / SEG; if (q > 4 && q < VIEW - 1) (live[Math.floor(q)] ??= []).push([q % 1, x, img, size, lift, a]); };
  for (const a of r.race.karts) if (a !== k) add(a.z, a.x, rivals[a.who], 757, -20, a);
  const gh = r.cfg.ghost, gt = k.time * 10, ga = gh?.[Math.floor(gt)], gb = gh?.[Math.floor(gt) + 1];
  if (ga && gb) add(ga[0] + (gb[0] - ga[0]) * (gt % 1), (ga[1] + (gb[1] - ga[1]) * (gt % 1)) / 100, r.art[1], 757, -20, { ghost: true });
  for (const a of r.race.traps) for (const e of [0, 1]) add(a.z + (Math.floor((k.z - a.z) / track.length) + e) * track.length, a.x, itemArt.jelly, 380, 0);
  for (const a of r.race.shots) add(a.z, a.x, itemArt.bubble, 360, 120);
  // 그림은 먼 곳부터. 카트보다 가까운 길가 그림은 화면을 가리므로 빼 준다
  for (let i = VIEW - 1; i > 0; i--) {
    if (!drawn && i <= kartAt) { drawKart(w, h, u); drawn = true; }
    const p = pts[i], raw = base + i, sg = seg(raw);
    if (i >= kartAt) for (const d of sg.side) put(theme.side[d.art % theme.side.length], p, d.x, 760);
    const id = (raw % len + len) % len;
    for (const [q, it] of r.at?.[id] ?? []) {
      if (it.type === 'pad') { const b = pts[Math.min(VIEW, i + 2)]; if (b.Y < p.clip) { quad('#53d6ff', p, b, p.W * .2, b.W * .2, p.W * it.x, b.W * it.x); quad('#fff', p, b, p.W * .06, b.W * .06, p.W * it.x, b.W * it.x); } }
      else if (!(r.race.bag.until[q] > r.race.bag.now)) put(it.type === 'gift' ? gift : cookie, p, it.x, it.type === 'gift' ? 460 : 400, 50);
    }
    for (const [f, x, img, size, lift, a] of (live[i] ?? []).sort((m, n) => n[0] - m[0])) {
      const b = pts[i + 1], m = { X: p.X + (b.X - p.X) * f, Y: p.Y + (b.Y - p.Y) * f, W: p.W + (b.W - p.W) * f, sc: p.sc + (b.sc - p.sc) * f, clip: p.clip };
      c.globalAlpha = a?.ghost ? .45 : 1;
      if (a?.spin > 0) { const ww = Math.abs(Math.cos(a.spin * 12)); c.save(); c.translate(m.X + m.W * x, 0); c.scale(Math.max(.15, ww), 1); c.translate(-(m.X + m.W * x), 0); put(img, m, x, size, lift); c.restore(); } else put(img, m, x, size, lift);
      if (a?.who) { // 먹은 쿠키와 들고 있는 아이템을 머리 위에 보여 준다
        if (a.dash > 0) { c.globalAlpha = .5 + Math.sin(a.dash * 30) * .3; c.fillStyle = '#ffe45c'; c.beginPath(); c.arc(m.X + m.W * x, m.Y - size * m.sc * w * .27, size * m.sc * w * .32, 0, 7); c.fill(); c.globalAlpha = 1; put(img, m, x, size, lift); }
        if (a.nom > 0) put(cookie, m, x, 260, 440 + (.5 - a.nom) * 260); else if (a.item) put(itemArt[a.item], m, x, 290, 440);
      }
      if (a?.shield > 0) put(itemArt.bubble, m, x, size * 1.15, lift - 60);
      c.globalAlpha = 1;
    }
  }
  if (!r.at) { r.at = {}; track.items.forEach((it, q) => (r.at[it.seg] ??= []).push([q, it])); }
  if (k.boost > .3) { c.strokeStyle = '#fffa'; c.lineWidth = 3 * u; for (let i = 0; i < 9; i++) { const a = i * .7 + k.z * .013, q = w * .34 + (i * 53 % 60) * u; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * q, hor + Math.sin(a) * q * .8); c.lineTo(w / 2 + Math.cos(a) * q * 1.35, hor + Math.sin(a) * q * 1.08); c.stroke(); } }
  for (const q of r.paper) { if (q.y < 0 || q.y > 1) continue; c.save(); c.translate((q.x + Math.sin(q.a) * .02) * w, q.y * h); c.rotate(q.a); c.scale(1, Math.cos(q.a * 1.7)); c.fillStyle = q.c; c.fillRect(-q.w * u / 2, -q.w * u / 2, q.w * u, q.w * u); c.restore(); }
}
function hud() {
  const { k, track } = r, lap = Math.floor(k.z / track.length) + 1, rush = k.boost > .3 && !r.party; if (rush !== r.rush) { r.rush = rush; $('#rush').classList.toggle('on', rush); }
  const place = k.done ? k.place : placeOf(r.race, k);
  $('#lap').textContent = `${Math.min(track.laps, lap)}/${track.laps} 바퀴`;
  const fuel = k.dash > 0 ? Math.ceil(k.dash / 2.4 * FULL) : k.fuel; if (fuel !== r.fuel) { r.fuel = fuel; const e = $('#fuel'); e.classList.toggle('on', k.dash > 0); e.querySelector('i').style.width = `${fuel / FULL * 100}%`; e.querySelector('span').textContent = k.dash > 0 ? '무적 대시!' : `쿠키 ${fuel}/${FULL}`; } $('#clock').textContent = clock(k.time);
  if (r.cfg.solo) { if (!r.place) { r.place = 1; $('#place').textContent = '타임어택'; $('#place').classList.add('small'); } }
  else if (place !== r.place) { r.place = place; const e = $('#place'); e.textContent = `${place}등`; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); }
  if (k.item !== r.held) { r.held = k.item; const e = $('#item'); e.disabled = !k.item; e.innerHTML = k.item ? itemSvg(k.item) : ''; e.setAttribute('aria-label', k.item ? `${ITEMS[k.item]} 쓰기` : '아이템 없음'); }
  const dot = (a, me, col) => { const [x, y] = r.pts[Math.floor((a % track.length) / SEG)]; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${me ? 7.5 : 4.5}" fill="${col}" stroke="#fff" stroke-width="${me ? 2.5 : 1.5}"/>`; };
  $('#dots').innerHTML = r.flag + r.race.karts.slice().reverse().map(a => dot(a.z, a === k, a === k ? '#ff3d6e' : RIVAL_COLOR[a.who])).join('');
}
function drawKart(w, h, u) {
  const { c, k } = r, size = 96 * u, bob = Math.sin(k.z / 260) * 1.6 * u * Math.min(1, k.v / MAX * 2), y = h * .4 + h * .42 / 1.42 + 8 * u - bob + (Math.abs(k.x) > 1.08 ? Math.sin(k.z / 60) * 3 * u : 0), look = k.steer < -.35 ? 0 : k.steer > .35 ? 2 : 1, img = r.party ? r.cheer : r.art[look], hop = r.party ? Math.abs(Math.sin(r.party * 6)) * 20 * u : 0;
  if (k.dash > 0) { const q = c.createRadialGradient(w / 2, y - size * .5, size * .2, w / 2, y - size * .5, size * .85), hue = k.dash * 500 % 360; q.addColorStop(0, `hsl(${hue} 100% 75%)`); q.addColorStop(1, `hsl(${hue} 100% 75% / 0)`); c.fillStyle = q; c.fillRect(w / 2 - size, y - size * 1.4, size * 2, size * 1.8); }
  c.save(); c.translate(w / 2, y); c.fillStyle = '#0002'; c.beginPath(); c.ellipse(0, -3 * u, size * .46, 7 * u, 0, 0, 7); c.fill();
  if (k.boost > 0) { c.fillStyle = '#ffb02e'; for (const x of [-22, 22]) { c.beginPath(); c.moveTo((x - 8) * u, -12 * u); c.lineTo(x * u, (8 + Math.random() * 12) * u); c.lineTo((x + 8) * u, -12 * u); c.fill(); } }
  if (k.drift) { c.fillStyle = k.charge > 1.2 ? '#ff5fa2' : k.charge > .55 ? '#38b6ff' : '#ffffffcc'; for (const x of [-34, 34]) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((x - k.drift * Math.random() * 18) * u, -Math.random() * 14 * u, (3 + Math.random() * 4) * u, 0, 7); c.fill(); } }
  c.rotate(k.steer * .05 + k.drift * .13); if (k.spin > 0) c.scale(Math.cos(k.spin * 12) || .1, 1); if (img.width) c.drawImage(img, -size / 2, -size * .97 - hop, size, size); c.restore();
  if (k.shield > 0) { c.globalAlpha = k.shield < 1.5 ? .35 + Math.sin(k.shield * 20) * .3 : .8; c.drawImage(itemArt.bubble, w / 2 - size * .62, y - size * 1.08, size * 1.24, size * 1.24); c.globalAlpha = 1; }
  for (const b of r.bits) { c.fillStyle = b.color; c.save(); c.translate(w / 2 + b.x * u, y - 25 * u + b.y * u); c.rotate(b.t * 9); c.fillRect(-b.w * u / 2, -b.w * u / 2, b.w * u, b.w * u); c.restore(); }
}
const ICON = '<svg viewBox="0 0 64 64"><g fill="#3b3446"><rect x="6" y="38" width="12" height="20" rx="5"/><rect x="46" y="38" width="12" height="20" rx="5"/></g><circle cx="32" cy="22" r="17" fill="#fff6f2" stroke="#f0cfd0" stroke-width="2"/><path d="M32 6q0-6 6-6 0 6-6 6" fill="#8fcf8a"/><rect x="11" y="32" width="42" height="22" rx="8" fill="#ef6f8b"/><rect x="21" y="39" width="22" height="7" rx="3" fill="#fff"/></svg>';
const badge = (x, y) => ICON.replace('</svg>', `<circle cx="51" cy="13" r="12" fill="${x}" stroke="#fff" stroke-width="3"/><text x="51" y="18" font-size="14" font-weight="900" text-anchor="middle" fill="#fff">${y}</text></svg>`);
const leave = () => close();
const mode = d => { if (d.act === 'mode' && r) { s.kartPro = !s.kartPro; persist(); openRace(r.cfg); } }; // 조작을 바꾸면 처음부터 다시 달린다
const map = n => { const h = THEMES[TRACKS[n - 1].theme]; return `<svg class="scene" viewBox="0 0 100 100" role="img" aria-label="${TRACKS[n - 1].name} 지도"><rect width="100" height="100" fill="${h.grass[0]}"/><path d="${mapPath(n)}" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="${mapPath(n)}" fill="none" stroke="${h.edge[1]}" stroke-width="4" stroke-linejoin="round"/></svg>`; };
const dots = n => '●'.repeat(Math.ceil(n / 2));
// 1등을 놓쳤고 강화할 코인이 있으면 차고로 안내한다
const tuneUp = place => place > 1 && Object.keys(PARTS).some(k => COST[s.parts[k]] <= s.coins) ? '<button class="party-door" data-go="garage"><b>카트를 강화할 수 있어요!</b><small>차고에서 더 빠르게</small></button>' : '';
export const testKart = () => r;
export const kart = {
  id: 'kart', name: '씽씽! 구름 카트', desc: '친구들과 경주해요', total: TRACKS.length, live: true,
  label: n => `${TRACKS[n - 1].name} ${dots(n)}`, gold: () => false, thumb: map, icon: () => ICON,
  open: n => openRace({ track: buildTrack(n), level: n, done(o) {
    const t = TRACKS[n - 1]; record(n, o.time);
    finish('kart', n, placeStars(o.place), { xp: t.xp, coins: t.coins + Math.min(20, Math.floor(o.cookies / 3)) }, `${o.place}등! ${clock(o.time)}`, PARTY, tuneUp(o.place));
  } }),
  leave, click: mode,
};
export const time = {
  id: 'time', name: '타임어택', desc: '어제의 나와 겨뤄요', total: TRACKS.length, live: true,
  label: n => { const [a] = goalTimes(buildTrack(n)); return `목표 ${clock(a)}`; }, gold: () => false, thumb: map, icon: () => badge('#5cb3ec', '⏱'),
  open(n) {
    const t = buildTrack(n), track = { ...t, items: t.items.filter(i => i.type !== 'gift') }, old = s.ghosts[n], goal = goalTimes(track);
    openRace({ track, level: 1, solo: true, ghost: old?.trail, tip: `별 3개 ${clock(goal[0])}${old ? ` · 내 기록 ${clock(old.time)}` : ''}`, done(o) {
      const best = !old || o.time < old.time; if (best) s.ghosts[n] = { time: Math.round(o.time * 100) / 100, trail: o.trail };
      const d = TRACKS[n - 1]; finish('time', n, o.time <= goal[0] ? 3 : o.time <= goal[1] ? 2 : 1, { xp: Math.round(d.xp * .7), coins: Math.round(d.coins * .7) }, `${clock(o.time)}${best ? ' 새 기록!' : ''}`, PARTY);
    } });
  },
  leave, click: mode,
};
const NAMES = { 0: '모찌', 3: '개구리', 5: '고양이', 1: '딸기', 4: '고래', 9: '당근' };
export const cup = {
  id: 'cup', name: '구름섬 컵 대회', desc: '여러 경주의 점수를 모아요', total: 15,
  label: n => cupSpec(n).name, gold: n => n % 5 === 0, icon: () => badge('#f2b705', '★'),
  thumb: n => `<svg class="scene" viewBox="0 0 100 100" role="img" aria-label="${cupSpec(n).name} 우승컵"><rect width="100" height="100" fill="${['#e2f4ff', '#fff3c9', '#efe4ff'][Math.floor((n - 1) / 5)]}"/><path d="M28 14h44v22q0 24-22 26-22-2-22-26z" fill="#ffc928" stroke="#d99400" stroke-width="3"/><path d="M28 20H14q0 22 18 24M72 20h14q0 22-18 24" fill="none" stroke="#d99400" stroke-width="5"/><path d="M45 60h10v14h12v8H33v-8h12z" fill="#d99400"/><use href="#f${(n * 2) % 9 + 1}" x="38" y="20" width="24" height="24"/></svg>`,
  create: n => ({ n, leg: 0, points: { 0: 0, 3: 0, 5: 0, 1: 0, 4: 0, 9: 0 } }),
  open() {
    const g = saved('cup'), c = cupSpec(g.n); close(); deeper(); scrollTo(0, 0);
    const rows = Object.entries(g.points).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    app.innerHTML = `${top(c.name)}${buddy}<div class="table">${rows.map(([w, p], i) => `<p class="${w === '0' ? 'me' : ''}"><b>${i + 1}</b>${w === '0' ? mochi('happy', 40, s.wear) : friend(+w)}<span>${NAMES[w]}</span><b>${p}점</b></p>`).join('')}</div>
<div class="legs">${c.legs.map((t, i) => `<span class="${i < g.leg ? 'done' : i === g.leg ? 'now' : ''}">${i + 1}. ${TRACKS[t - 1].name}</span>`).join('')}</div><button class="main" data-act="race">${g.leg + 1}번째 경주 시작</button>`;
    say('happy', g.leg ? '다음 경주도 힘내요!' : `${c.legs.length}번 달려서 점수를 가장 많이 모으면 우승!`);
  },
  leave,
  click(d) {
    mode(d); if (d.act !== 'race' || r) return;
    const g = saved('cup'), c = cupSpec(g.n), t = buildTrack(c.legs[g.leg]);
    openRace({ track: { ...t, speed: t.speed * c.mul }, level: c.level, tip: `${c.name} · ${g.leg + 1}/${c.legs.length} 경주`, done(o) {
      o.order.forEach((w, i) => { g.points[w] += POINTS[i]; }); g.leg++;
      if (g.leg >= c.legs.length) { const place = 1 + Object.entries(g.points).filter(([w, p]) => w !== '0' && p > g.points[0]).length; return finish('cup', g.n, placeStars(place), c, place === 1 ? `${c.name} 우승!` : `${c.name} ${place}등!`, PARTY); }
      persist(); const me = r; setTimeout(() => { if (r === me) cup.open(); }, PARTY);
    } });
  },
};
// 카트 차고
export function garage() {
  deeper();
  app.innerHTML = `${top('카트 차고')}<section class="hero">${ICON.replace('<svg', '<svg width="150" height="150"')}<p>코인으로 모찌의 카트를 튼튼하게!</p></section><div class="badges">${Object.entries(PARTS).map(([k, [name, what]]) => { const lv = s.parts[k], cost = COST[lv]; return `<section><b>${name} ${lv}단계</b><small>${what} 올리기</small><div class="bar"><i style="width:${lv * 20}%"></i></div><button class="main" data-part="${k}" ${cost ? '' : 'disabled'}>${cost ? `${cost} 코인으로 강화` : '최고 단계!'}</button></section>`; }).join('')}</div>`;
}
export function upgrade(k) {
  const cost = COST[s.parts[k]]; if (!cost) return;
  if (s.coins < cost) return toast(`코인이 ${cost - s.coins}개 더 필요해요`);
  s.coins -= cost; s.parts[k]++; persist(); play('buy'); garage(); toast(`${PARTS[k][0]} ${s.parts[k]}단계가 됐어요!`);
}
