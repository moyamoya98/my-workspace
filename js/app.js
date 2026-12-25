import { LEVELS, generate } from './sudoku.js';
import { load, save, reward, levelOf } from './state.js';
import { mochi } from './mochi.js';

const app = document.querySelector('#app');
const s = load();
let game = null, sel = -1, notes = false, last = 0;
const persist = () => { if (!save(s)) toast('저장 공간이 부족해 저장하지 못했어요'); };
const time = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function toast(t) {
  document.querySelector('.toast')?.remove();
  const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t;
  document.body.append(e); setTimeout(() => e.remove(), 2200);
}
function home() {
  game = null;
  const l = levelOf(s.xp);
  app.innerHTML = `<header><b>Lv.${l.level}</b><div class="bar"><i style="width:${l.into / l.need * 100}%"></i></div><span>${l.into}/${l.need}</span><b class="coin">${s.coins} 코인</b></header>
<section class="hero">${mochi('happy', 210)}<h1>모찌의 구름섬 여행</h1><p>오늘은 어떤 퍼즐을 풀어 볼까요?</p></section>
${s.current ? '<button class="main" data-go="resume">스도쿠 이어하기</button>' : ''}
<h2>스도쿠</h2><div class="cards">${Object.entries(LEVELS).map(([k, d]) => `<button class="card ${k}" data-level="${k}"><b>${d.name}</b><small>경험치 ${d.xp} · 코인 ${d.coins}</small><small>${s.wins[k] ? `${s.wins[k]}번 성공 · 최고 ${time(s.best[k])}` : '첫 도전!'}</small></button>`).join('')}</div>
<p class="soon">카트 경주와 파티 미니게임 섬은 준비 중이에요</p>`;
}
function start(level) {
  if (s.current && !confirm('진행 중인 스도쿠를 지우고 새로 시작할까요?')) return;
  const { puzzle, solution } = generate(level);
  s.current = { level, puzzle, solution, cells: puzzle.slice(), notes: Array(81).fill(0), hints: 3, misses: 0, undo: [], t: 0 };
  persist(); resume();
}
function resume() {
  game = s.current; game.undo ??= []; sel = -1; notes = false; last = Date.now();
  app.innerHTML = `<header><button data-go="home" aria-label="처음 화면으로">←</button><b>${LEVELS[game.level].name}</b><span id="time"></span><span id="miss"></span></header>
<div class="buddy"><span id="face"></span><p id="say">천천히 해도 괜찮아요!</p></div><div id="board"></div>
<div class="tools"><button data-act="undo">되돌리기</button><button data-act="erase">지우기</button><button data-act="note">메모</button><button data-act="hint">힌트</button></div>
<div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-num="${n}">${n}</button>`).join('')}</div>`;
  say('think', '천천히 해도 괜찮아요!'); draw();
}
function say(mood, text) { document.querySelector('#face').innerHTML = mochi(mood, 84); document.querySelector('#say').textContent = text; }
function draw() {
  const g = game, v = g.cells[sel];
  document.querySelector('#board').innerHTML = g.cells.map((n, i) => {
    const r = Math.floor(i / 9), c = i % 9, sr = Math.floor(sel / 9), sc = sel % 9;
    const peer = sel >= 0 && (r === sr || c === sc || (Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3)));
    const cl = [g.puzzle[i] && 'given', n && n !== g.solution[i] && 'bad', peer && 'peer', n && n === v && 'same', i === sel && 'sel', c % 3 === 2 && c < 8 && 'br', r % 3 === 2 && r < 8 && 'bb'].filter(Boolean).join(' ');
    const inner = n || (g.notes[i] ? `<small>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<i>${g.notes[i] & (1 << k) ? k : ''}</i>`).join('')}</small>` : '');
    return `<button class="${cl}" data-cell="${i}" aria-label="${r + 1}행 ${c + 1}열 ${n || '빈칸'}">${inner}</button>`;
  }).join('');
  document.querySelector('[data-act=note]').classList.toggle('on', notes);
  document.querySelector('[data-act=hint]').textContent = `힌트 ${g.hints}`;
  document.querySelector('#miss').textContent = `실수 ${g.misses}`;
  document.querySelector('#time').textContent = time(g.t);
  document.querySelectorAll('[data-num]').forEach(b => { b.disabled = g.cells.filter((n, i) => n === +b.dataset.num && n === g.solution[i]).length === 9; });
}
function remember() { game.undo.push([game.cells.slice(), game.notes.slice()]); if (game.undo.length > 40) game.undo.shift(); }
function put(n, hint = false) {
  if (sel < 0) return say('think', '먼저 빈칸을 골라 주세요');
  if (game.cells[sel] === game.solution[sel]) return;
  if (notes && !hint) { remember(); game.cells[sel] = 0; game.notes[sel] ^= 1 << n; persist(); return draw(); }
  if (game.cells[sel] === n) return;
  remember(); game.cells[sel] = n; game.notes[sel] = 0;
  if (n === game.solution[sel]) {
    const r = Math.floor(sel / 9), c = sel % 9;
    for (let i = 0; i < 81; i++) { const a = Math.floor(i / 9), b = i % 9; if (a === r || b === c || (Math.floor(a / 3) === Math.floor(r / 3) && Math.floor(b / 3) === Math.floor(c / 3))) game.notes[i] &= ~(1 << n); }
    say('happy', hint ? '제가 살짝 도와줬어요!' : '좋아요!');
  } else { game.misses++; say('oops', '앗, 다시 생각해 볼까요?'); }
  if (game.cells.every((x, i) => x === game.solution[i])) return win();
  persist(); draw();
}
function win() {
  tick();
  const g = game, d = LEVELS[g.level], bonus = g.misses ? 0 : 10, ups = reward(s, d.xp, d.coins + bonus);
  s.wins[g.level] = (s.wins[g.level] || 0) + 1;
  s.best[g.level] = Math.min(s.best[g.level] ?? Infinity, Math.max(1, Math.floor(g.t)));
  s.current = null; game = null; persist();
  app.innerHTML = `<section class="hero win">${mochi('cheer', 230)}<h1>${ups ? `레벨 ${levelOf(s.xp).level} 달성!` : '퍼즐 완성!'}</h1><p>${time(g.t)} · 실수 ${g.misses}번</p><p><b>경험치 +${d.xp} · 코인 +${d.coins + bonus}</b></p>${bonus ? '<p>실수 없이 완성해서 코인 10개를 더 받았어요</p>' : ''}<button class="main" data-level="${g.level}">한 판 더</button><button data-go="home">처음 화면</button></section>`;
}
function tick() {
  const now = Date.now();
  if (game && !document.hidden) { game.t += Math.min(2, (now - last) / 1000); const e = document.querySelector('#time'); if (e) e.textContent = time(game.t); }
  last = now;
}
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (game) persist(); } else last = Date.now(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.level) start(d.level);
  else if (d.go === 'resume') resume();
  else if (d.go === 'home') { persist(); home(); }
  else if (d.cell) { sel = +d.cell; draw(); }
  else if (d.num) put(+d.num);
  else if (d.act === 'note') { notes = !notes; draw(); }
  else if (d.act === 'undo') { const u = game.undo.pop(); if (u) { [game.cells, game.notes] = u; persist(); draw(); } }
  else if (d.act === 'erase') { if (sel >= 0 && game.cells[sel] !== game.solution[sel]) { remember(); game.cells[sel] = 0; game.notes[sel] = 0; persist(); draw(); } }
  else if (d.act === 'hint') {
    if (!game.hints) return say('think', '힌트를 다 썼어요. 할 수 있어요!');
    if (sel < 0 || game.cells[sel] === game.solution[sel]) return say('think', '힌트를 볼 빈칸을 골라 주세요');
    game.hints--; put(game.solution[sel], true);
  }
});
home();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => toast('오프라인 준비에 실패했어요'));
  navigator.serviceWorker.ready.then(() => { document.documentElement.dataset.offline = 'ready'; });
}
navigator.storage?.persist?.();
