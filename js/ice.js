// 얼음 깨기: 숫자만큼 이어진 얼음을 깨서 대칭 모양의 픽셀 요정을 구한다.
import { rng } from './puzzle.js';
export const ICE_STAGES = 200;
const COLORS = [['#ff8fab', '#d9496a'], ['#7cc6fe', '#2f7fc4'], ['#ffd166', '#d99400'], ['#95d58a', '#3f9142'], ['#c3a6ff', '#7a52d1'], ['#ffab76', '#d9622b'], ['#7fd8c8', '#2b9282']];
export const iceSpec = n => { const size = n <= 15 ? 5 : n <= 70 ? 7 : 9, [xp, coins] = { 5: [25, 12], 7: [45, 20], 9: [80, 32] }[size], gold = n % 10 === 0; return { n, size, gold, xp: gold ? xp * 2 : xp, coins: gold ? coins * 2 : coins }; };
export const clue = line => { const o = []; let k = 0; for (const x of [...line, 0]) if (x) k++; else if (k) { o.push(k); k = 0; } return o.length ? o : [0]; };
export const lines = size => [...Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => r * size + c)), ...Array.from({ length: size }, (_, c) => Array.from({ length: size }, (_, r) => r * size + c))];
const masks = {};
function fitting(size, key) {
  if (!masks[size]) { masks[size] = {}; for (let m = 0; m < 1 << size; m++) { const l = Array.from({ length: size }, (_, i) => m >> i & 1); (masks[size][clue(l).join()] ??= []).push(l); } }
  return masks[size][key] || [];
}
// 한 줄씩만 보고 끝까지 풀 수 있는가 (해답이 하나임도 보장)
export function iceLogical(pic, size) {
  const g = Array(size * size).fill(-1), all = lines(size), keys = all.map(l => clue(l.map(i => pic[i])).join());
  for (let moved = true; moved;) {
    moved = false;
    all.forEach((l, x) => { const ok = fitting(size, keys[x]).filter(m => l.every((i, k) => g[i] < 0 || g[i] === m[k])); l.forEach((i, k) => { if (g[i] < 0 && ok.every(m => m[k] === ok[0][k])) { g[i] = ok[0][k]; moved = true; } }); });
  }
  return g.every((x, i) => x === pic[i]);
}
const done = {};
export function makeIce(n) {
  if (done[n]) return done[n];
  const sp = iceSpec(n), { size } = sp, mid = (size - 1) / 2, eyeR = Math.round(size * .4), gap = size > 5 ? 2 : 1;
  for (let t = 0; ; t++) {
    const rnd = rng(n * 1000 + t), pic = Array(size * size).fill(0), eyes = [eyeR * size + mid - gap, eyeR * size + mid + gap], spots = Array(size * size).fill(0);
    for (let r = 0; r < size; r++) for (let c = 0; c <= mid; c++) {
      const d = Math.hypot(r - mid, c - mid) / mid, near = Math.abs(r - eyeR) <= 1 && c >= mid - gap - (size > 5 ? 1 : 0);
      const v = near || rnd() < 1.35 - d ? 1 : 0, sp2 = rnd() < .22 ? 1 : 0;
      for (const x of [c, size - 1 - c]) { pic[r * size + x] = v; spots[r * size + x] = sp2; }
    }
    eyes.forEach(i => { pic[i] = 0; });
    const full = pic.filter(Boolean).length / pic.length;
    if (full < .85 && full > .45 && iceLogical(pic, size)) return done[n] = { ...sp, pic, eyes, spots, color: COLORS[n % COLORS.length] };
  }
}
export function sprite(n) {
  const { size, pic, eyes, spots, color, gold } = makeIce(n);
  return `<svg class="scene" viewBox="-1 -1 ${size + 2} ${size + 2}" role="img" aria-label="픽셀 요정 ${n}"><rect x="-1" y="-1" width="${size + 2}" height="${size + 2}" fill="${gold ? '#fff0b8' : '#e6f5ff'}"/>${pic.map((v, i) => v ? `<rect x="${i % size}" y="${Math.floor(i / size)}" width="1.03" height="1.03" fill="${color[spots[i]]}"/>` : '').join('')}${eyes.map(i => `<rect x="${i % size}" y="${Math.floor(i / size)}" width="1" height="1" fill="#fff"/><rect x="${i % size + .3}" y="${Math.floor(i / size) + .25}" width=".5" height=".6" fill="#3b2a3a"/>`).join('')}</svg>`;
}
