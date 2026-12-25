// 미니게임 그림. c는 가로 100, 세로 150 크기로 맞춰진 캔버스
import { MINIS } from './mini.js';
import { mochiPic } from './mochi.js';
import { load } from './art.js';
const pals = Array.from({ length: 9 }, (_, i) => load(`f${i + 1}`));
export const pal = k => pals[k - 1];
export const faces = hat => Object.fromEntries(['happy', 'think', 'cheer', 'oops'].map(m => [m, Object.assign(load(mochiPic(m, hat).slice(4, -5)), { zoom: 1.3 })]));
const cookie = load('t-cookie'), chili = load('t-chili'), hog = load('p-chest'), gold = load('t-gold'), catBack = load('p-catback'), catFront = load('p-catlook');
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const put = (c, img, x, y, w, h = w) => { if (!img.width) return; const z = img.zoom ?? 1; c.drawImage(img, x - w * z / 2, y - h * z / 2, w * z, h * z); };
// 발밑 그림자
const shade = (c, x, y, w) => { c.fillStyle = '#2a184038'; c.beginPath(); c.ellipse(x, y, w, w * .24, 0, 0, 7); c.fill(); };
const text = (c, t, x, y, size, col = '#5b4256', edge = '#fff') => { c.font = `900 ${size}px system-ui,sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = size * .28; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
// 간식: 고양이는 생선·우유, 토끼는 당근·딸기
const SNACK = ['t-fish', 't-carrot', 't-milk', 't-berry'].map(load);
const kitty = load('f5'), hare = load('p-bunny');
const storm = load('p-storm');
const mug = load('t-cup');
const BALL = { 0: '#ffd84d', 1: '#ff8a94', 5: '#7fc4ff', 3: '#8fd98a', 7: '#c9a2f5' };
const balloon = (c, x, y, r, col) => { c.strokeStyle = '#8a6a80'; c.lineWidth = .7; c.beginPath(); c.moveTo(x, y + r); c.quadraticCurveTo(x + 3, y + r + 6, x, y + r + 12); c.stroke(); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, r, r * 1.15, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x - 2, y + r * 1.15 + 2.5); c.lineTo(x, y + r * 1.1); c.lineTo(x + 2, y + r * 1.15 + 2.5); c.fill(); c.fillStyle = '#fff9'; c.beginPath(); c.ellipse(x - r * .45, y - r * .6, r * .2, r * .32, .5, 0, 7); c.fill(); };
// 게임마다 뒤에 깔리는 3D 풍경
export const SKY = Object.fromEntries(Object.entries({ catch: 'meadow', mole: 'meadow', rope: 'candy', stack: 'sunset', ice: 'snow', freeze: 'autumn', pop: 'sea', echo: 'night', claw: 'candy', fly: 'sea', sort: 'autumn', cups: 'forest' }).map(([k, v]) => [k, `bp-${v}`]));
export const DRAW = {
  catch(c, g, f) {
    shade(c, g.x, 138, 13); for (const o of g.things) put(c, o.type === 'chili' ? chili : o.type === 'gold' ? gold : cookie, o.x, o.y, 14);
    put(c, f[g.stun ? 'oops' : 'happy'], g.x, 125, 30, 27);
  },
  mole(c, g) {
    g.holes.forEach((h, i) => { const [x, y] = MINIS.mole.at(i); c.fillStyle = '#7a5232'; c.beginPath(); c.ellipse(x, y + 9.4, 13.6, 5.8, 0, 0, 7); c.fill(); c.fillStyle = '#4a2f1c'; c.beginPath(); c.ellipse(x, y + 9, 11.8, 4.5, 0, 0, 7); c.fill(); if (!h) return;
      const up = Math.min(1, h.t * 7, (g.stay - h.t) * 7), k = h.hit ? 1 + (.25 - h.hit) * 2 : 1; c.save(); c.beginPath(); c.rect(x - 20, y - 30, 40, 40); c.clip(); c.globalAlpha = h.hit ? h.hit * 4 : 1; put(c, h.type === 'hog' ? hog : h.type === 'gold' ? gold : pal(h.who), x, y - 3 + (1 - up) * 24, 23 * k); c.restore(); });
  },
  rope(c, g, f) {
    [18, 34, 84].forEach(x => shade(c, x, 125, 7)); shade(c, 58, 127, 12);
    const a = g.phase * Math.PI * 2, y = 82 + Math.cos(a) * 46, front = Math.sin(a) < 0, line = () => { c.strokeStyle = '#e8486a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(3, 84); c.quadraticCurveTo(50, y * 2 - 84, 97, 84); c.stroke(); };
    if (!front) line();
    const hop = t => t > 0 ? Math.sin(t / .56 * Math.PI) * 19 : 0;
    g.rivals.forEach((r, i) => { c.globalAlpha = r.out ? .3 : 1; put(c, pal(r.who), [18, 34, 84][i], (r.out ? 140 : 116) - hop(r.air), 17); }); c.globalAlpha = 1;
    put(c, f[g.air ? 'cheer' : 'happy'], 58, 114 - hop(g.air), 29, 26); if (front) line();
    for (let i = 0; i < 3; i++) { c.globalAlpha = i < g.lives ? 1 : .2; c.fillStyle = '#ff5277'; const x = 40 + i * 10; c.beginPath(); c.moveTo(x, 26); c.bezierCurveTo(x - 8, 20, x - 3, 14, x, 19); c.bezierCurveTo(x + 3, 14, x + 8, 20, x, 26); c.fill(); } c.globalAlpha = 1;
  },
  stack(c, g, f) {
    const H = 9, n = g.blocks.length, base = 128 + Math.max(0, n - 7) * H, C = ['#ffb3c8', '#fff1f4', '#b9e8b0', '#ffe39a', '#cdbdff'];
    box(c, -60, base + H, 220, 300, 0, '#b99bd6');
    const slab = (b, y, i) => { box(c, b.x - b.w / 2, y, b.w, H - .7, 3, C[i % 5]); c.fillStyle = '#fff8'; c.fillRect(b.x - b.w / 2 + 2, y + 1.4, Math.max(0, b.w - 4), 1.4); };
    g.blocks.forEach((b, i) => slab(b, base - i * H, i)); if (!g.over) slab(g.now, base - n * H - 5, n);
    for (const q of g.cuts) { c.globalAlpha = 1 - q.t; slab(q, base - (n - 1) * H + q.t * q.t * 120, n - 1); } c.globalAlpha = 1;
    put(c, f.happy, g.blocks.at(-1).x, base - n * H - 21, 20, 18);
  },
  ice(c, g, f) {
    shade(c, 50, 119, 32); const hot = g.hot > 0, d = 1 - g.hp / g.max;
    put(c, pal(g.who), 50, 84, 38); c.globalAlpha = .58; box(c, 21, 52, 58, 66, 9, hot ? '#ff6b52' : '#9bdcfb'); c.globalAlpha = 1; c.fillStyle = '#fff9'; c.beginPath(); c.moveTo(27, 60); c.lineTo(44, 57); c.lineTo(27, 84); c.fill();
    c.strokeStyle = hot ? '#fff0c9' : '#fff'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < Math.round(d * 7); i++) { const a = i * 2.4 + 1; c.moveTo(50 + Math.cos(a) * 5, 84 + Math.sin(a) * 5); c.lineTo(50 + Math.cos(a + .25) * 15, 84 + Math.sin(a + .25) * 17); c.lineTo(50 + Math.cos(a) * 27, 84 + Math.sin(a) * 31); } c.stroke();
    if (hot) text(c, '앗 뜨거! 멈춰요', 50, 40, 9, '#d92525'); put(c, f[g.stun ? 'oops' : hot ? 'think' : 'cheer'], 50, 134, 26, 23);
  },
  freeze(c, g, f) {
    box(c, -60, 60, 220, 82, 0, '#ffffff70'); box(c, 86, 46, 3, 96, 0, '#fff'); const look = g.cat === 'look', shake = g.cat === 'turn' ? Math.sin(g.t * 50) * 1.4 : 0;
    put(c, look ? catFront : catBack, 50 + shake, 24, 38, 34); text(c, look ? '멈춰!' : g.cat === 'turn' ? '돌아본다…' : '지금 달려요!', 50, 54, 8, look ? '#d92525' : g.cat === 'turn' ? '#c46a00' : '#2f7d32');
    const lane = (img, pos, y, run, shame, w, h) => { c.strokeStyle = '#a5cf86'; c.lineWidth = .8; c.beginPath(); c.moveTo(4, y + 10); c.lineTo(96, y + 10); c.stroke(); put(c, img, 9 + pos * .8 + (shame ? Math.sin(shame * 40) : 0), y - (run ? Math.abs(Math.sin(g.t * 12)) * 3 : 0), w, h); };
    g.rivals.forEach((r, i) => lane(pal(r.who), r.pos, 70 + i * 20, r.run, r.shame, 14)); lane(f[g.shame ? 'oops' : g.run ? 'cheer' : 'think'], g.pos, 131, g.run, g.shame, 23, 21);
  },
  pop(c, g, f) {
    for (const o of g.things) { balloon(c, o.x, o.y, 11, BALL[o.who]); put(c, o.who ? pal(o.who) : gold, o.x, o.y + .5, 15); }
    box(c, 27, 17, 46, 23, 9, '#fffaf2'); c.strokeStyle = '#ff8fae'; c.lineWidth = 1.4; c.stroke(); balloon(c, 40, 28, 7.5, BALL[g.want]); put(c, pal(g.want), 40, 28.5, 11); text(c, '이 친구!', 59, 31, 6); put(c, f.happy, 50, 142, 24, 21);
  },
  echo(c, g, f) {
    const show = g.mode === 'show', who = [1, 5, 3, 7]; text(c, show ? '잘 보세요…' : g.mode === 'copy' ? '따라 해 봐요!' : '', 50, 36, 9, show ? '#7a3fd0' : '#1f7a4a');
    who.forEach((w, i) => { const [x, y] = MINIS.echo.at(i), on = g.lit === i || (g.glow && g.tap === i), k = on ? 1.1 : 1; if (on) { c.fillStyle = '#fff6'; c.beginPath(); c.arc(x, y, 25, 0, 7); c.fill(); } c.globalAlpha = on ? 1 : show ? .5 : .85; box(c, x - 19 * k, y - 17 * k, 38 * k, 34 * k, 10, on ? '#fff' : BALL[w]); c.globalAlpha = on || !show ? 1 : .6; put(c, pal(w), x, y, 25 * k); c.globalAlpha = 1; });
    for (let i = 0; i < g.len; i++) { c.fillStyle = i < g.at ? '#ffe066' : '#fff5'; c.beginPath(); c.arc(50 + (i - (g.len - 1) / 2) * 7, 44.5, 2.2, 0, 7); c.fill(); } put(c, f[g.mode === 'copy' ? 'cheer' : 'think'], 50, 139, 25, 22);
  },
  claw(c, g, f) {
    box(c, -60, 16, 220, 7, 0, '#d9688c'); box(c, -60, 118, 220, 60, 0, '#b98ad0'); box(c, -60, 114, 220, 6, 0, '#7d5a9c'); c.fillStyle = '#ffffff55'; for (let i = -1; i < 9; i++) c.fillRect(i * 16 - (g.t * g.belt) % 16, 115.5, 7, 3);
    const y = 34 + g.y * 66, toy = (o, x, q) => put(c, o.type === 'hog' ? hog : o.type === 'gold' ? gold : pal(o.who), x, q, 18); for (const o of g.things) if (o !== g.got) toy(o, o.x, 105);
    if (g.mode === 'move') { c.strokeStyle = '#ffffffaa'; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(g.x, 44); c.lineTo(g.x, 96); c.stroke(); c.setLineDash([]); }
    if (g.got) toy(g.got, g.x, y + 7); c.strokeStyle = '#6a5a86'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(g.x, 20); c.lineTo(g.x, y - 6); c.stroke(); box(c, g.x - 6, y - 9, 12, 6, 2.5, '#5b4b86'); const w = g.mode === 'up' && g.got ? 7 : 10; c.lineWidth = 2.4; c.lineCap = 'round'; c.strokeStyle = '#5b4b86'; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(g.x + s * 4, y - 4); c.quadraticCurveTo(g.x + s * (w + 4), y + 2, g.x + s * w * .7, y + 12); } c.stroke(); put(c, f[g.got ? 'cheer' : 'happy'], 50, 136, 28, 25);
  },
  fly(c, g, f) {
    c.fillStyle = '#ffffffb0'; for (let i = 0; i < 6; i++) { const x = ((i * 47 - g.t * g.run * .35) % 180 + 180) % 180 - 40, y = 30 + (i * 37) % 100; c.beginPath(); c.ellipse(x, y, 13, 5, 0, 0, 7); c.ellipse(x + 7, y - 4, 7, 5, 0, 0, 7); c.fill(); }
    for (const o of g.things) o.type === 'storm' ? put(c, storm, o.x, o.y, 25) : put(c, gold, o.x, o.y, o.type === 'gold' ? 17 : 10);
    c.globalAlpha = g.safe && Math.sin(g.t * 40) > 0 ? .45 : 1; balloon(c, 27, g.y - 17, 9, '#ff6f91'); put(c, f[g.safe > .7 ? 'oops' : g.up ? 'cheer' : 'happy'], 27, g.y + 3, 23, 21); c.globalAlpha = 1;
  },
  sort(c, g, f) {
    [0, 1].forEach(i => { const w = g.side[i], x = i ? 80 : 20; box(c, i ? 53 : -40, 50, 87, 62, 10, w ? '#ffb9cc' : '#a9c8f5'); put(c, w ? hare : kitty, x, 82, 32); for (let k = 0; k < g.kinds / 2; k++) { c.fillStyle = '#fffaf2'; c.beginPath(); c.arc(x + (k - (g.kinds / 2 - 1) / 2) * 15, 57, 7.5, 0, 7); c.fill(); put(c, SNACK[w + k * 2], x + (k - (g.kinds / 2 - 1) / 2) * 15, 57, 11); } text(c, i ? '▶' : '◀', x, 108, 8, '#fff', '#5b4256'); });
    g.line.slice(1, 4).reverse().forEach((k, i, a) => put(c, SNACK[k], 50, 27 + (i - (a.length - 1)) * 8 + 5 - g.slide * 4, 9)); c.globalAlpha = g.stun ? .5 : 1; c.fillStyle = '#fffaf2'; c.beginPath(); c.arc(50, 128, 13, 0, 7); c.fill(); put(c, SNACK[g.line[0]], 50, 128, 21 - g.slide * 5); c.globalAlpha = 1; for (const o of g.fly) put(c, SNACK[o.k], 50 + (o.i ? 30 : -30) * o.t, 128 - 44 * o.t, 18 * (1 - o.t * .4)); if (g.stun) put(c, f.oops, 82, 134, 22, 20); else put(c, f.happy, 82, 134, 22, 20);
  },
  cups(c, g, f) {
    box(c, -60, 108, 220, 60, 0, '#d99a62'); box(c, -60, 108, 220, 4, 0, '#efbd86'); const M = MINIS.cups, m = g.move, order = g.pos.map((_, i) => i).sort((a, b) => (m?.b === a ? 1 : 0) - (m?.b === b ? 1 : 0)); let at = {};
    order.forEach(i => { let x = M.x(g, g.pos[i]), y = 95; if (m && (i === m.a || i === m.b)) { const to = M.x(g, g.pos[i === m.a ? m.b : m.a]), e = m.t * m.t * (3 - 2 * m.t); x += (to - x) * e; y += Math.sin(e * Math.PI) * (i === m.b ? 9 : -9); } at[i] = [x, y]; });
    const lift = i => g.mode === 'show' && i === g.cookie ? Math.min(1, g.clock * 5, (1.05 - g.clock) * 6) : g.mode === 'open' && (i === g.pick || i === g.cookie) ? Math.min(1, (.9 - g.clock) * 6) : 0; if (g.mode === 'show' || g.mode === 'open') put(c, cookie, at[g.cookie][0], 101, 13);
    order.sort((a, b) => at[a][1] - at[b][1]).forEach(i => put(c, mug, at[i][0], at[i][1] - lift(i) * 27, 26)); text(c, { show: '쿠키를 잘 봐요', mix: '눈으로 따라가요…', pick: '어느 컵일까?', open: '' }[g.mode], 50, 44, 8.5); put(c, f[g.mode === 'pick' ? 'think' : g.mode === 'open' && g.pick !== g.cookie ? 'oops' : 'happy'], 50, 134, 28, 25);
  },
};
