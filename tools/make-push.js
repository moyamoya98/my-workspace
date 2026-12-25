// 상자 밀기 판 만들기: node tools/make-push.js <단계묶음 0~4> <초>
import { rng } from '../js/puzzle.js';
import { parse, solvePush, walks } from '../js/push.js';
const T = [[10, 5, 4, 1, 2, 9], [30, 5, 5, 2, 6, 14], [40, 6, 5, 2, 10, 30], [60, 6, 6, 3, 13, 40], [10, 7, 6, 4, 16, 60]]; // 개수, 너비, 높이, 상자, 최소·최대 밀기
const id = +process.argv[2], [count, w, h, boxes, lo, hi] = T[id], end = Date.now() + process.argv[3] * 1000, rnd = rng(9000 + id), pool = new Map();
while (Date.now() < end) {
  const c = Array.from({ length: w * h }, () => rnd() < .24 ? '#' : '.'), pick = () => { const e = c.flatMap((x, i) => x === '.' ? [i] : []); return e[Math.floor(rnd() * e.length)]; };
  const s = pick(); if (s === undefined) continue; c[s] = '@';
  const text = () => Array.from({ length: h }, (_, y) => c.slice(y * w, y * w + w).join('')).join('/');
  const reach = walks(parse(text())); c.forEach((x, i) => { if (!reach.has(i)) c[i] = '#'; });
  if (reach.size < w * h * .6) continue;
  for (let k = 0; k < boxes; k++) { c[pick()] = '$'; c[pick()] = 'o'; }
  const t = text(), sol = solvePush(parse(t), 15000);
  if (!sol || sol.length < lo || sol.length > hi) continue;
  const turns = sol.filter((a, i) => i && (a.dir !== sol[i - 1].dir)).length;
  pool.set(t, [sol.length, sol.length + turns * 1.5]);
}
// 좋은 판을 고른 뒤 쉬운 것부터
const best = [...pool].sort((a, b) => b[1][1] - a[1][1]);
const use = id < 2 ? best.filter((_, i) => i % Math.max(1, Math.floor(best.length / count)) === 0).slice(0, count) : best.slice(0, count);
console.log(JSON.stringify(use.sort((a, b) => a[1][1] - b[1][1]).map(([t, [p]]) => [t, p])));
console.error(id, 'pool', pool.size, 'pushes', use.map(x => x[1][0]).join(' '));
