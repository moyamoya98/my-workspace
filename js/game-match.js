// 퐁퐁 젤리 팡 화면
import { W, H, MATCH_STAGES, RAINBOW, matchSpec, makeMatch, legal, near, options, play as run, crumbs } from './match.js';
import { friend, gather, FRIENDS } from './art.js';
import { play } from './sound.js';
import { burst, word } from './fx.js';
import { app, $, s, persist, saved, top, buddy, deeper, finish, say } from './ui.js';
let g = null, sel = -1, busy = false, from = null, turn = 0, swiped = false;
const RB = '<svg class="friend" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke-width="7"><circle cx="32" cy="32" r="26" stroke="#f2506b"/><circle cx="32" cy="32" r="19" stroke="#ffc928"/><circle cx="32" cy="32" r="12" stroke="#58b94c"/></g><circle cx="32" cy="32" r="9" fill="#3f8fe0"/></svg>';
function open() {
  g = saved('match'); sel = -1; busy = false; turn++; deeper();
  app.innerHTML = `${top(`젤리 팡 ${g.n}${matchSpec(g.n).gold ? ' · 황금' : ''}`)}${buddy}<div class="goal"><b id="moves"></b><b id="left"></b></div><div id="match"></div><div class="tools"><button data-act="hint">힌트</button><button data-act="more">5번 더</button><button data-act="again">처음부터</button><button data-act="help">방법</button></div>`;
  const m = $('#match');
  m.addEventListener('pointerdown', e => { const b = e.target.closest('[data-j]'); from = b && { i: +b.dataset.j, x: e.clientX, y: e.clientY }; swiped = false; });
  m.addEventListener('pointermove', e => {
    if (!from || !g || busy) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    const i = from.i, j = Math.abs(dx) > Math.abs(dy) ? i + Math.sign(dx) : i + Math.sign(dy) * W; from = null; swiped = true; setTimeout(() => { swiped = false; }, 400); sel = -1; if (j >= 0 && j < W * H && near(i, j)) swap(i, j);
  });
  say('think', '친구 셋을 나란히 맞춰 쿠키를 깨요!'); draw(g.grid, g.base);
  if (!g.moves) empty();
}
function draw(grid, base, pop = [], old = null) {
  $('#match').innerHTML = grid.map((v, i) => { const p = pop.includes(i);
    return `<button data-j="${i}" class="b${base[i]} ${p ? 'pop' : ''} ${i === sel ? 'sel' : ''} ${v > 10 && v !== RAINBOW ? 'rocket' : ''} ${old && !p && old[i] !== v ? 'fall' : ''}" aria-label="${Math.floor(i / W) + 1}행 ${i % W + 1}열 ${v === RAINBOW ? '무지개' : FRIENDS[v % 10 - 1][0]}${base[i] ? ', 쿠키' : ''}">${v === RAINBOW ? RB : friend(v % 10)}</button>`; }).join('');
  $('#moves').textContent = `남은 횟수 ${g?.moves ?? 0}`; $('#left').textContent = `남은 쿠키 ${crumbs(base)}`;
  $('[data-act=more]').disabled = !g || g.extra;
}
const empty = () => say('oops', g.extra ? '횟수를 다 썼어요. 처음부터 해 볼까요?' : '횟수를 다 썼어요. "5번 더"를 눌러 보세요!');
function swap(a, b) {
  if (busy) return; if (!g.moves) return empty();
  if (!legal(g.grid, a, b)) { play('tap'); say('think', '셋이 나란히 되도록 바꿔 주세요'); return draw(g.grid, g.base); }
  const o = run(g.grid, g.base, a, b, matchSpec(g.n).kinds), was = g, id = turn, before = g.grid;
  const before0 = g.base;
  // 결과는 바로 저장하고, 터지는 모습은 차례로 보여 준다
  Object.assign(g, { grid: o.grid, base: o.base, moves: g.moves - 1 });
  const won = !crumbs(g.base), sp = matchSpec(g.n);
  if (!won) persist();
  busy = true; $('#match').dataset.busy = 1; let k = 0, under = before0;
  const next = () => {
    if (id !== turn || !g) return;
    if (k < o.steps.length) { const st = o.steps[k++]; draw(st.grid, st.base, st.pop, before); { const hit = [...under.keys()].filter(i => under[i] !== st.base[i]); burst(hit.map(i => $(`[data-j="${i}"]`)), i => `t-tile${under[hit[i]] > 1 ? 3 : 2}`, { step: .02 }); under = st.base; if (k > 1) word(`${k}번 연속!`, $('#match')); } play('smash', k - 1); navigator.vibrate?.(20); say(k > 1 ? 'cheer' : 'happy', k > 1 ? `${k}번 연속! 팡팡!` : '팡!'); return setTimeout(next, 340); }
    busy = false; delete $('#match').dataset.busy; draw(g.grid, g.base, [], before);
    if (won) { g = null; return finish('match', was.n, was.extra ? 1 : was.moves >= sp.moves * .2 ? 3 : 2, sp, '쿠키를 모두 깼어요!'); }
    if (o.mixed) say('happy', '바꿀 곳이 없어서 새로 섞었어요!');
    if (!g.moves) empty();
  };
  next();
}
const best = () => options(g.grid).map(([a, b]) => [a, b, crumbs(g.base) - crumbs(run(g.grid, g.base, a, b, 6).steps[0].base)]).sort((a, b) => b[2] - a[2])[0];
const create = n => { const { grid, base, moves } = makeMatch(n); return { n, grid, base, moves, extra: false }; };
export default {
  id: 'match', name: '퐁퐁! 젤리 팡', desc: '셋을 맞춰 쿠키를 깨요', total: MATCH_STAGES,
  label: n => `쿠키 ${matchSpec(n).cookies}개`, gold: n => matchSpec(n).gold, thumb: n => gather(n, 1), icon: () => RB, create, open,
  leave() { g = null; turn++; },
  show() { const o = g.n > 2 ? null : best(); return o && o.slice(0, 2).map(i => `[data-j="${i}"]`); },
  click(d) {
    if (!g || busy || swiped) return;
    if (d.j) { const i = +d.j; if (sel >= 0 && near(sel, i)) { const a = sel; sel = -1; return swap(a, i); } sel = sel === i ? -1 : i; play('tap'); draw(g.grid, g.base); }
    else if (d.act === 'hint') { const o = best(); for (const i of o.slice(0, 2)) $(`[data-j="${i}"]`).classList.add('tip'); say('happy', '반짝이는 둘을 바꿔 보세요'); }
    else if (d.act === 'more' && !g.extra) { g.moves += 5; g.extra = true; say('cheer', '5번 더! 별은 1개가 돼요'); persist(); draw(g.grid, g.base); }
    else if (d.act === 'again') { Object.assign(g, create(g.n)); sel = -1; say('think', '다시 해 봐요!'); persist(); draw(g.grid, g.base); }
    else if (d.act === 'help') say('happy', '넷은 폭죽, 다섯은 무지개가 돼요. 무지개는 아무 친구와 바꿔요!');
  },
};
