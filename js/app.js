import { STAGES, SHAPES, spec, make, units, broken, starsFor } from './puzzle.js';
import { load, save, reward, levelOf } from './state.js';
import { mochi, HATS } from './mochi.js';
import { FRIENDS, friend, scene, sprites } from './art.js';
import { sound, play } from './sound.js';

const app = document.querySelector('#app'), $ = q => document.querySelector(q);
const s = load(), PAGE = 12;
let game = null, sel = -1, notes = false, page = 0;
sound.mute = s.mute;
document.body.insertAdjacentHTML('afterbegin', sprites());
const persist = () => { if (!save(s)) toast('저장 공간이 부족해 저장하지 못했어요'); };
const next = () => { let n = 1; while (n < STAGES && s.stars[n]) n++; return n; };
const starText = k => '★'.repeat(k) + '☆'.repeat(3 - k);
function toast(t) {
  $('.toast')?.remove();
  const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t;
  document.body.append(e); setTimeout(() => e.remove(), 2600);
}
const top = title => `<header><button data-go="home" aria-label="처음 화면으로">←</button><b>${title}</b><b class="coin">${s.coins} 코인</b></header>`;
// 안드로이드 뒤로 가기 버튼이 앱을 닫지 않고 처음 화면으로 가게 한다
const deeper = () => { if (!history.state?.in) history.pushState({ in: 1 }, ''); scrollTo(0, 0); };
addEventListener('popstate', () => { persist(); home(); });

function home() {
  game = null;
  const l = levelOf(s.xp), n = next(), total = Object.values(s.stars).reduce((a, b) => a + b, 0);
  app.innerHTML = `<header><b>Lv.${l.level}</b><div class="bar"><i style="width:${l.into / l.need * 100}%"></i></div><span>${l.into}/${l.need}</span><b class="coin">${s.coins} 코인</b></header>
<section class="hero">${mochi('happy', 210, s.wear)}<h1>모찌의 구름섬 여행</h1></section>
<section class="panel"><h2>와장창! 그림 친구</h2><p>같은 줄, 같은 구역에 친구들을 한 번씩만 놓으면 쿠키가 깨지고 숨은 그림이 나타나요.</p>
<button class="main" data-go="play">${s.current ? `스테이지 ${s.current.n} 이어하기` : `스테이지 ${n} 시작`}</button>
<button data-go="stages">스테이지와 그림첩 <small>별 ${total}/${STAGES * 3}</small></button></section>
<div class="cards"><button class="card" data-go="shop"><b>모찌 옷장</b><small>의상 ${s.owned.length}/${Object.keys(HATS).length}</small></button><button class="card" data-go="mute"><b>소리 ${s.mute ? '꺼짐' : '켜짐'}</b><small>눌러서 바꾸기</small></button></div>`;
}
function stages(p = Math.floor((next() - 1) / PAGE)) {
  page = p; game = null; deeper();
  const open = next();
  app.innerHTML = `${top('스테이지와 그림첩')}<div class="album">${Array.from({ length: PAGE }, (_, i) => p * PAGE + i + 1).filter(n => n <= STAGES).map(n => {
    const st = s.stars[n], lock = n > open;
    return `<button data-stage="${n}" class="${spec(n).gold ? 'gold' : ''}" ${lock ? 'disabled' : ''} aria-label="스테이지 ${n}${lock ? ' 잠김' : ''}">${st ? scene(n) : `<span class="hidden">${lock ? '잠김' : '도전!'}</span>`}<b>${n}</b><small>${st ? starText(st) : `${spec(n).size}×${spec(n).size}`}</small></button>`;
  }).join('')}</div><div class="pager"><button data-page="${p - 1}" ${p ? '' : 'disabled'}>이전</button><span>${p + 1}/${Math.ceil(STAGES / PAGE)}</span><button data-page="${p + 1}" ${(p + 1) * PAGE < STAGES ? '' : 'disabled'}>다음</button></div>`;
}
function shop() {
  game = null; deeper();
  app.innerHTML = `${top('모찌 옷장')}<section class="hero">${mochi('cheer', 190, s.wear)}</section><div class="cards">${Object.entries(HATS).map(([k, [name, price]]) => {
    const own = s.owned.includes(k);
    return `<button class="card item ${s.wear === k ? 'on' : ''}" data-hat="${k}">${mochi('happy', 96, k)}<b>${name}</b><small>${s.wear === k ? '입는 중 (눌러서 벗기)' : own ? '입기' : `${price} 코인`}</small></button>`;
  }).join('')}</div>`;
}
function start(n) {
  if (s.current?.n === n) return resume();
  if (s.current && !confirm(`진행 중인 스테이지 ${s.current.n}을 그만두고 시작할까요?`)) return;
  const { size, puzzle, solution } = make(n);
  s.current = { n, size, puzzle, solution, cells: puzzle.slice(), notes: puzzle.map(() => 0), hints: 0, misses: 0, undo: [] };
  persist(); resume();
}
function resume() {
  game = s.current; sel = -1; notes = false; deeper();
  const { n, size } = game;
  app.innerHTML = `${top(`스테이지 ${n}${spec(n).gold ? ' · 황금' : ''}`)}<div class="buddy"><span id="face"></span><p id="say" role="status"></p></div>
<div id="wrap">${scene(n)}<div id="board" style="--n:${size}"></div></div>
<div class="pad" style="--k:${size <= 6 ? size : Math.ceil(size / 2)}">${Array.from({ length: size }, (_, i) => `<button data-num="${i + 1}" aria-label="${FRIENDS[i][0]}">${friend(i + 1)}</button>`).join('')}</div>
<div class="tools"><button data-act="undo">되돌리기</button><button data-act="erase">지우기</button><button data-act="note">메모</button><button data-act="hint"></button></div>`;
  say('think', n === 1 ? '빈 쿠키를 누르고 친구를 골라 주세요!' : '줄을 완성해서 쿠키를 깨 봐요!'); draw();
}
function say(mood, text) { $('#face').innerHTML = mochi(mood, 84, s.wear); $('#say').textContent = text; }
function draw(fresh = new Set()) {
  const g = game, { size } = g, [w, h] = SHAPES[size], v = g.cells[sel], out = broken(g.cells, g.solution, size), near = new Set(sel < 0 ? [] : units(size).peers[sel]);
  $('#board').innerHTML = g.cells.map((k, i) => {
    const r = Math.floor(i / size), c = i % size, bad = k && k !== g.solution[i];
    const cl = [g.puzzle[i] && 'given', bad && 'bad', near.has(i) && 'peer', k && k === v && 'same', i === sel && 'sel', out.has(i) && 'open', fresh.has(i) && 'smash', (c + 1) % w === 0 && c < size - 1 && 'br', (r + 1) % h === 0 && r < size - 1 && 'bb'].filter(Boolean).join(' ');
    const memo = g.notes[i] ? `<span class="memo">${Array.from({ length: size }, (_, x) => g.notes[i] & (2 << x) ? friend(x + 1) : '<i></i>').join('')}</span>` : '';
    return `<button class="${cl}" data-cell="${i}" aria-label="${r + 1}행 ${c + 1}열 ${k ? FRIENDS[k - 1][0] : '빈칸'}">${k ? friend(k) : memo}${fresh.has(i) ? '<em></em><em></em><em></em><em></em>' : ''}</button>`;
  }).join('');
  $('[data-act=note]').classList.toggle('on', notes);
  $('[data-act=hint]').textContent = `힌트 ${3 - g.hints}`;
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
  const g = game, d = spec(g.n), st = starsFor(g.misses, g.hints), again = !!s.stars[g.n];
  // 다시 깨면 보상은 30%
  const xp = again ? Math.round(d.xp * .3) : d.xp, coins = (again ? Math.round(d.coins * .3) : d.coins) + (st === 3 && !again ? 5 : 0);
  const ups = reward(s, xp, coins);
  s.stars[g.n] = Math.max(s.stars[g.n] || 0, st); s.current = null; persist();
  sel = -1; draw(fresh); game = null; play('win');
  const n = g.n;
  setTimeout(() => {
    if ($('#board') === null || game) return; // 그 사이 다른 화면으로 나갔다
    app.innerHTML = `<section class="hero win">${ups ? `<p class="up">레벨 ${levelOf(s.xp).level} 달성!</p>` : ''}<h1>그림을 찾았어요!</h1><div class="photo">${scene(n)}</div><p class="stars" aria-label="별 ${st}개">${starText(st)}</p><p><b>경험치 +${xp} · 코인 +${coins}</b></p>${n < STAGES ? `<button class="main" data-stage="${n + 1}">다음 스테이지</button>` : '<p>모든 스테이지를 깼어요!</p>'}<button data-go="home">처음 화면</button></section>`;
  }, 1100);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.go === 'home') { persist(); if (history.state?.in) history.back(); else home(); }
  else if (d.go === 'play') s.current ? resume() : start(next());
  else if (d.go === 'stages') stages();
  else if (d.go === 'shop') shop();
  else if (d.go === 'mute') { s.mute = sound.mute = !s.mute; persist(); play('tap'); home(); }
  else if (d.page) stages(+d.page);
  else if (d.stage) start(+d.stage);
  else if (d.hat) {
    const [name, price] = HATS[d.hat];
    if (!s.owned.includes(d.hat)) {
      if (s.coins < price) return toast(`코인이 ${price - s.coins}개 더 필요해요`);
      if (!confirm(`${name}, ${price} 코인으로 살까요?`)) return;
      s.coins -= price; s.owned.push(d.hat); s.wear = d.hat; play('buy');
    } else { s.wear = s.wear === d.hat ? '' : d.hat; play('tap'); }
    persist(); const y = scrollY; shop(); scrollTo(0, y);
  }
  else if (!game) return;
  else if (d.cell) { sel = +d.cell; play('tap'); draw(); }
  else if (d.num) put(+d.num);
  else if (d.act === 'note') { notes = !notes; draw(); }
  else if (d.act === 'undo') { const u = game.undo.pop(); if (u) { [game.cells, game.notes] = u; persist(); draw(); } }
  else if (d.act === 'erase') { if (sel >= 0 && !game.puzzle[sel] && game.cells[sel] !== game.solution[sel]) { remember(); game.cells[sel] = 0; game.notes[sel] = 0; persist(); draw(); } }
  else if (d.act === 'hint') {
    if (game.hints >= 3) return say('think', '힌트를 다 썼어요. 할 수 있어요!');
    if (sel < 0 || game.cells[sel] === game.solution[sel]) return say('think', '힌트를 볼 빈 쿠키를 골라 주세요');
    game.hints++; put(game.solution[sel], true);
  }
});
home();
if ('serviceWorker' in navigator) {
  const old = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (old) toast('새 버전을 받았어요. 앱을 다시 열면 바뀌어요'); });
  navigator.serviceWorker.register('./sw.js').catch(() => { if (!old) toast('오프라인 준비에 실패했어요'); });
  navigator.serviceWorker.ready.then(() => { document.documentElement.dataset.offline = 'ready'; });
}
navigator.storage?.persist?.();
