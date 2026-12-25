import { mochi, HATS } from './mochi.js';
import { preload } from './art.js';
import { sound, play, music, wake, rest } from './sound.js';
import { app, s, games, starsOf, saved, setSaved, next, persist, starText, toast, top, deeper, sure } from './ui.js';
import friends from './game-friends.js';
import ice from './game-ice.js';
import jars from './game-jars.js';
import blocks from './game-blocks.js';
import push from './game-push.js';
import match from './game-match.js';
import road from './game-road.js';
import { kart, cup, time, garage, upgrade } from './game-kart.js';
import story from './game-story.js';
import { cut, door, intro, poke, stop } from './home.js';
import { party, partyIsle } from './game-party.js';
import { levelOf, pack, unpack } from './state.js';
import { BADGES, award, daily, dayKey, taskText, DAILY_COINS } from './quests.js';

for (const g of [kart, cup, time, match, friends, blocks, road, jars, push, ice, ...party]) games[g.id] = g;
const PAGE = 12;
let active = null, atHome = false, stale = false;
sound.mute = s.mute;
preload(s.wear); preloadFx();
import { hand, clear, preloadFx } from './fx.js';
const leave = () => { active?.leave(); active = null; atHome = false; stop(); music(''); clear(); };
// 새 버전을 받으면 처음 화면에서만 바꿔서, 하던 게임이 끊기지 않게 한다
const refresh = () => { if (stale && atHome) { persist(); location.reload(); } };
addEventListener('popstate', () => { persist(); home(); });

function home() {
  leave(); atHome = true; refresh();
  if (s.daily?.date !== dayKey()) { s.daily = daily(dayKey(), games); persist(); }
  const got = award(s); if (got.length) { persist(); toast(`업적 ${got.length}개를 이뤘어요!`); }
  const sum = l => l.reduce((a, g) => a + Object.values(starsOf(g.id)).reduce((x, y) => x + y, 0), 0);
  door({ kart: `★${sum([kart, cup, time])}`, party: `★${sum(party)}`, puzzle: `★${sum(PUZZLES)}`, today: s.daily.paid ? '완료' : `${s.daily.tasks.filter(t => t.have >= t.goal).length}/3`, badge: `${s.badges.length}/${BADGES.length}` });
}
const PUZZLES = [match, friends, blocks, road, jars, push, ice];
const panel = g => { const c = saved(g.id), total = Object.values(starsOf(g.id)).reduce((a, b) => a + b, 0), n = c?.n ?? next(g.id);
  return `<section class="panel ${g.id}"><span class="icon">${g.icon()}</span><div><h2>${g.name}</h2><p>${g.desc}</p></div><button data-list="${g.id}" aria-label="${g.name} 스테이지 목록">목록<small>★${total}</small></button><button class="main" data-play="${g.id}" aria-label="${g.name} ${n}단계 ${c ? '이어하기' : '시작'}">${n}<small>${c ? '이어하기' : '시작'}</small></button></section>`; };
function isle(name, text, games, more = '') { leave(); deeper(); app.innerHTML = `${top(name)}<div class="lead with">${mochi('happy', 76, s.wear)}<p>${text}</p></div>${games.map(panel).join('')}${more}`; }
function today() {
  leave(); deeper(); const d = s.daily;
  app.innerHTML = `${top('오늘의 모험')}<section class="today"><h2>오늘 할 일 <small>도장 ${s.stamps}개</small></h2>${d.tasks.map(t => `<p class="${t.have >= t.goal ? 'done' : ''}"><span>${taskText(t, games)}</span><b>${t.have >= t.goal ? '완료' : `${t.have}/${t.goal}`}</b></p>`).join('')}<small>${d.paid ? '오늘 도장을 받았어요. 내일 또 만나요!' : `셋 다 하면 도장과 ${DAILY_COINS} 코인`}</small></section>${d.tasks.filter(t => t.game && games[t.game] && t.have < t.goal).map(t => panel(games[t.game])).join('')}`;
}
function more() { leave(); deeper(); app.innerHTML = `${top('설정')}<div class="cards"><button class="card" data-go="mute"><b>소리 ${s.mute ? '꺼짐' : '켜짐'}</b><small>눌러서 바꾸기</small></button><button class="card" data-go="flat"><b>3D 대문 ${s.flat ? '꺼짐' : '켜짐'}</b><small>끄면 배터리를 아껴요</small></button><button class="card" data-go="intro"><b>인트로 다시 보기</b><small>별나무 이야기</small></button><button class="card" data-go="pack"><b>저장 내보내기</b><small>새 폰으로 옮길 때</small></button><button class="card" data-go="unpack"><b>저장 불러오기</b><small>내보낸 파일 고르기</small></button></div>`; }
function carry() { persist(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pack(s)], { type: 'application/json' })); a.download = `mochi-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('저장 파일을 내려받았어요'); }
function bring() {
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
  f.onchange = async () => { const got = unpack(await f.files[0]?.text()); if (!got) return toast('모찌 저장 파일이 아니에요'); if (!await sure(`레벨 ${levelOf(got.xp).level}, ${got.coins} 코인 저장으로 바꿀까요? 지금 기록은 사라져요.`, '바꿀래요', '아니요')) return; Object.assign(s, got); persist(); location.reload(); }; f.click();
}
const film = () => { leave(); deeper(); intro(() => { if (history.state?.in) history.back(); else home(); }); };
function list(id, p = Math.floor((next(id) - 1) / PAGE)) {
  leave(); deeper();
  const g = games[id], open = next(id), stars = starsOf(id);
  app.innerHTML = `${top(g.name)}<div class="album">${Array.from({ length: PAGE }, (_, i) => p * PAGE + i + 1).filter(n => n <= g.total).map(n => {
    const st = stars[n], lock = n > open;
    return `<button data-game="${id}" data-stage="${n}" class="${g.gold(n) ? 'gold' : ''}" ${lock ? 'disabled' : ''} aria-label="스테이지 ${n}${lock ? ' 잠김' : ''}">${st ? g.thumb(n) : `<span class="hidden">${lock ? '잠김' : '도전!'}</span>`}<b>${n}</b><small>${st ? starText(st) : g.label(n)}</small></button>`;
  }).join('')}</div><div class="pager"><button data-list="${id}" data-page="${p - 1}" ${p ? '' : 'disabled'}>이전</button><span>${p + 1}/${Math.ceil(g.total / PAGE)}</span><button data-list="${id}" data-page="${p + 1}" ${(p + 1) * PAGE < g.total ? '' : 'disabled'}>다음</button></div>`;
}
function badges() {
  leave(); deeper();
  app.innerHTML = `${top('업적')}<div class="badges">${BADGES.map(b => { const own = s.badges.includes(b.id), have = Math.min(b.goal, b.have(s)); return `<section class="${own ? 'own' : ''}"><b>${b.name}</b><small>${own ? '달성!' : `${b.coins} 코인`}</small><span>${b.text}</span><div class="bar"><i style="width:${(own ? 1 : have / b.goal) * 100}%"></i></div></section>`; }).join('')}</div>`;
}
function shop() {
  leave(); deeper();
  app.innerHTML = `${top('모찌 옷장')}<section class="hero">${mochi('cheer', 190, s.wear)}</section><div class="cards">${Object.entries(HATS).map(([k, [name, price]]) => {
    const own = s.owned.includes(k);
    return `<button class="card item ${s.wear === k ? 'on' : ''}" data-hat="${k}">${mochi('happy', 96, k)}<b>${name}</b><small>${s.wear === k ? '입는 중 (눌러서 벗기)' : own ? '입기' : `${price} 코인`}</small></button>`;
  }).join('')}</div>`;
}
async function start(id, n) {
  if (games[id].live) { leave(); active = games[id]; return active.open(n); } // 카트처럼 이어하기가 없는 게임
  const c = saved(id);
  if (c && c.n !== n && !await sure(`${c.n}단계를 하던 중이에요. 그만두고 ${n}단계를 할까요?`, '새로 할래요', '아니요')) return;
  if (c?.n !== n) { setSaved(id, games[id].create(n)); persist(); }
  leave(); active = games[id]; active.open(); music('puzzle'); hand(active.show?.());
}
async function wear(k) {
  const [name, price] = HATS[k];
  if (!s.owned.includes(k)) {
    if (s.coins < price) return toast(`코인이 ${price - s.coins}개 더 필요해요`);
    if (!await sure(`${name}, ${price} 코인으로 살까요?`, '살래요', '다음에', 'happy')) return;
    s.coins -= price; s.owned.push(k); s.wear = k; play('buy'); award(s);
  } else { s.wear = s.wear === k ? '' : k; play('tap'); }
  persist(); const y = scrollY; shop(); scrollTo(0, y);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); rest(document.hidden); });
addEventListener('pagehide', persist);
document.addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.go === 'home') { persist(); if (history.state?.in) history.back(); else home(); }
  else if (d.go === 'shop') shop();
  else if (d.go === 'badges') badges();
  else if (d.go === 'party') { leave(); partyIsle(); }
  else if (d.go === 'garage') { leave(); garage(); }
  else if (d.part) upgrade(d.part);
  else if (d.go === 'karts') isle('카트 섬', '친구들과 씽씽! 쿠키를 모아 무적 대시를 해 봐요.', [kart, cup, time], '<button class="party-door" data-go="garage"><b>카트 차고</b><small>코인으로 카트를 강화해요</small></button>');
  else if (d.go === 'puzzles') isle('퍼즐 섬', '깨고, 터뜨리고, 구해 줘요. 천천히 해도 괜찮아요.', PUZZLES);
  else if (d.go === 'story') { leave(); active = story; story.open(); }
  else if (d.go === 'today') today();
  else if (d.go === 'more') more();
  else if (d.go === 'poke') poke();
  else if (d.go === 'intro') film();
  else if (d.go === 'skip') cut();
  else if (d.go === 'flat') { s.flat = !s.flat; persist(); play('tap'); more(); }
  else if (d.go === 'pack') carry();
  else if (d.go === 'unpack') bring();
  else if (d.go === 'mute') { s.mute = sound.mute = !s.mute; persist(); play('tap'); more(); }
  else if (d.play) start(d.play, saved(d.play)?.n ?? next(d.play));
  else if (d.list) list(d.list, d.page === undefined ? undefined : +d.page);
  else if (d.stage) start(d.game, +d.stage);
  else if (d.hat) wear(d.hat);
  else active?.click(d);
});
addEventListener('pointerdown', wake);
home(); if (!s.seen && !s.flat) film();
if ('serviceWorker' in navigator) {
  const old = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (old) { stale = true; refresh(); } });
  navigator.serviceWorker.register('./sw.js').then(r => {
    // 앱을 닫지 않고 다시 꺼내 볼 때도 새 버전을 확인한다. 인터넷이 없으면 조용히 넘어간다
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => { if (!old) toast('오프라인 준비에 실패했어요'); });
  navigator.serviceWorker.ready.then(() => { document.documentElement.dataset.offline = 'ready'; });
}
navigator.storage?.persist?.();
