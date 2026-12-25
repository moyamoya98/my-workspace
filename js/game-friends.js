// 와장창! 그림 친구
import { STAGES, SHAPES, spec, make, units, broken, starsFor } from './puzzle.js';
import { FRIENDS, friend, scene } from './art.js';
import { play } from './sound.js';
import { burst, word } from './fx.js';
import { app, $, s, persist, top, buddy, deeper, finish, say } from './ui.js';
let game = null, sel = -1, notes = false;
function resume() {
  game = s.current; sel = -1; notes = false; deeper();
  const { n, size } = game;
  app.innerHTML = `${top(`스테이지 ${n}${spec(n).gold ? ' · 황금' : ''}`)}${buddy}
<div id="wrap">${scene(n)}<div id="board" style="--n:${size}"></div></div>
<div class="pad" style="--k:${size <= 6 ? size : Math.ceil(size / 2)}">${Array.from({ length: size }, (_, i) => `<button data-num="${i + 1}" aria-label="${FRIENDS[i][0]}">${friend(i + 1)}</button>`).join('')}</div>
<div class="tools"><button data-act="undo">되돌리기</button><button data-act="erase">지우기</button><button data-act="note">메모</button><button data-act="hint"></button></div>`;
  say('think', n === 1 ? '빈 쿠키를 누르고 친구를 골라 주세요!' : '줄을 완성해서 쿠키를 깨 봐요!'); draw();
}
function draw(fresh = new Set()) {
  const g = game, { size } = g, [w, h] = SHAPES[size], v = g.cells[sel], out = broken(g.cells, g.solution, size), near = new Set(sel < 0 ? [] : units(size).peers[sel]);
  $('#board').innerHTML = g.cells.map((k, i) => {
    const r = Math.floor(i / size), c = i % size, bad = k && k !== g.solution[i];
    const cl = [g.puzzle[i] && 'given', bad && 'bad', near.has(i) && 'peer', k && k === v && 'same', i === sel && 'sel', out.has(i) && 'open', fresh.has(i) && 'smash', (c + 1) % w === 0 && c < size - 1 && 'br', (r + 1) % h === 0 && r < size - 1 && 'bb'].filter(Boolean).join(' ');
    const memo = g.notes[i] ? `<span class="memo">${Array.from({ length: size }, (_, x) => g.notes[i] & (2 << x) ? friend(x + 1) : '<i></i>').join('')}</span>` : '';
    return `<button class="${cl}" data-cell="${i}" aria-label="${r + 1}행 ${c + 1}열 ${k ? FRIENDS[k - 1][0] : '빈칸'}">${k ? friend(k) : memo}</button>`;
  }).join('');
  $('[data-act=note]').classList.toggle('on', notes);
  $('[data-act=hint]').textContent = `힌트 ${3 - g.hints}`;
  if (fresh.size) { burst([...fresh].sort((a, b) => (b === sel) - (a === sel)).map(i => $(`[data-cell="${i}"]`)), 't-tile'); word(fresh.size > size ? '와장창창!' : '와장창!', $('#board')); }
  document.querySelectorAll('[data-num]').forEach(b => { b.disabled = g.cells.filter((k, i) => k === +b.dataset.num && k === g.solution[i]).length === size; });
}
function remember() { game.undo.push([game.cells.slice(), game.notes.slice()]); if (game.undo.length > 40) game.undo.shift(); }
function put(k, hint = false) {
  const g = game;
  if (sel < 0) return say('think', '먼저 빈 쿠키를 골라 주세요');
  if (g.cells[sel] === g.solution[sel]) return;
  if (notes && !hint) { remember(); g.cells[sel] = 0; g.notes[sel] ^= 1 << k; play('tap'); persist(); return draw(); }
  if (g.cells[sel] === k) return;
  const before = broken(g.cells, g.solution, g.size);
  remember(); g.cells[sel] = k; g.notes[sel] = 0;
  let fresh = new Set();
  if (k === g.solution[sel]) {
    for (const i of units(g.size).peers[sel]) g.notes[i] &= ~(1 << k);
    fresh = new Set([...broken(g.cells, g.solution, g.size)].filter(i => !before.has(i)));
    if (fresh.size) { play('smash'); navigator.vibrate?.(35); say('cheer', fresh.size > g.size ? '와장창창! 한꺼번에 깼어요!' : '와장창! 그림이 보여요!'); }
    else { play('good'); say('happy', hint ? '제가 살짝 도와줬어요!' : `${FRIENDS[k - 1][0]}, 딱 맞아요!`); }
  } else { g.misses++; play('bad'); say('oops', '앗, 다른 친구 자리예요'); }
  if (g.cells.every((x, i) => x === g.solution[i])) return win(fresh);
  persist(); draw(fresh);
}
function win(fresh) {
  const g = game; sel = -1; draw(fresh); game = null;
  finish('friends', g.n, starsFor(g.misses, g.hints), spec(g.n), '그림을 찾았어요!');
}
function click(d) {
  if (!game) return;
  if (d.cell) { sel = +d.cell; play('tap'); draw(); }
  else if (d.num) put(+d.num);
  else if (d.act === 'note') { notes = !notes; draw(); }
  else if (d.act === 'undo') { const u = game.undo.pop(); if (u) { [game.cells, game.notes] = u; persist(); draw(); } }
  else if (d.act === 'erase') { if (sel >= 0 && !game.puzzle[sel] && game.cells[sel] !== game.solution[sel]) { remember(); game.cells[sel] = 0; game.notes[sel] = 0; persist(); draw(); } }
  else if (d.act === 'hint') {
    if (game.hints >= 3) return say('think', '힌트를 다 썼어요. 할 수 있어요!');
    if (sel < 0 || game.cells[sel] === game.solution[sel]) return say('think', '힌트를 볼 빈 쿠키를 골라 주세요');
    game.hints++; put(game.solution[sel], true);
  }
}
export default {
  id: 'friends', name: '와장창! 그림 친구', desc: '겹치지 않게 놓으면 쿠키가 깨져요', icon: () => friend(1), total: STAGES,
  label: n => `${spec(n).size}×${spec(n).size}`, gold: n => spec(n).gold, thumb: scene,
  create(n) { const { size, puzzle, solution } = make(n); return { n, size, puzzle, solution, cells: puzzle.slice(), notes: puzzle.map(() => 0), hints: 0, misses: 0, undo: [] }; },
  open: resume, click,
  show() { const g = game; if (g.n > 2) return; const { peers } = units(g.size), e = g.cells.map((k, i) => k ? -1 : i).filter(i => i >= 0).map(i => [i, [...peers[i]].filter(j => g.cells[j]).length]).sort((a, b) => b[1] - a[1])[0]?.[0]; return e === undefined ? null : [`[data-cell="${e}"]`, `[data-num="${g.solution[e]}"]`]; }, leave() { game = null; },
};
