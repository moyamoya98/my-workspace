// 얼음 깨기 화면
import { ICE_STAGES, iceSpec, makeIce, sprite, clue, lines } from './ice.js';
import { starsFor } from './puzzle.js';
import { play } from './sound.js';
import { burst, word } from './fx.js';
import { app, $, s, persist, saved, top, buddy, deeper, finish, say } from './ui.js';
let g = null, m = null, flag = false; // marks: 0 얼음, 1 깨짐, 2 표시, 3 빈 눈
function open() {
  g = saved('ice'); m = makeIce(g.n); flag = false; deeper();
  app.innerHTML = `${top(`얼음 ${g.n}${m.gold ? ' · 황금' : ''}`)}${buddy}<div id="ice" style="--n:${m.size}"></div>
<div class="modes"><button data-act="hammer">망치로 깨기</button><button data-act="flag">눈 표시하기</button></div><div class="tools two"><button data-act="hint"></button><button data-act="help">방법 보기</button></div>`;
  say('think', g.n <= 3 ? '숫자는 이어서 깰 얼음 개수예요!' : '요정이 얼음 속에 있어요!'); draw();
}
function draw(fresh = []) {
  const { size, pic, color, spots } = m, L = lines(size), done = L.map(l => l.every(i => !pic[i] || g.marks[i] === 1));
  const hint = (x, cl) => `<span class="clue ${cl} ${done[x] ? 'done' : ''}">${clue(L[x].map(i => pic[i])).map(k => `<b>${k}</b>`).join('')}</span>`;
  let h = '<span></span>' + Array.from({ length: size }, (_, c) => hint(size + c, 'up')).join('');
  for (let r = 0; r < size; r++) { h += hint(r, 'side'); for (let c = 0; c < size; c++) {
    const i = r * size + c, k = g.marks[i];
    h += `<button data-ice="${i}" class="m${k} ${fresh.includes(i) ? 'smash' : ''}" ${k === 1 ? `style="background:${color[spots[i]]}"` : ''} aria-label="${r + 1}행 ${c + 1}열 ${['얼음', '깨짐', '표시', '빈 눈'][k]}"></button>`;
  } }
  $('#ice').innerHTML = h;
  if (fresh.length && g.marks[fresh[0]] !== 3 || fresh.length > 1) burst(fresh.map(i => $(`[data-ice="${i}"]`)), 't-ice'); if (fresh.length > 1) word('쨍그랑!', $('#ice'));
  $('[data-act=hammer]').classList.toggle('on', !flag); $('[data-act=flag]').classList.toggle('on', flag);
  $('[data-act=hint]').textContent = `힌트 ${3 - g.hints}`;
}
function hit(i, hint = false) {
  const k = g.marks[i];
  if (k === 1 || k === 3) return;
  if (flag && !hint) { g.marks[i] = k ? 0 : 2; play('tap'); persist(); return draw(); }
  if (k === 2 && !hint) return say('think', '표시한 곳이에요. 깨려면 표시를 지워 주세요');
  if (!m.pic[i]) { g.marks[i] = 3; g.misses++; play('bad'); say('oops', '앗, 여긴 눈만 있어요'); persist(); return draw([i]); }
  g.marks[i] = 1; const L = lines(m.size).filter(l => l.includes(i) && l.every(j => !m.pic[j] || g.marks[j] === 1));
  L.flat().forEach(j => { if (!m.pic[j]) g.marks[j] = 3; });
  play(L.length ? 'smash' : 'crack'); navigator.vibrate?.(L.length ? 35 : 12);
  say(L.length ? 'cheer' : 'happy', L.length ? '한 줄을 다 깼어요!' : '쨍그랑!');
  const fresh = L.length ? [i, ...new Set(L.flat().filter(j => j !== i))] : [i];
  if (m.pic.every((v, j) => !v || g.marks[j] === 1)) { const was = g; draw(fresh); g = null; return finish('ice', was.n, starsFor(was.misses, was.hints), iceSpec(was.n), '요정을 구했어요!'); }
  persist(); draw(fresh);
}
export default {
  id: 'ice', name: '쨍그랑! 얼음 요정', desc: '숫자를 보고 얼음을 깨요', icon: () => sprite(97), total: ICE_STAGES,
  label: n => `${iceSpec(n).size}×${iceSpec(n).size}`, gold: n => iceSpec(n).gold, thumb: sprite,
  create(n) {
    const { size, pic } = makeIce(n), marks = Array(size * size).fill(0);
    for (const l of lines(size)) if (l.every(i => !pic[i])) l.forEach(i => { marks[i] = 3; }); // 0인 줄은 처음부터 눈
    return { n, marks, misses: 0, hints: 0 };
  },
  open, leave() { g = null; },
  show() { const i = m.pic.findIndex((v, i) => v && g.marks[i] !== 1); return g.n > 2 || i < 0 ? null : [`[data-ice="${i}"]`]; },
  click(d) {
    if (!g) return;
    if (d.ice) hit(+d.ice);
    else if (d.act === 'hammer' || d.act === 'flag') { flag = d.act === 'flag'; draw(); }
    else if (d.act === 'help') say('happy', '2 1이면 얼음 2개를 이어서 깨고, 한 칸 이상 띄운 뒤 1개를 더 깨요');
    else if (d.act === 'hint') {
      if (g.hints >= 3) return say('think', '힌트를 다 썼어요. 할 수 있어요!');
      const left = m.pic.map((v, i) => v && g.marks[i] !== 1 ? i : -1).filter(i => i >= 0);
      g.hints++; hit(left[Math.floor(Math.random() * left.length)], true);
    }
  },
};
