// 대문과 인트로. 3D를 못 여는 기기에서는 그림 배경을 쓴다
import { levelOf } from './state.js';
import { mochi } from './mochi.js';
import { music, play, wake } from './sound.js';
import { app, $, s, persist } from './ui.js';
let live = null; // 지금 떠 있는 3D 배경
const LOGO = '<div class="logo" role="heading" aria-level="1" aria-label="모찌의 구름섬 여행"><small>모찌의</small><b><span>구</span><span>름</span><span>섬</span> <span>여</span><span>행</span></b></div>';
export function stop() { live?.end(); live = null; }
function run(cv, make, step) {
  const me = { over: false, id: 0, scene: null, end() { me.over = true; cancelAnimationFrame(me.id); removeEventListener('resize', fit); me.scene?.dispose(); } }, fit = () => me.scene?.size(); live = me;
  make().then(sc => { if (me.over) return sc.dispose(); me.scene = sc; sc.size(); addEventListener('resize', fit); let last = 0; const f = now => { if (me.over) return; if (!cv.isConnected) return stop(); me.id = requestAnimationFrame(f); const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; step(sc, dt, me); }; me.id = requestAnimationFrame(f); }).catch(e => { console.warn(e); if (!me.over) { s.flat = true; cv.remove(); } });
  return me;
}
const tile = (go, name, sub, art) => `<button class="tile ${go}" data-go="${go}">${art}<b>${name}</b><small>${sub}</small></button>`;
export function door({ kart, party, puzzle, today, badge }) {
  stop(); const l = levelOf(s.xp), p = s.story;
  app.innerHTML = `<div class="door ${s.flat ? 'flat' : ''}">${s.flat ? `<div class="still">${mochi('happy', 190, s.wear)}</div>` : '<canvas aria-hidden="true"></canvas>'}<header><b>Lv.${l.level}</b><div class="bar"><i style="width:${l.into / l.need * 100}%"></i></div><b class="coin">${s.coins} 코인</b></header>${LOGO}<button class="poke" data-go="poke" aria-label="모찌 쓰다듬기"></button>
<nav><button class="quest-door" data-go="story"><small>어드벤처</small><b>모찌와 별나무</b><span>${p ? `${p.ch}장 · Lv.${p.lv} 이어서 떠나기` : '별 조각을 찾아 떠나기'}</span></button><div class="tiles">${tile('karts', '카트', kart, '<svg viewBox="0 0 48 48"><path d="M6 32q0-8 8-8h20q8 0 8 8v5H6z" fill="#ff5f7e"/><circle cx="14" cy="38" r="6" fill="#4a3548"/><circle cx="34" cy="38" r="6" fill="#4a3548"/><circle cx="24" cy="18" r="10" fill="#fff6f2"/></svg>')}${tile('party', '파티', party, '<svg viewBox="0 0 48 48"><path d="M8 42l10-26 16 16z" fill="#ffb84d"/><g fill="#ff5f8f"><circle cx="32" cy="10" r="4"/><circle cx="41" cy="22" r="3"/></g><path d="M24 14q2-8 8-6M34 28q8-2 8 6" stroke="#5cb8f0" stroke-width="3" fill="none"/></svg>')}${tile('puzzles', '퍼즐', puzzle, '<svg viewBox="0 0 48 48"><path d="M8 14h11q-3-9 5-9t5 9h11v11q-9-3-9 5t9 5v7H8z" fill="#7b6cf0"/></svg>')}</div>
<div class="small"><button data-go="today">오늘의 모험<small>${today}</small></button><button data-go="shop">옷장</button><button data-go="badges">업적<small>${badge}</small></button><button data-go="more">설정</button></div></nav></div>`;
  music('home'); const cv = $('.door canvas');
  if (cv) run(cv, () => import('./title3d.js').then(m => m.titleScene(cv, s.wear)), (sc, dt) => { sc.st.pace(dt); sc.frame(dt); sc.st.draw(); cv.classList.add('on'); });
}
export function poke() { play('good'); live?.scene?.poke?.(); }
export function intro(done) {
  stop(); s.seen = true; persist(); app.innerHTML = '<div class="film"><canvas aria-hidden="true"></canvas><p id="line" role="status"></p><div class="tap">화면을 누르면 소리가 나요</div><button data-go="skip">건너뛰기</button></div>';
  const cv = $('.film canvas'), box = $('.film'); let t = 0, lines = [], len = 99, end = false, boom = false; music('tale'); const quit = () => { if (end) return; end = true; stop(); done(); }; box.addEventListener('pointerdown', () => { wake(); $('.tap')?.remove(); });
  const me = run(cv, () => import('./intro3d.js').then(m => { lines = m.LINES; len = m.LENGTH; return m.introScene(cv, s.wear); }), (sc, dt) => {
    t += dt; sc.pace(dt); sc.draw(t); cv.classList.add('on'); const l = lines.find(([a, b]) => t >= a && t < b), e = $('#line'), text = l?.[2] ?? ''; if (e.textContent !== text) { e.textContent = text; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); }
    if (t > 11.6 && !boom) { boom = true; play('smash'); play('slam'); navigator.vibrate?.(120); } box.classList.toggle('white', (t > 29.2 && t < 29.75) || t > len - .7); if (t > 37 && !$('.film .logo')) box.insertAdjacentHTML('beforeend', LOGO); if (t > len) quit();
  }); setTimeout(() => { if (s.flat && !me.scene) quit(); }, 6000); return quit;
}
