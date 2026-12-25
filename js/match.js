// 젤리 팡 규칙. 값 1~6 젤리, 11~16 폭죽 젤리(가로세로 한 줄), 99 무지개. base: 칸 밑 쿠키 겹 수
import { rng } from './puzzle.js';
export const W = 7, H = 8, MATCH_STAGES = 300, RAINBOW = 99;
const kind = v => v === RAINBOW ? 0 : v % 10;
export function matchSpec(n) {
  const gold = n % 10 === 0, kinds = n <= 10 ? 4 : n <= 120 ? 5 : 6, cookies = Math.min(40, 10 + Math.floor(n / 6)), thick = Math.min(16, Math.max(0, Math.floor((n - 20) / 14))) + (gold ? 6 : 0), m = gold ? 2 : 1;
  const moves = Math.round({ 4: 9, 5: 13, 6: 17 }[kinds] + (cookies + thick) * { 4: .55, 5: .5, 6: .7 }[kinds]) + (n % 3 === 2 && n > 10 ? Math.round(cookies * .2) : 0); // 양옆 모서리에 쿠키가 놓이는 모양은 횟수를 더 준다
  return { n, gold, kinds, cookies, thick, moves, xp: (22 + Math.round(cookies * 1.8)) * m, coins: (10 + Math.floor(cookies / 2)) * m };
}
export function matches(g) {
  const hit = new Set(), runs = [];
  const scan = L => { for (let i = 0; i < L.length;) { let j = i + 1; while (j < L.length && kind(g[L[i]]) && kind(g[L[j]]) === kind(g[L[i]])) j++; if (j - i > 2) { const r = L.slice(i, j); runs.push(r); r.forEach(x => hit.add(x)); } i = j; } };
  for (let r = 0; r < H; r++) scan(Array.from({ length: W }, (_, c) => r * W + c));
  for (let c = 0; c < W; c++) scan(Array.from({ length: H }, (_, r) => r * W + c));
  return { hit, runs };
}
export const near = (a, b) => (Math.abs(a - b) === W) || (Math.abs(a - b) === 1 && Math.floor(a / W) === Math.floor(b / W));
export const swapped = (g, a, b) => { const o = g.slice(); [o[a], o[b]] = [o[b], o[a]]; return o; };
export const legal = (g, a, b) => near(a, b) && (g[a] === RAINBOW || g[b] === RAINBOW || matches(swapped(g, a, b)).hit.size > 0);
export function options(g) { const o = []; for (let i = 0; i < W * H; i++) for (const j of [i + 1, i + W]) if (j < W * H && legal(g, i, j)) o.push([i, j]); return o; }
export function fill(kinds, rnd) {
  for (;;) { const g = []; for (let i = 0; i < W * H; i++) { let v; do v = 1 + Math.floor(rnd() * kinds); while ((i % W > 1 && g[i - 1] === v && g[i - 2] === v) || (i >= 2 * W && g[i - W] === v && g[i - 2 * W] === v)); g.push(v); } if (options(g).length > 2) return g; }
}
export function makeMatch(n) {
  const sp = matchSpec(n), rnd = rng(n * 131), base = Array(W * H).fill(0), at = [...base.keys()];
  // 가운데에서 가까운 칸부터, 조금씩 다르게
  const shape = n % 3, key = at.map(i => { const x = Math.abs(i % W - 3), y = Math.abs(Math.floor(i / W) - 3.5); return [x + y, Math.max(x, y), y * 2 - x][shape] + rnd() * 1.6; });
  at.sort((a, b) => key[a] - key[b]).slice(0, sp.cookies).forEach((i, k) => { base[i] = k < sp.thick ? 2 : 1; });
  return { ...sp, base, grid: fill(sp.kinds, rnd) };
}
// 한 번 바꾼 결과를 단계별로 돌려준다: [{ grid, base, pop }...], 마지막 grid가 최종 판
export function play(g, base, a, b, kinds, rnd = Math.random) {
  let grid = swapped(g, a, b), under = base.slice(), first = true; const steps = [];
  for (;;) {
    let pop, make = [];
    const rb = first && [a, b].find(i => grid[i] === RAINBOW);
    if (first && rb !== undefined && rb !== false) {
      const other = rb === a ? b : a, k = kind(grid[other]);
      pop = new Set(grid.flatMap((v, i) => !k || kind(v) === k ? [i] : [])); pop.add(rb);
    } else {
      const m = matches(grid); if (!m.hit.size) break;
      pop = m.hit;
      for (const r of m.runs) if (r.length > 3) { const at = r.includes(b) && first ? b : r.includes(a) && first ? a : r[r.length >> 1]; make.push([at, r.length > 4 ? RAINBOW : 10 + kind(grid[r[0]])]); }
    }
    first = false;
    const q = [...pop]; // 폭죽은 가로세로를 터뜨리고, 걸린 폭죽도 이어서 터진다
    for (const i of q) if (grid[i] > 10 && grid[i] !== RAINBOW) for (let j = 0; j < W * H; j++) if ((j % W === i % W || Math.floor(j / W) === Math.floor(i / W)) && !pop.has(j)) { pop.add(j); q.push(j); }
    const shown = grid.slice(); for (const i of pop) { under[i] = Math.max(0, under[i] - 1); grid[i] = 0; }
    for (const [i, v] of make) grid[i] = v;
    steps.push({ grid: shown, base: under.slice(), pop: [...pop] });
    for (let c = 0; c < W; c++) { const col = []; for (let r = H - 1; r >= 0; r--) if (grid[r * W + c]) col.push(grid[r * W + c]); for (let r = H - 1, k = 0; r >= 0; r--, k++) grid[r * W + c] = col[k] || 1 + Math.floor(rnd() * kinds); }
  }
  let mixed = false;
  if (!options(grid).length) { grid = fill(kinds, rnd); mixed = true; }
  return { steps, grid, base: under, mixed };
}
export const crumbs = base => base.reduce((a, x) => a + x, 0);
