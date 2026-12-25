import { levelOf } from './state.js';
import { mochi, HATS } from './mochi.js';
import { sprites } from './art.js';
import { sound, play } from './sound.js';
import { app, s, games, starsOf, saved, setSaved, next, persist, starText, toast, top, deeper } from './ui.js';
import friends from './game-friends.js';
import ice from './game-ice.js';
import jars from './game-jars.js';
import blocks from './game-blocks.js';
import push from './game-push.js';
import match from './game-match.js';
import road from './game-road.js';
import { kart, cup, time, garage, upgrade } from './game-kart.js';
import { party, partyIsle } from './game-party.js';
import { BADGES, award, daily, dayKey, taskText, DAILY_COINS } from './quests.js';

for (const g of [kart, cup, time, match, friends, blocks, road, jars, push, ice, ...party]) games[g.id] = g;
const PAGE = 12;
let active = null, atHome = false, stale = false;
sound.mute = s.mute;
document.body.insertAdjacentHTML('afterbegin', sprites());
const leave = () => { active?.leave(); active = null; atHome = false; };
// 새 버전을 받으면 처음 화면에서만 바꿔서, 하던 게임이 끊기지 않게 한다
const refresh = () => { if (stale && atHome) { persist(); location.reload(); } };
addEventListener('popstate', () => { persist(); home(); });

function home() {
  leave(); atHome = true; refresh();
  if (s.daily?.date !== dayKey()) { s.daily = daily(dayKey(), games); persist(); }
  const got = award(s); if (got.length) { persist(); toast(`업적 ${got.length}개를 이뤘어요!`); }
  const l = levelOf(s.xp), d = s.daily;
  app.innerHTML = `<header><b>Lv.${l.level}</b><div class="bar"><i style="width:${l.into / l.need * 100}%"></i></div><span>${l.into}/${l.need}</span><b class="coin">${s.coins} 코인</b></header>
<section class="hero">${mochi('happy', 120, s.wear)}<h1>모찌의 구름섬 여행</h1></section>
<section class="today"><h2>오늘의 모험 <small>도장 ${s.stamps}개</small></h2>${d.tasks.map(t => `<p class="${t.have >= t.goal ? 'done' : ''}"><span>${taskText(t, games)}</span><b>${t.have >= t.goal ? '완료' : `${t.have}/${t.goal}`}</b></p>`).join('')}<small>${d.paid ? '오늘 도장을 받았어요. 내일 또 만나요!' : `셋 다 하면 도장과 ${DAILY_COINS} 코인`}</small></section>
${Object.values(games).filter(g => !g.party).map(g => { const head = { kart: '카트 섬', match: '퍼즐 섬' }[g.id], c = saved(g.id), total = Object.values(starsOf(g.id)).reduce((a, b) => a + b, 0), n = c?.n ?? next(g.id);
    return `${g.id === 'match' ? '<h2 class="isle">파티 섬</h2><button class="party-door" data-go="party"><b>친구들과 미니게임!</b><small>짧고 신나는 게임 ' + party.length + '가지</small></button>' : ''}${head ? `<h2 class="isle">${head}${g.id === 'kart' ? '<button data-go="garage">카트 차고</button>' : ''}</h2>` : ''}<section class="panel ${g.id}"><span class="icon">${g.icon()}</span><div><h2>${g.name}</h2><p>${g.desc}</p></div><button data-list="${g.id}" aria-label="${g.name} 스테이지 목록">목록<small>★${total}</small></button><button class="main" data-play="${g.id}" aria-label="${g.name} ${n}단계 ${c ? '이어하기' : '시작'}">${n}<small>${c ? '이어하기' : '시작'}</small></button></section>`; }).join('')}
<div class="cards"><button class="card" data-go="shop"><b>모찌 옷장</b><small>의상 ${s.owned.length}/${Object.keys(HATS).length}</small></button><button class="card" data-go="badges"><b>업적</b><small>${s.badges.length}/${BADGES.length}</small></button><button class="card" data-go="mute"><b>소리 ${s.mute ? '꺼짐' : '켜짐'}</b><small>눌러서 바꾸기</small></button></div>`;
}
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
function start(id, n) {
  if (games[id].live) { leave(); active = games[id]; return active.open(n); } // 카트처럼 이어하기가 없는 게임
  const c = saved(id);
  if (c && c.n !== n && !confirm(`진행 중인 스테이지 ${c.n}을 그만두고 시작할까요?`)) return;
  if (c?.n !== n) { setSaved(id, games[id].create(n)); persist(); }
  leave(); active = games[id]; active.open();
}
function wear(k) {
  const [name, price] = HATS[k];
  if (!s.owned.includes(k)) {
    if (s.coins < price) return toast(`코인이 ${price - s.coins}개 더 필요해요`);
    if (!confirm(`${name}, ${price} 코인으로 살까요?`)) return;
    s.coins -= price; s.owned.push(k); s.wear = k; play('buy'); award(s);
  } else { s.wear = s.wear === k ? '' : k; play('tap'); }
  persist(); const y = scrollY; shop(); scrollTo(0, y);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
document.addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.go === 'home') { persist(); if (history.state?.in) history.back(); else home(); }
  else if (d.go === 'shop') shop();
  else if (d.go === 'badges') badges();
  else if (d.go === 'party') { leave(); partyIsle(); }
  else if (d.go === 'garage') { leave(); garage(); }
  else if (d.part) upgrade(d.part);
  else if (d.go === 'mute') { s.mute = sound.mute = !s.mute; persist(); play('tap'); home(); }
  else if (d.play) start(d.play, saved(d.play)?.n ?? next(d.play));
  else if (d.list) list(d.list, d.page === undefined ? undefined : +d.page);
  else if (d.stage) start(d.game, +d.stage);
  else if (d.hat) wear(d.hat);
  else active?.click(d);
});
home();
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
