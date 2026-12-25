// 여럿이 달리는 경주: 상대 운전, 부딪힘, 아이템
import { SEG, MAX, STEP, newKart, stepKart, autopilot, tuned } from './kart.js';
export const ITEMS = { rocket: '로켓', jelly: '젤리', bubble: '방울', shield: '보호막' };
const RIVALS = [3, 5, 1, 4, 9]; // 개구리, 고양이, 딸기, 고래, 당근
export function newRace(track, level = track.n, rnd = Math.random, { up = null, solo = false } = {}) {
  const { base, power, turn } = tuned(up), karts = [{ ...newKart(0), who: 0, top: base, power, turn }];
  if (!solo) RIVALS.forEach((who, i) => karts.push({ ...newKart([-.55, .55][i % 2]), who, z: 260 * (i + 1), pace: .85 + Math.min(12, level) * .015 + i * .02, skill: .3 + i * .16, lane: (i - 2) * .22, think: 0 }));
  return { track, karts, traps: [], shots: [], rnd };
}
export const ranking = race => race.karts.slice().sort((a, b) => (a.done && b.done ? a.time - b.time : b.done - a.done) || b.z - a.z);
export const placeOf = (race, k) => ranking(race).indexOf(k) + 1;
function draw(race, k) { // 뒤처질수록 따라잡기 좋은 것이 나온다
  if (race.track.n === 1 && k !== race.karts[0]) return 'rocket'; // 첫 트랙의 상대는 공격하지 않는다
  const back = (placeOf(race, k) - 1) / 5, x = race.rnd();
  return x < .15 + back * .4 ? 'rocket' : x < .4 + back * .4 ? 'bubble' : x < .7 + back * .2 ? 'jelly' : 'shield';
}
function hurt(k) { if (k.shield > 0) { k.shield = 0; return false; } if (k.spin > 0) return false; k.spin = 1; k.boost = 0; return true; }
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
  const { track, karts } = race, me = karts[0], out = [];
  for (const k of karts) {
    let drive = input;
    if (k !== me) {
      const gap = (k.z - me.z) / track.length;
      k.top = k.pace * (1 - Math.max(-.07, Math.min(.07, gap * .5))); // 너무 벌어지지 않게
      drive = autopilot(k, track, k.skill, k.lane);
      if (k.item && (k.think -= dt) <= 0 && !k.done) useItem(race, k);
    } else if (k.done) drive = autopilot(k, track, 0);
    for (const e of stepKart(k, drive, track, dt)) {
      if (e === 'gift') { if (!k.item) { k.item = draw(race, k); k.think = 1.5 + race.rnd() * 5; if (k === me) out.push('gift'); } }
      else if (e === 'finish') { k.place = placeOf(race, k); if (k === me) out.push(e); }
      else if (k === me) out.push(e);
    }
  }
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j], dx = a.x - b.x; if (Math.abs(a.z - b.z) > 260 || Math.abs(dx) > .36) continue;
    const push = (.36 - Math.abs(dx)) * .12 * (dx < 0 ? -1 : 1); a.x += push; b.x -= push;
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
