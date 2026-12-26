// 대문과 인트로. 3D를 못 여는 기기에서는 그림 배경을 쓴다
import { levelOf } from './state.js';
import { mochi } from './mochi.js';
import { music, play, wake } from './sound.js';
import { app, $, s, persist } from './ui.js';
let live = null; // 지금 떠 있는 3D 배경
const LOGO = '<div class="logo" role="heading" aria-level="1" aria-label="모찌의 구름섬 여행"><small>모찌의</small><b><span>구</span><span>름</span><span>섬</span> <span>여</span><span>행</span></b></div>';
export function stop() { live?.end(); live = null; }
function run(cv, make, step, fail) {
  const me = { over: false, id: 0, scene: null, end() { me.over = true; cancelAnimationFrame(me.id); removeEventListener('resize', fit); me.scene?.dispose(); } }, fit = () => me.scene?.size(); live = me;
  make().then(sc => { if (me.over) return sc.dispose(); me.scene = sc; sc.size(); addEventListener('resize', fit); let last = 0; const f = now => { if (me.over) return; if (!cv.isConnected) return stop(); me.id = requestAnimationFrame(f); const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; step(sc, dt, me); }; me.id = requestAnimationFrame(f); }).catch(e => { console.warn(e); if (!me.over) { s.flat = true; cv.remove(); fail?.(); } });
  return me;
}
const tile = (go, name, sub, art) => `<button class="tile ${go}" data-go="${go}">${art}<b>${name}</b><small>${sub}</small></button>`;
export function door({ kart, party, puzzle, today, badge }) {
  stop(); const l = levelOf(s.xp), two = s.vol > 1 && s.story?.vol === 2 && s.story.book === 4, p = s.story;
  app.innerHTML = `<div class="door ${s.flat ? 'flat' : ''}">${s.flat ? `<div class="still">${mochi('happy', 190, s.wear)}</div>` : '<canvas aria-hidden="true"></canvas>'}<header><b>Lv.${l.level}</b><div class="bar"><i style="width:${l.into / l.need * 100}%"></i></div><b class="coin">${s.coins} 코인</b></header>${LOGO}<button class="poke" data-go="poke" aria-label="모찌 쓰다듬기"></button>
<nav><div class="tiles">${tile('puzzles', '퍼즐', puzzle, '<svg viewBox="0 0 48 48"><path d="M8 14h11q-3-9 5-9t5 9h11v11q-9-3-9 5t9 5v7H8z" fill="#7b6cf0"/></svg>')}${tile('party', '파티', party, '<svg viewBox="0 0 48 48"><path d="M8 42l10-26 16 16z" fill="#ffb84d"/><g fill="#ff5f8f"><circle cx="32" cy="10" r="4"/><circle cx="41" cy="22" r="3"/></g><path d="M24 14q2-8 8-6M34 28q8-2 8 6" stroke="#5cb8f0" stroke-width="3" fill="none"/></svg>')}${tile('karts', '카트', kart, '<svg viewBox="0 0 48 48"><path d="M6 32q0-8 8-8h20q8 0 8 8v5H6z" fill="#ff5f7e"/><circle cx="14" cy="38" r="6" fill="#4a3548"/><circle cx="34" cy="38" r="6" fill="#4a3548"/><circle cx="24" cy="18" r="10" fill="#fff6f2"/></svg>')}</div><button class="quest-door" data-go="story"><small>어드벤처</small><b>${two ? `모찌 이야기 · ${p.ch > 45 ? '첫 번째 달' : p.ch > 30 ? '이름을 먹는 바다' : '그믐 성'}` : '모찌 이야기 · 꺼진 별'}</b><span>${!p ? '별나무가 부러진 밤, 당번은 잠들어 있었다' : p.book !== 4 ? '새 이야기로 바뀌었습니다' : `${p.ch}화 · Lv.${p.lv} 이어서 떠나기`}</span></button><div class="small"><button data-go="today">오늘의 모험<small>${today}</small></button><button data-go="shop">옷장</button><button data-go="badges">업적<small>${badge}</small></button><button data-go="more">설정</button></div></nav></div>`;
  music('home'); const cv = $('.door canvas');
  if (cv) run(cv, () => import('./title3d.js').then(m => m.titleScene(cv, s.wear)), (sc, dt) => { sc.st.pace(dt); sc.frame(dt); sc.st.draw(); cv.classList.add('on'); });
}
export function poke() { play('good'); live?.scene?.poke?.(); }
// 영상 상영. 게임과 같은 3D 무대에서 바로 그린다
const FILMS = { intro: { file: () => import('./intro3d.js'), make: 'introScene', boom: 11.6, white: [29.2, 29.75], logo: 37 }, prologue: { file: () => import('./prologue3d.js'), make: 'prologueScene', boom: 11.4 }, kidnap: { file: () => import('./kidnap3d.js'), make: 'kidnapScene', boom: 17.4 }, fall: { file: () => import('./fall3d.js'), make: 'fallScene', boom: 32.4 }, climb: { file: () => import('./climb3d.js'), make: 'climbScene', boom: 27.2 } };
export const cut = () => skip?.();
let skip = null;
export function film(name, done) {
  stop(); const F = FILMS[name]; app.innerHTML = '<div class="film"><canvas aria-hidden="true"></canvas><p id="line" role="status"></p><div class="tap">화면을 누르면 소리가 나요</div><button data-go="skip">건너뛰기</button></div>';
  const cv = $('.film canvas'), box = $('.film'); let t = 0, lines = [], len = 99, boom = false; music('tale'); const quit = () => { if (skip !== quit) return; skip = null; stop(); if (box.isConnected) done(); }; skip = quit; box.addEventListener('pointerdown', () => { wake(); $('.tap')?.remove(); });
  run(cv, () => F.file().then(m => { lines = m.LINES; len = m.LENGTH; return m[F.make](cv, s.wear); }), (sc, dt) => {
    t += dt; sc.pace(dt); sc.draw(t); cv.classList.add('on'); const l = lines.find(([a, b]) => t >= a && t < b), e = $('#line'), text = l?.[2] ?? ''; if (e.textContent !== text) { e.textContent = text; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); }
    if (t > F.boom && !boom) { boom = true; play('smash'); play('slam'); navigator.vibrate?.(120); } box.classList.toggle('white', (F.white && t > F.white[0] && t < F.white[1]) || t > len - .7); if (F.logo && t > F.logo && !$('.film .logo')) box.insertAdjacentHTML('beforeend', LOGO); if (t > len) quit();
  }, quit);
}
export function intro(done) { s.seen = true; persist(); film('intro', done); }
