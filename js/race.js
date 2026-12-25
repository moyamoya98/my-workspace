// 여럿이 달리는 경주: 상대 운전, 부딪힘, 아이템
import { SEG, MAX, STEP, newKart, stepKart, autopilot, tuned } from './kart.js';
export const ITEMS = { rocket: '로켓', jelly: '젤리', bubble: '방울', shield: '보호막' };
const RIVALS = [3, 5, 1, 4, 9]; // 개구리, 고양이, 딸기, 고래, 당근
export function newRace(track, level = track.n, rnd = Math.random, { up = null, solo = false } = {}) {
  const { base, power, turn } = tuned(up), karts = [{ ...newKart(0), who: 0, top: base, power, turn }];
  if (!solo) RIVALS.forEach((who, i) => karts.push({ ...newKart([-.55, .55][i % 2]), who, z: 260 * (i + 1), pace: (track.n === 1 ? .838 : .85) + Math.min(12, level) * .0135 + i * .02, skill: .3 + i * .16, lane: (i - 2) * .22, think: 0, goal: null, look: i * .06 }));
  return { track, karts, traps: [], shots: [], news: [], bag: { now: 0, until: {} }, rnd };
}
export const ranking = race => race.karts.slice().sort((a, b) => (a.done && b.done ? a.time - b.time : b.done - a.done) || b.z - a.z);
export const placeOf = (race, k) => ranking(race).indexOf(k) + 1;
function draw(race, k) { // 뒤처질수록 따라잡기 좋은 것이 나온다
  if (race.track.n === 1 && k !== race.karts[0]) return ['rocket', 'shield', 'jelly'][Math.floor(race.rnd() * 3)]; // 첫 트랙의 상대는 방울을 쏘지 않는다
  const back = (placeOf(race, k) - 1) / 5, x = race.rnd();
  return x < .15 + back * .4 ? 'rocket' : x < .4 + back * .4 ? 'bubble' : x < .7 + back * .2 ? 'jelly' : 'shield';
}
// 상대가 앞에 있는 쿠키나 선물을 고른다. 가까운 줄에 있는 것부터
function seek(race, k) {
  const { track, bag } = race, at = k.z % track.length; let best = null, cost = 9;
  track.items.forEach((it, i) => { const d = (it.seg * SEG - at + track.length) % track.length; if (d < 500 || d > 3600 || bag.until[i] > bag.now || (it.type === 'gift' && k.item)) return; const c = Math.abs(it.x - k.x) * 1.4 + d / 3600 - (it.type === 'gift' ? .35 : 0) + (k.skill < .5 ? .25 : 0); if (c < cost && c < 1.25) { cost = c; best = it.x; } });
  return best;
}
function hurt(k) {
  if (k.dash > 0) return false; if (k.shield > 0) { k.shield = 0; return false; } if (k.spin > 0) return false; k.spin = 1; k.boost = 0; k.fuel = Math.max(0, k.fuel - 3); return true; }
export function useItem(race, k) {
  const it = k.item; if (!it || k.spin > 0) return ''; k.item = '';
  if (it === 'rocket') k.boost = Math.max(k.boost, 2);
  else if (it === 'shield') k.shield = 7;
  else if (it === 'jelly') race.traps.push({ z: k.z - 500, x: k.x, by: k });
  else { const r = ranking(race), to = r[r.indexOf(k) - 1]; race.shots.push({ z: k.z + 300, x: k.x, by: k, to: to && !to.done ? to : null, t: 5 }); }
  return it;
}
// 한 걸음. 플레이어(0번)에게 일어난 일을 돌려준다
export function stepRace(race, input, dt = STEP) {
  const { track, karts, bag } = race, me = karts[0], out = []; bag.now += dt;
  for (const k of karts) {
    let drive = input;
    if (k !== me) {
      const gap = (k.z - me.z) / track.length;
      k.top = k.pace * (1 - Math.max(-.07, Math.min(.07, gap * .5))); // 너무 벌어지지 않게
      if ((k.look -= dt) <= 0) { k.look = .25; k.goal = seek(race, k); }
      drive = autopilot(k, track, k.skill, k.lane, k.goal);
      if (k.item && (k.think -= dt) <= 0 && !k.done) { const it = useItem(race, k); if (it) race.news.push([k.who, it]); }
    } else if (k.done) drive = autopilot(k, track, 0);
    for (const e of stepKart(k, drive, track, dt, bag)) {
      if (e === 'gift') { if (!k.item) { k.item = draw(race, k); k.think = 1.5 + race.rnd() * 5; if (k === me) out.push('gift'); } }
      else if (e === 'finish') { k.place = placeOf(race, k); if (k === me) out.push(e); }
      else if (k === me) out.push(e);
      else if (e === 'dash') race.news.push([k.who, 'dash']);
    }
  }
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j], dx = a.x - b.x; if (Math.abs(a.z - b.z) > 260 || Math.abs(dx) > .36) continue;
    const push = (.36 - Math.abs(dx)) * .12 * (dx < 0 ? -1 : 1); a.x += push; b.x -= push;
    for (const [p, q] of [[a, b], [b, a]]) if (p.dash > 0 && !q.dash && hurt(q)) out.push(p === me ? 'got' : q === me ? 'hit' : 'tap');
    if ((a === me || b === me) && !me.bump) { me.bump = .5; out.push('bump'); }
  }
  me.bump = Math.max(0, (me.bump ?? 0) - dt);
  race.traps = race.traps.filter(t => { for (const k of karts) { if (k.z < t.z - 100) continue; const d = (k.z - t.z) % track.length; if (d < Math.max(120, k.v * dt * 2) && Math.abs(k.x - t.x) < .25 && !(k === t.by && k.z - t.z < track.length * .5)) { if (hurt(k) && k === me) out.push('hit'); else if (k === me) out.push('block'); return false; } } return true; }).slice(-12);
  race.shots = race.shots.filter(b => {
    b.t -= dt; b.z += MAX * 1.75 * dt; if (b.to) b.x += (b.to.x - b.x) * Math.min(1, dt * 6);
    const k = karts.find(q => q !== b.by && Math.abs(q.z - b.z) < 260 && Math.abs(q.x - b.x) < .32);
    if (k) { const h = hurt(k); if (k === me) out.push(h ? 'hit' : 'block'); else if (b.by === me && h) out.push('got'); return false; }
    return b.t > 0;
  });
  return out;
}
export const placeStars = p => p === 1 ? 3 : p <= 3 ? 2 : 1;
