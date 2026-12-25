// 미니게임 그림. c는 가로 100, 세로 150 크기로 맞춰진 캔버스
import { MINIS } from './mini.js';
import { mochi } from './mochi.js';
import { FRIENDS } from './art.js';
import { image, cookie } from './kart-art.js';
const pals = FRIENDS.map(([, d]) => image(64, 64, d));
export const pal = k => pals[k - 1];
export const faces = hat => Object.fromEntries(['happy', 'think', 'cheer', 'oops'].map(m => [m, image(200, 180, mochi(m, 200, hat))]));
const chili = image(64, 64, '<path d="M20 16q30-6 32 12 0 24-40 32 18-16 14-28-8-4-6-16z" fill="#e02b3c" stroke="#8f1220" stroke-width="3"/><path d="M22 18q0-12-10-14" fill="none" stroke="#3f9142" stroke-width="6" stroke-linecap="round"/>');
const hog = image(64, 64, '<path d="M4 44L10 30 6 22l12-2 2-14 11 8 9-10 5 12 13-2-3 13 7 9-6 6z" fill="#6b4a35"/><ellipse cx="33" cy="42" rx="20" ry="16" fill="#f0d3b0"/><g fill="#3b2a3a"><circle cx="26" cy="38" r="3"/><circle cx="41" cy="38" r="3"/><circle cx="33" cy="45" r="4"/></g><path d="M20 30l9 4M47 30l-9 4" stroke="#3b2a3a" stroke-width="3"/>');
const gold = image(64, 64, '<path d="M32 4l9 17 19 3-14 14 4 20-18-9-18 9 4-20L4 24l19-3z" fill="#ffd84d" stroke="#d99400" stroke-width="4" stroke-linejoin="round"/>');
const cat = away => image(100, 90, `<path d="M12 6l22 16h32L88 6v44q0 34-38 34T12 50z" fill="#6d6480"/>${away ? '<path d="M50 40v26" stroke="#5a526b" stroke-width="6" stroke-linecap="round"/>' : '<g fill="#fff"><circle cx="34" cy="46" r="12"/><circle cx="66" cy="46" r="12"/></g><g fill="#e02b3c"><circle cx="34" cy="47" r="6"/><circle cx="66" cy="47" r="6"/></g><path d="M44 62h12l-6 7z" fill="#ff9db0"/>'}`);
const catBack = cat(true), catFront = cat(false);
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const put = (c, img, x, y, w, h = w) => { if (img.width) c.drawImage(img, x - w / 2, y - h / 2, w, h); };
const text = (c, t, x, y, size, col = '#5b4256', edge = '#fff') => { c.font = `900 ${size}px system-ui,sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = size * .28; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
export const SKY = { catch: ['#bfe6ff', '#fff4e0'], mole: ['#c9efb4', '#9fd98a'], rope: ['#ffd9ea', '#fff3d6'], stack: ['#d5c9ff', '#ffe6f0'], ice: ['#b8e4ff', '#eefaff'], freeze: ['#ffe9b8', '#d9f0b8'] };
export const DRAW = {
  catch(c, g, f) {
    box(c, -60, 134, 220, 60, 0, '#9edb8b'); for (const o of g.things) put(c, o.type === 'chili' ? chili : o.type === 'gold' ? gold : cookie, o.x, o.y, 14);
    put(c, f[g.stun ? 'oops' : 'happy'], g.x, 125, 30, 27);
  },
  mole(c, g) {
    g.holes.forEach((h, i) => { const [x, y] = MINIS.mole.at(i); c.fillStyle = '#6f9d58'; c.beginPath(); c.ellipse(x, y + 9, 14, 5.5, 0, 0, 7); c.fill(); if (!h) return;
      const up = Math.min(1, h.t * 7, (g.stay - h.t) * 7), k = h.hit ? 1 + (.25 - h.hit) * 2 : 1; c.save(); c.beginPath(); c.rect(x - 20, y - 30, 40, 40); c.clip(); c.globalAlpha = h.hit ? h.hit * 4 : 1; put(c, h.type === 'hog' ? hog : h.type === 'gold' ? gold : pal(h.who), x, y - 3 + (1 - up) * 24, 23 * k); c.restore(); });
  },
  rope(c, g, f) {
    box(c, -60, 126, 220, 60, 0, '#c8ecb0');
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
    box(c, -60, 126, 220, 60, 0, '#d5eefb'); const hot = g.hot > 0, d = 1 - g.hp / g.max;
    put(c, pal(g.who), 50, 84, 38); c.globalAlpha = .78; box(c, 21, 52, 58, 66, 9, hot ? '#ff6b52' : '#9bdcfb'); c.globalAlpha = 1; c.fillStyle = '#fff9'; c.beginPath(); c.moveTo(27, 60); c.lineTo(44, 57); c.lineTo(27, 84); c.fill();
    c.strokeStyle = hot ? '#fff0c9' : '#fff'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < Math.round(d * 7); i++) { const a = i * 2.4 + 1; c.moveTo(50 + Math.cos(a) * 5, 84 + Math.sin(a) * 5); c.lineTo(50 + Math.cos(a + .25) * 15, 84 + Math.sin(a + .25) * 17); c.lineTo(50 + Math.cos(a) * 27, 84 + Math.sin(a) * 31); } c.stroke();
    if (hot) text(c, '앗 뜨거! 멈춰요', 50, 40, 9, '#d92525'); put(c, f[g.stun ? 'oops' : hot ? 'think' : 'cheer'], 50, 134, 26, 23);
  },
  freeze(c, g, f) {
    box(c, -60, 44, 220, 160, 0, '#bfe3a0'); box(c, 86, 46, 3, 96, 0, '#fff'); const look = g.cat === 'look', shake = g.cat === 'turn' ? Math.sin(g.t * 50) * 1.4 : 0;
    put(c, look ? catFront : catBack, 50 + shake, 24, 38, 34); text(c, look ? '멈춰!' : g.cat === 'turn' ? '돌아본다…' : '지금 달려요!', 50, 54, 8, look ? '#d92525' : g.cat === 'turn' ? '#c46a00' : '#2f7d32');
    const lane = (img, pos, y, run, shame, w, h) => { c.strokeStyle = '#a5cf86'; c.lineWidth = .8; c.beginPath(); c.moveTo(4, y + 10); c.lineTo(96, y + 10); c.stroke(); put(c, img, 9 + pos * .8 + (shame ? Math.sin(shame * 40) : 0), y - (run ? Math.abs(Math.sin(g.t * 12)) * 3 : 0), w, h); };
    g.rivals.forEach((r, i) => lane(pal(r.who), r.pos, 70 + i * 20, r.run, r.shame, 14)); lane(f[g.shame ? 'oops' : g.run ? 'cheer' : 'think'], g.pos, 131, g.run, g.shame, 23, 21);
  },
};
