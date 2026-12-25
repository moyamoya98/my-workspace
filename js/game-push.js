// 영차 구름 상자 화면
import { LEVELS } from './push-levels.js';
import { parse, move, walks, pathTo, solvePush } from './push.js';
import { mochi } from './mochi.js';
import { friend, gather } from './art.js';
import { play } from './sound.js';
import { burst, leap, word } from './fx.js';
import { app, $, s, persist, saved, top, buddy, deeper, finish, say } from './ui.js';
let g = null, b = null, walking = 0, from = null;
const spec = n => { const gold = n % 10 === 0, m = gold ? 2 : 1, par = LEVELS[n - 1][1]; return { gold, par, xp: (15 + par * 4) * m, coins: (6 + par) * m }; };
const who = i => (i * 7 + g.n) % 9 + 1; // 목표 자리마다 정해진 친구
function open() {
  g = saved('push'); b = { ...parse(LEVELS[g.n - 1][0]), me: g.me, boxes: g.boxes, goals: g.goals }; deeper();
  app.innerHTML = `${top(`구름 상자 ${g.n}${spec(g.n).gold ? ' · 황금' : ''}`)}${buddy}<div id="yard" style="--w:${b.w};--h:${b.h}"></div>
<div class="control"><div class="dpad">${[['up', '위로', '▲'], ['left', '왼쪽', '◀'], ['right', '오른쪽', '▶'], ['down', '아래로', '▼']].map(([d, l, t]) => `<button class="${d}" data-dir="${d}" aria-label="${l}">${t}</button>`).join('')}</div><div class="side"><button data-act="undo">되돌리기</button><button data-act="hint"></button><button data-act="again">처음부터</button></div></div>`;
  const y = $('#yard');
  y.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; });
  y.addEventListener('pointerup', e => { if (!from || !g) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) go(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'); });
  say('think', '상자를 별 자리로 밀면 팡 터져요!'); draw();
}
function draw(pop = -1, mood = 'happy') {
  $('#yard').innerHTML = b.walls.map((w, i) => `<button data-sq="${i}" class="${w ? 'bush' : ''} ${b.goals.includes(i) ? 'goal' : ''} ${i === pop ? 'smash' : ''}" aria-label="${w ? '덤불' : i === b.me ? '모찌' : b.boxes.includes(i) ? '상자' : b.goals.includes(i) ? '별 자리' : '빈칸'}">${b.boxes.includes(i) ? '<span class="box"></span>' : ''}${i === b.me ? mochi(mood, 60, s.wear) : ''}</button>`).join('');
  if (pop >= 0) { const e = $(`[data-sq="${pop}"]`); burst([e], 't-crate', { stars: 8 }); leap([e], `f${who(pop)}`, 0); word('팡!', $('#yard')); }
  $('[data-act=undo]').disabled = !g.undo.length; $('[data-act=hint]').textContent = `힌트 ${3 - g.hints}`;
}
function go(dir) {
  const o = move(b, dir); if (!o) return false;
  if (o.pushed) { g.undo.push([b.me, b.boxes, b.goals, g.pushes]); if (g.undo.length > 200) g.undo.shift(); g.pushes++; }
  b = o; Object.assign(g, { me: b.me, boxes: b.boxes, goals: b.goals });
  if (o.popped >= 0) { play('smash'); navigator.vibrate?.(35); say('cheer', '팡! 상자에서 친구가 나왔어요!'); } else if (o.pushed) play('tap');
  if (!b.boxes.length) { const w = g, sp = spec(w.n); draw(o.popped, 'cheer'); g = null; finish('push', w.n, w.hints ? 1 : w.pushes <= sp.par * 1.35 ? 3 : 2, sp, '상자를 모두 열었어요!'); return true; }
  persist(); draw(o.popped); return true;
}
function walk(path) { const id = ++walking; const next = () => { if (id !== walking || !g || !path.length) return; go(path.shift()); setTimeout(next, 70); }; next(); }
const create = n => { const l = parse(LEVELS[n - 1][0]); return { n, me: l.me, boxes: l.boxes, goals: l.goals, pushes: 0, hints: 0, undo: [] }; };
const reset = o => { walking++; b = { ...b, me: o.me, boxes: o.boxes, goals: o.goals }; Object.assign(g, o); };
export default {
  id: 'push', name: '영차! 구름 상자', total: LEVELS.length, desc: '상자를 별 자리로 밀면 팡!',
  label: n => `밀기 ${spec(n).par}번`, gold: n => spec(n).gold, thumb: n => gather(n, 2), create, open,
  icon: () => '<svg viewBox="0 0 64 64"><rect x="7" y="9" width="50" height="48" rx="8" fill="#e0a25c" stroke="#a8683c" stroke-width="4"/><path d="M7 24h50M32 9v48" stroke="#a8683c" stroke-width="4"/><path d="M32 26l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffe07a"/></svg>',
  leave() { walking++; g = null; },
  show() { const x = g.n > 2 ? null : solvePush(b)?.[0]; if (!x) return null; const at = x.box - { up: -b.w, down: b.w, left: -1, right: 1 }[x.dir], box = `[data-sq="${x.box}"]`; return at === b.me ? [box] : [`[data-sq="${at}"]`, box]; },
  click(d) {
    if (!g) return;
    if (d.dir) { walking++; go(d.dir); }
    else if (d.sq) {
      const i = +d.sq, near = Object.entries({ up: -b.w, down: b.w, left: -1, right: 1 }).find(([, k]) => b.me + k === i);
      if (near && b.boxes.includes(i)) { walking++; go(near[0]); } else { const a = walks(b); if (a.has(i)) walk(pathTo(a, i)); }
    }
    else if (d.act === 'undo' && g.undo.length) { const [me, boxes, goals, pushes] = g.undo.pop(); reset({ me, boxes, goals, pushes }); say('think', '한 번 되돌렸어요'); persist(); draw(); }
    else if (d.act === 'again') { reset({ ...create(g.n), hints: g.hints }); say('think', '다시 해 봐요!'); persist(); draw(); }
    else if (d.act === 'hint') {
      if (g.hints >= 3) return say('think', '힌트를 다 썼어요. 할 수 있어요!');
      const sol = solvePush(b);
      if (!sol) return say('oops', '이대로는 막혀요. 되돌려 보세요!'); // 막힌 걸 알려 줄 때는 힌트를 쓰지 않는다
      g.hints++; persist(); draw(); $(`[data-sq="${sol[0].box}"]`).classList.add('tip');
      say('happy', `반짝이는 상자를 ${{ up: '위로', down: '아래로', left: '왼쪽으로', right: '오른쪽으로' }[sol[0].dir]} 밀어요`);
    }
  },
};
