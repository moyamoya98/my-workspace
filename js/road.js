// 친구 길: 판을 빈틈없이 덮는 한 줄 길을 만든 뒤 잘라서 문제로 쓴다. 그래서 반드시 풀린다.
import { rng } from './puzzle.js';
export const ROAD_STAGES = 200;
export function roadSpec(n) {
  const size = n <= 20 ? 5 : n <= 60 ? 6 : n <= 120 ? 7 : 8, gold = n % 10 === 0, m = gold ? 2 : 1, pairs = size + (n % 3 === 0 ? 0 : -1);
  return { n, size, gold, pairs, xp: { 5: 25, 6: 40, 7: 60, 8: 85 }[size] * m, coins: { 5: 12, 6: 18, 7: 26, 8: 34 }[size] * m };
}
export const beside = (a, b, size) => Math.abs(a - b) === size || (Math.abs(a - b) === 1 && Math.floor(a / size) === Math.floor(b / size));
export function makeRoad(n) {
  const sp = roadSpec(n), { size, pairs } = sp, rnd = rng(n * 577), len = size * size;
  let p = Array.from({ length: len }, (_, i) => { const r = Math.floor(i / size), c = i % size; return r * size + (r % 2 ? size - 1 - c : c); });
  for (let t = 0; t < 5000; t++) {
    // 끝점을 옆 칸과 이어 고리를 만들고 다시 끊어 길을 섞는다
    for (let k = 0; k < (t ? 10 : len * 20); k++) { if (rnd() < .5) p.reverse(); const nb = p.flatMap((x, i) => i < len - 2 && beside(x, p[len - 1], size) ? [i] : []); if (nb.length) { const i = nb[Math.floor(rnd() * nb.length)]; p = [...p.slice(0, i + 1), ...p.slice(i + 1).reverse()]; } }
    const cuts = new Set([0, len]); while (cuts.size < pairs + 1) cuts.add(1 + Math.floor(rnd() * (len - 1)));
    const c = [...cuts].sort((a, b) => a - b), paths = c.slice(1).map((e, i) => p.slice(c[i], e));
    if (paths.some(x => x.length < 3 || x.length > size * 2.6 || beside(x[0], x.at(-1), size))) continue;
    const kinds = [1, 2, 3, 4, 5, 6, 7, 8, 9]; for (let i = 8; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    return { ...sp, paths, kinds: kinds.slice(0, pairs), ends: paths.map(x => [x[0], x.at(-1)]) };
  }
  throw new Error(`길 ${n}을 만들지 못했어요`);
}
export const joined = (path, ends) => path.length > 1 && ends.includes(path[0]) && ends.includes(path.at(-1)) && path[0] !== path.at(-1);
export const finished = (paths, road) => paths.every((p, i) => joined(p, road.ends[i])) && paths.reduce((a, p) => a + p.length, 0) === road.size ** 2;
