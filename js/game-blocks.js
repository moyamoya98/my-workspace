// 톡톡 쿠키 블록 화면: 조각을 끌어 놓거나, 조각을 누른 뒤 칸을 누른다
import { N, SHAPES, BLOCK_STAGES, blockSpec, makeBlocks, fits, place, deal, stuck, left } from './blocks.js';
import { friend, gather } from './art.js';
import { play } from './sound.js';
import { burst, leap, word } from './fx.js';
import { app, $, s, persist, saved, top, buddy, deeper, finish, say } from './ui.js';
let g = null, sel = -1, drag = null, skipClick = false;
const pieceSvg = ([shape, color], unit) => { const c = SHAPES[shape], w = Math.max(...c.map(x => x[1])) + 1, h = Math.max(...c.map(x => x[0])) + 1; return `<span class="piece" style="width:${w * unit}px;height:${h * unit}px">${c.map(([y, x]) => `<i class="c${color}" style="left:${x * unit}px;top:${y * unit}px;width:${unit}px;height:${unit}px"></i>`).join('')}</span>`; };
function open() {
  g = saved('blocks'); sel = -1; drag = null; deeper();
  app.innerHTML = `${top(`쿠키 블록 ${g.n}${blockSpec(g.n).gold ? ' · 황금' : ''}`)}${buddy}<div id="blocks"></div><div id="tray"></div><div class="tools"><button data-act="swap">새 조각</button><button data-act="again">처음부터</button><button data-act="help">방법</button><span class="count" id="left"></span></div>`;
  $('#tray').addEventListener('pointerdown', down);
  say('think', '줄을 꽉 채워 친구들을 꺼내 줘요!'); draw();
}
function draw(broken = []) {
  $('#blocks').innerHTML = g.grid.map((x, i) => `<button data-bx="${i}" class="${x > 30 ? 'icy' : x > 20 ? 'pal' : x ? `c${x}` : ''} ${broken.includes(i) ? 'smash' : ''}" aria-label="${Math.floor(i / N) + 1}행 ${i % N + 1}열 ${x > 20 ? '친구' : x ? '블록' : '빈칸'}">${x > 20 ? friend(x % 10) : ''}</button>`).join('');
  $('#tray').innerHTML = g.tray.map((p, i) => `<button data-piece="${i}" class="${i === sel ? 'on' : ''}" ${p ? '' : 'disabled'} aria-label="조각 ${i + 1}">${p ? pieceSvg(p, 19) : ''}</button>`).join('');
  $('#left').textContent = `남은 친구 ${left(g.grid)}`; $('[data-act=swap]').disabled = g.swapped;
}
// 손가락에 가리지 않게 조각을 위로 띄우고, 조각 왼쪽 위가 놓일 칸을 찾는다
function target(e) {
  const b = $('#blocks').getBoundingClientRect(), u = b.width / N, c = SHAPES[g.tray[drag.i][0]], w = Math.max(...c.map(x => x[1])) + 1, h = Math.max(...c.map(x => x[0])) + 1;
  const x = e.clientX - w * u / 2, y = e.clientY - h * u - 34;
  return { x, y, u, r: Math.round((y - b.top) / u), c: Math.round((x - b.left) / u) };
}
function down(e) {
  const b = e.target.closest('[data-piece]'); if (!b || b.disabled || drag) return;
  drag = { i: +b.dataset.piece, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null };
  addEventListener('pointermove', moving); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function moving(e) {
  if (!drag || !g || e.pointerId !== drag.id) return;
  if (!drag.ghost) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return; drag.ghost = document.createElement('div'); drag.ghost.className = 'ghost'; drag.ghost.innerHTML = pieceSvg(g.tray[drag.i], $('#blocks').getBoundingClientRect().width / N); document.body.append(drag.ghost); }
  const t = target(e); drag.ghost.style.transform = `translate(${t.x}px,${t.y}px)`;
  document.querySelectorAll('#blocks .aim').forEach(x => x.classList.remove('aim'));
  if (fits(g.grid, g.tray[drag.i][0], t.r, t.c)) SHAPES[g.tray[drag.i][0]].forEach(([y, x]) => $(`[data-bx="${(t.r + y) * N + t.c + x}"]`).classList.add('aim'));
}
function up(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; stopDrag();
  if (!d.ghost || !g) return;
  skipClick = true; setTimeout(() => { skipClick = false; }, 60);
  document.querySelectorAll('#blocks .aim').forEach(x => x.classList.remove('aim'));
  if (e.type === 'pointercancel') return;
  drag = d; const t = target(e); drag = null; put(d.i, t.r, t.c, true);
}
function stopDrag() { drag?.ghost?.remove(); drag = null; removeEventListener('pointermove', moving); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }
function put(i, r, c, quiet = false) {
  if (!fits(g.grid, g.tray[i][0], r, c)) { if (!quiet) say('oops', '거기엔 들어가지 않아요'); return; }
  const color = g.tray[i][1], was = g.grid, at = SHAPES[g.tray[i][0]].map(([y, x]) => (r + y) * N + c + x), o = place(g.grid, g.tray[i], r, c), show = () => { if (!o.lines) return; const cell = j => $(`[data-bx="${j}"]`), hit = [...o.broken].sort((a, b) => at.includes(b) - at.includes(a)), out = hit.filter(j => was[j] > 20 && !g?.grid[j]); burst(hit.map(cell), k => { const v = was[hit[k]]; return v > 20 ? 't-ice' : `t-b${v || color}`; }); leap(out.map(cell), k => `f${was[out[k]] % 10}`); word(o.lines > 1 ? `${o.lines}줄 와장창!` : '와장창!', $('#blocks')); }; g.grid = o.grid; g.tray[i] = null; g.used++; sel = -1;
  if (o.lines) { play('smash'); navigator.vibrate?.(35); say('cheer', o.freed.length ? `친구 ${o.freed.length}명을 꺼냈어요!` : o.lines > 1 ? `${o.lines}줄 와장창!` : '와장창!'); } else play('tap');
  if (!left(g.grid)) { const w = g, sp = blockSpec(w.n); draw(o.broken); g = null; show(); return finish('blocks', w.n, w.swapped ? Math.min(2, w.used <= sp.par * 1.6 ? 2 : 1) : w.used <= sp.par ? 3 : w.used <= sp.par * 1.6 ? 2 : 1, sp, '모두 꺼냈어요!'); }
  if (g.tray.every(p => !p)) g.tray = deal(g.grid);
  if (stuck(g)) say('oops', g.swapped ? '놓을 곳이 없어요. 처음부터 해 볼까요?' : '놓을 곳이 없어요. 새 조각을 받아 보세요!');
  persist(); draw(o.broken); show();
}
const create = n => { const { grid, tray } = makeBlocks(n); return { n, grid, tray, used: 0, swapped: false }; };
export default {
  id: 'blocks', name: '톡톡! 쿠키 블록', total: BLOCK_STAGES, desc: '조각을 놓아 줄을 채우면 깨져요',
  label: n => `친구 ${blockSpec(n).friends}명`, gold: n => blockSpec(n).gold, thumb: n => gather(n, 1), create, open,
  icon: () => '<svg viewBox="0 0 64 64"><g stroke="#fff" stroke-width="3"><rect x="6" y="32" width="26" height="26" rx="6" fill="#f58fa3"/><rect x="32" y="32" width="26" height="26" rx="6" fill="#f58fa3"/><rect x="32" y="6" width="26" height="26" rx="6" fill="#f58fa3"/></g></svg>',
  leave() { stopDrag(); g = null; },
  show() { if (g.n > 2 || !g.tray[0]) return null; const i = g.grid.findIndex((_, i) => fits(g.grid, g.tray[0][0], Math.floor(i / N), i % N) && i >= N * 4); return i < 0 ? null : ['[data-piece="0"]', `[data-bx="${i}"]`]; },
  click(d) {
    if (!g || skipClick) return;
    if (d.piece) { sel = sel === +d.piece ? -1 : +d.piece; play('tap'); draw(); }
    else if (d.bx) { if (sel < 0) return say('think', '조각을 끌어 놓거나, 먼저 눌러서 골라 주세요'); const i = +d.bx, [y, x] = SHAPES[g.tray[sel][0]][0]; put(sel, Math.floor(i / N) - y, i % N - x); }
    else if (d.act === 'swap' && !g.swapped) { g.tray = deal(g.grid); g.swapped = true; sel = -1; say('happy', '새 조각이에요! 별은 2개까지 받아요'); persist(); draw(); }
    else if (d.act === 'again') { Object.assign(g, create(g.n)); sel = -1; say('think', '다시 해 봐요!'); persist(); draw(); }
    else if (d.act === 'help') say('happy', `조각 ${blockSpec(g.n).par}개 안에 끝내면 별 3개! 지금 ${g.used}개 썼어요`);
  },
};
