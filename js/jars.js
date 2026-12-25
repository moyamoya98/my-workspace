// 유리병 팡팡: 같은 친구 넷을 한 병에 모은다. 10보다 큰 값은 쿠키에 가려진 친구.
import { rng } from './puzzle.js';
export const JAR_STAGES = 300, CAP = 4;
export function jarSpec(n) {
  const kinds = n < 5 ? 3 : n < 15 ? 4 : n < 35 ? 5 : n < 70 ? 6 : n < 120 ? 7 : n < 200 ? 8 : 9, gold = n % 10 === 0, m = gold ? 2 : 1;
  return { n, kinds, gold, xp: (15 + kinds * 8) * m, coins: (6 + kinds * 3) * m };
}
export const full = j => j.length === CAP && j.every(x => x % 10 === j[0] % 10);
// from에서 to로 옮길 수 있는 친구 수
export function movable(jars, from, to) {
  const a = jars[from], b = jars[to];
  if (from === to || !a.length || b.length === CAP || full(a)) return 0;
  const k = a.at(-1); if (b.length && b.at(-1) !== k) return 0;
  let c = 0; while (c < a.length && a[a.length - 1 - c] === k) c++;
  return Math.min(c, CAP - b.length);
}
export function pour(jars, from, to) {
  const c = movable(jars, from, to), out = jars.map(j => j.slice());
  for (let i = 0; i < c; i++) out[to].push(out[from].pop());
  const a = out[from]; if (a.length && a.at(-1) > 10) a[a.length - 1] -= 10;
  if (full(out[to])) out[to] = out[to].map(x => x % 10); // 넷이 모이면 가려진 친구도 드러난다
  return out;
}
export const solved = jars => jars.every(j => !j.length || full(j));
export function solveJars(start, budget = 20000) {
  const seen = new Set(), path = [];
  const go = jars => {
    if (solved(jars)) return true;
    const key = jars.map(j => j.join('')).sort().join('|');
    if (seen.has(key) || seen.size > budget) return false;
    seen.add(key);
    const moves = [];
    for (let f = 0; f < jars.length; f++) {
      let empty = false;
      for (let t = 0; t < jars.length; t++) if (movable(jars, f, t)) {
        const one = jars[f].every(x => x === jars[f][0]);
        if (!jars[t].length) { if (empty || one) continue; empty = true; }
        moves.push([f, t, jars[t].length ? 0 : 1]);
      }
    }
    for (const [f, t] of moves.sort((a, b) => a[2] - b[2])) { path.push([f, t]); if (go(pour(jars, f, t))) return true; path.pop(); }
    return false;
  };
  return go(start.map(j => j.map(x => x > 10 ? x - 10 : x))) ? path : null;
}
export function makeJars(n) {
  const sp = jarSpec(n);
  for (let t = 0; t < 500; t++) {
    const rnd = rng(n * 777 + t), kinds = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (let i = 8; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const all = kinds.slice(0, sp.kinds).flatMap(k => Array(CAP).fill(k));
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    const jars = Array.from({ length: sp.kinds }, (_, i) => all.slice(i * CAP, i * CAP + CAP));
    if (jars.some(full) || !solveJars([...jars, [], []])) continue;
    if (sp.gold) jars.forEach(j => { for (let i = 0; i < CAP - 1; i++) j[i] += 10; });
    return { ...sp, jars: [...jars, [], []] , key: kinds[0] };
  }
}
