// 유리병 팡팡 화면
import { JAR_STAGES, CAP, jarSpec, makeJars, movable, pour, full, solved } from './jars.js';
import { mochi } from './mochi.js';
import { FRIENDS, friend } from './art.js';
import { play } from './sound.js';
import { app, $, s, persist, saved, top, buddy, deeper, finish } from './ui.js';
let g = null, sel = -1;
const say = (mood, t) => { $('#face').innerHTML = mochi(mood, 84, s.wear); $('#say').textContent = t; };
const START = '같은 친구 넷을 한 병에 모아요!';
function open() {
  g = saved('jars'); sel = -1; deeper();
  const sp = jarSpec(g.n);
  app.innerHTML = `${top(`유리병 ${g.n}${sp.gold ? ' · 황금' : ''}`)}${buddy}<div id="jars"></div><div class="tools"><button data-act="undo">되돌리기</button><button data-act="again">처음부터</button><button data-act="extra">병 추가</button><button data-act="help">방법</button></div>`;
  say('think', sp.gold ? '쿠키 속에 누가 있을까요?' : START); draw();
}
function draw(pop = -1) {
  const per = Math.min(6, Math.ceil(g.jars.length / 2));
  $('#jars').style.setProperty('--k', per);
  $('#jars').innerHTML = g.jars.map((j, i) => {
    const f = full(j), label = j.length ? j.map(x => x > 10 ? '가려짐' : FRIENDS[x - 1][0]).join(', ') : '빈 병';
    return `<button class="jar ${i === sel ? 'sel' : ''} ${f ? 'popped' : ''} ${i === pop ? 'smash' : ''}" data-jar="${i}" aria-label="${i + 1}번 병: ${label}">${Array.from({ length: CAP }, (_, k) => { const x = j[CAP - 1 - k]; return x ? x > 10 ? '<span class="cookie">?</span>' : friend(x) : '<span></span>'; }).join('')}${i === pop ? '<em></em><em></em><em></em><em></em>' : ''}</button>`;
  }).join('');
  $('[data-act=extra]').disabled = g.extra; $('[data-act=undo]').disabled = !g.undo.length;
}
function tap(i) {
  if (full(g.jars[i])) { sel = -1; return draw(); }
  if (sel < 0) { if (g.jars[i].length) { sel = i; play('tap'); draw(); } return; }
  if (sel === i) { sel = -1; return draw(); }
  if (!movable(g.jars, sel, i)) { sel = g.jars[i].length ? i : -1; play('tap'); return draw(); }
  g.undo.push(g.jars); if (g.undo.length > 60) g.undo.shift();
  g.jars = pour(g.jars, sel, i); sel = -1;
  const f = full(g.jars[i]);
  if (f) { play('smash'); navigator.vibrate?.(35); say('cheer', `${FRIENDS[g.jars[i][0] - 1][0]} 친구들이 병에서 나왔어요!`); } else play('good');
  if (solved(g.jars)) { const was = g; draw(i); g = null; return finish('jars', was.n, was.extra ? 1 : was.back > 3 ? 2 : 3, jarSpec(was.n), '모두 모였어요!'); }
  if (!g.jars.some((_, a) => g.jars.some((_, b) => movable(g.jars, a, b)))) say('oops', '막혔어요! 되돌리거나 병을 추가해 보세요');
  persist(); draw(f ? i : -1);
}
export default {
  id: 'jars', name: '팡팡! 유리병 친구', desc: '뒤섞인 친구들을 옮겨서 넷씩 모으면 유리병이 팡! 하고 깨져요.', total: JAR_STAGES,
  label: n => `친구 ${jarSpec(n).kinds}종`, gold: n => jarSpec(n).gold,
  thumb: n => { const a = n * 2 % 9 + 1, b = n * 5 % 9 + 1; return `<svg class="scene" viewBox="0 0 100 100" role="img" aria-label="병에서 나온 친구들"><rect width="100" height="100" fill="${['#ffe3ee', '#e2f4ff', '#e6f7dc', '#fff1cc'][n % 4]}"/><use href="#f${a}" x="6" y="8" width="42" height="42"/><use href="#f${b === a ? b % 9 + 1 : b}" x="52" y="8" width="42" height="42"/><svg x="18" y="42" width="64" height="58" viewBox="0 0 200 180">${mochi('cheer', 200)}</svg></svg>`; },
  create: n => ({ n, jars: makeJars(n).jars, undo: [], back: 0, extra: false }),
  open, leave() { g = null; },
  click(d) {
    if (!g) return;
    if (d.jar) tap(+d.jar);
    else if (d.act === 'undo' && g.undo.length) { g.jars = g.undo.pop(); g.back++; sel = -1; say('think', '한 번 되돌렸어요'); persist(); draw(); }
    else if (d.act === 'again') { g.jars = makeJars(g.n).jars; g.undo = []; g.back = 0; g.extra = false; sel = -1; say('think', START); persist(); draw(); }
    else if (d.act === 'extra' && !g.extra) { g.jars = [...g.jars, []]; g.undo = []; g.extra = true; say('happy', '빈 병을 하나 더 놓았어요. 별은 1개가 돼요'); persist(); draw(); }
    else if (d.act === 'help') say('happy', '빈 병이나 같은 친구 위로만 옮길 수 있어요. 되돌리기 3번까지는 별 3개!');
  },
};
