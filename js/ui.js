// 모든 게임이 함께 쓰는 화면 도구와 저장
import { load, save, spare, reward, levelOf } from './state.js';
import { play } from './sound.js';
import { confetti } from './fx.js';
import { mochi } from './mochi.js';
import { advance, award, DAILY_COINS } from './quests.js';
export const app = document.querySelector('#app'), $ = q => document.querySelector(q);
export const s = load(); spare();
export const games = {}; // 게임 id → 게임. app.js에서 등록한다
export const starsOf = id => id === 'friends' ? s.stars : (s.clear[id] ??= {});
export const saved = id => id === 'friends' ? s.current : s.saves[id];
export const setSaved = (id, v) => { if (id === 'friends') s.current = v; else s.saves[id] = v; };
export const next = id => { let n = 1; while (n < games[id].total && starsOf(id)[n]) n++; return n; };
export const persist = () => { if (!save(s)) toast('저장 공간이 부족해 저장하지 못했어요'); };
export const starText = k => '★'.repeat(k) + '☆'.repeat(3 - k);
export function toast(t) {
  $('.toast')?.remove();
  const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t;
  document.body.append(e); setTimeout(() => e.remove(), 2600);
}
// 되돌릴 수 없는 일은 모찌가 한 번 더 묻는다
export const asking = () => $('.asking');
export function sure(text, yes, no, mood = 'think') {
  asking()?.remove(); const e = document.createElement('div'), from = document.activeElement; e.className = 'asking'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', text);
  e.innerHTML = `<section>${mochi(mood, 110, s.wear)}<p>${text}</p><div><button data-say="no">${no}</button><button class="main" data-say="yes">${yes}</button></div></section>`; document.body.append(e); e.querySelector('.main').focus(); play('tap');
  return new Promise(ok => { const end = v => { e.remove(); removeEventListener('popstate', bye); from?.focus?.(); ok(v); }, bye = () => end(false); addEventListener('popstate', bye); e.addEventListener('keydown', k => { if (k.key === 'Escape') end(false); }); e.addEventListener('click', c => { c.stopPropagation(); const say = c.target.closest('button')?.dataset.say; if (say || c.target === e) end(say === 'yes'); }); });
}
export const top = title => `<header><button data-go="home" aria-label="처음 화면으로">←</button><b>${title}</b><b class="coin">${s.coins} 코인</b></header>`;
export const say = (mood, text) => { $('#face').innerHTML = mochi(mood, 84, s.wear); $('#say').textContent = text; };
export const buddy = '<div class="buddy"><span id="face"></span><p id="say" role="status"></p></div>';
// 안드로이드 뒤로 가기 버튼이 앱을 닫지 않고 처음 화면으로 가게 한다
export const deeper = () => { if (!history.state?.in) history.pushState({ in: 1 }, ''); scrollTo(0, 0); };
// 보상과 저장은 바로, 축하 화면은 깨지는 모습을 보여 준 뒤에
// more: 결과 화면에 덧붙일 버튼
export function finish(id, n, st, d, title, wait = 1100, more = '') {
  const stars = starsOf(id), again = !!stars[n], g = games[id];
  const xp = again ? Math.round(d.xp * .3) : d.xp, coins = (again ? Math.round(d.coins * .3) : d.coins) + (st === 3 && !again ? 5 : 0);
  const ups = reward(s, xp, coins);
  stars[n] = Math.max(stars[n] || 0, st); setSaved(id, null);
  const day = advance(s, id, st), got = award(s); persist(); play('win');
  const news = [...(day ? [`오늘의 모험 완료! 도장 1개 · 코인 +${DAILY_COINS}`] : []), ...got.map(b => `업적 "${b.name}" · 코인 +${b.coins}`)];
  const mark = app.firstElementChild;
  setTimeout(() => {
    if (app.firstElementChild !== mark) return; // 그 사이 다른 화면으로 나갔다
    confetti(); app.innerHTML = `<section class="hero win">${ups ? `<p class="up">레벨 ${levelOf(s.xp).level} 달성!</p>` : ''}<h1>${title}</h1><div class="photo">${g.thumb(n)}</div><p class="stars" aria-label="별 ${st}개">${[1, 2, 3].map(i => `<i class="${i <= st ? 'won' : ''}">${i <= st ? '★' : '☆'}</i>`).join('')}</p><p><b>경험치 +${xp} · 코인 +${coins}</b></p>${news.map(x => `<p class="news">${x}</p>`).join('')}${n < g.total ? `<button class="main" data-game="${id}" data-stage="${n + 1}">다음 스테이지</button>` : g.live ? '' : '<p>모든 스테이지를 깼어요!</p>'}${g.live ? `<button data-game="${id}" data-stage="${n}">${g.party ? '다시 하기' : '다시 달리기'}</button>` : ''}${more}<button data-go="home">처음 화면</button></section>`;
  }, wait);
}
