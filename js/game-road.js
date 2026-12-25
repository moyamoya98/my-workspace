// 이리와 친구 길 화면
import { ROAD_STAGES, roadSpec, makeRoad, beside, joined, finished } from './road.js';
import { starsFor } from './puzzle.js';
import { friend, gather } from './art.js';
import { play } from './sound.js';
import { burst } from './fx.js';
import { app, $, s, persist, saved, top, buddy, deeper, finish, say } from './ui.js';
const INK = ['', '#ff8fa3', '#ffd65c', '#8ed682', '#86c0f5', '#a99fc4', '#ffb3dc', '#cf9a72', '#b49cf5', '#ffa768'];
let g = null, m = null, now = -1, pid = null;
function open() {
  g = saved('road'); m = makeRoad(g.n); now = -1; deeper();
  app.innerHTML = `${top(`친구 길 ${g.n}${m.gold ? ' · 황금' : ''}`)}${buddy}<div id="road" style="--n:${m.size}"></div><div class="tools three"><button data-act="hint"></button><button data-act="again">처음부터</button><button data-act="help">방법</button></div>`;
  const r = $('#road');
  r.addEventListener('pointerdown', e => { if (!g) return; const i = cell(e); if (i < 0) return; pid = e.pointerId; r.setPointerCapture(pid); grab(i); });
  r.addEventListener('pointermove', e => { if (e.pointerId === pid && now >= 0 && g) { const i = cell(e); if (i >= 0) toward(i); } });
  const end = e => { if (e.pointerId !== pid) return; pid = null; now = -1; if (g) { persist(); check(); } };
  r.addEventListener('pointerup', end); r.addEventListener('pointercancel', end);
  say('think', '같은 친구끼리 손가락으로 이어 줘요!'); draw();
}
function cell(e) { const b = $('#road').getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / b.width * m.size), r = Math.floor((e.clientY - b.top) / b.height * m.size); return c < 0 || r < 0 || c >= m.size || r >= m.size ? -1 : r * m.size + c; }
function draw(fresh = []) {
  const own = {}; g.paths.forEach((p, k) => p.forEach((i, x) => { own[i] = [k, x]; }));
  const z = m.size, line = g.paths.map((p, k) => p.length > 1 ? `<polyline points="${p.map(i => `${i % z + .5},${Math.floor(i / z) + .5}`).join(' ')}" stroke="${INK[m.kinds[k]]}"/>` : '').join('');
  $('#road').innerHTML = `<svg viewBox="0 0 ${z} ${z}" aria-hidden="true">${line}</svg>` + Array.from({ length: z * z }, (_, i) => { const k = m.ends.findIndex(e => e.includes(i)), o = own[i], ok = o && joined(g.paths[o[0]], m.ends[o[0]]);
    return `<span class="${ok ? 'ok' : ''} ${fresh.includes(i) ? 'smash' : ''}" ${ok ? `style="background:linear-gradient(${INK[m.kinds[o[0]]]}55 0 0),#fff"` : ''}>${k >= 0 ? friend(m.kinds[k]) : ''}</span>`; }).join('');
  if (fresh.length) burst(fresh.map(i => $('#road').children[i + 1]), 't-ice', { step: .07 });
  $('[data-act=hint]').textContent = `힌트 ${3 - g.hints}`;
}
function grab(i) {
  const e = m.ends.findIndex(x => x.includes(i));
  if (e >= 0) { now = e; g.paths[e] = [i]; play('tap'); return draw(); }
  now = g.paths.findIndex(p => p.includes(i));
  if (now >= 0) { const p = g.paths[now]; g.paths[now] = p.slice(0, p.indexOf(i) + 1); draw(); } else say('think', '친구 얼굴부터 시작해 주세요');
}
function toward(i) { // 빨리 그어 칸을 건너뛰어도 한 칸씩 이어 간다
  for (let t = 0; t < 16 && now >= 0 && g.paths[now].at(-1) !== i; t++) {
    const a = g.paths[now].at(-1), z = m.size, dc = i % z - a % z, dr = Math.floor(i / z) - Math.floor(a / z);
    const tries = Math.abs(dc) >= Math.abs(dr) ? [dc && a + Math.sign(dc), dr && a + Math.sign(dr) * z] : [dr && a + Math.sign(dr) * z, dc && a + Math.sign(dc)];
    if (!tries.some(x => x !== 0 && x !== a && grow(x))) if (!(tries.includes(0) && (dc || dr) && grow(0))) break;
  }
}
function grow(i) {
  const p = g.paths[now], a = p.at(-1); if (!beside(a, i, m.size)) return false;
  if (p.at(-2) === i) { p.pop(); draw(); return true; }
  const at = p.indexOf(i); if (at >= 0) { g.paths[now] = p.slice(0, at + 1); draw(); return true; }
  if (joined(p, m.ends[now])) return false;
  const e = m.ends.findIndex(x => x.includes(i)); if (e >= 0 && e !== now) return false;
  g.paths.forEach((q, k) => { const x = q.indexOf(i); if (k !== now && x >= 0) g.paths[k] = q.slice(0, x); });
  p.push(i);
  if (joined(p, m.ends[now])) { play('smash'); navigator.vibrate?.(30); say('cheer', '만났다! 얼음이 깨졌어요!'); draw(p); } else draw();
  return true;
}
function check() {
  if (finished(g.paths, m)) { const w = g; g = null; return finish('road', w.n, starsFor(0, w.hints), roadSpec(w.n), '모두 만났어요!'); }
  if (g.paths.every((p, i) => joined(p, m.ends[i]))) say('think', '거의 다 왔어요! 남은 빈칸도 길로 채워 주세요');
}
export default {
  show: () => g.n > 2 ? null : m.ends[0].map(i => `#road>span:nth-child(${i + 2})`),
  id: 'road', name: '이리와! 친구 길', desc: '같은 친구끼리 길을 이어요', total: ROAD_STAGES,
  label: n => `${roadSpec(n).size}×${roadSpec(n).size}`, gold: n => roadSpec(n).gold, thumb: n => gather(n, 2),
  icon: () => '<svg viewBox="0 0 64 64"><path d="M14 46V20h36" fill="none" stroke="#8ed682" stroke-width="14" stroke-linejoin="round"/><image href="art/f3.webp" x="0" y="32" width="28" height="28"/><image href="art/f3.webp" x="36" y="6" width="28" height="28"/></svg>',
  create: n => ({ n, paths: makeRoad(n).paths.map(() => []), hints: 0 }), open, leave() { g = null; now = -1; },
  click(d) {
    if (!g) return;
    if (d.act === 'again') { g.paths = m.paths.map(() => []); say('think', '다시 이어 봐요!'); persist(); draw(); }
    else if (d.act === 'help') say('happy', '길끼리 겹치지 않게, 빈칸 없이 모두 채우면 돼요');
    else if (d.act === 'hint') {
      if (g.hints >= 3) return say('think', '힌트를 다 썼어요. 할 수 있어요!');
      const k = m.paths.findIndex((p, i) => p.join() !== g.paths[i].join() && p.slice().reverse().join() !== g.paths[i].join()); if (k < 0) return;
      g.paths.forEach((q, i) => { const x = q.findIndex(c => m.paths[k].includes(c)); if (i !== k && x >= 0) g.paths[i] = q.slice(0, x); });
      g.paths[k] = m.paths[k].slice(); g.hints++; play('smash'); say('happy', '길 하나를 이어 줬어요!'); persist(); draw(g.paths[k]); check();
    }
  },
};
