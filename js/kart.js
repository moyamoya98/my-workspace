// 카트 주행 계산 (화면과 무관). 길은 짧은 조각을 이어 만들고, x는 -1~1이 길 안쪽이다.
import { rng } from './puzzle.js';
export const SEG = 200, MAX = 10000, PULL = .36, STEP = 1 / 60;
// speed: 최고 속도 비율. 첫 트랙은 느리고 뒤로 갈수록 빨라진다
// road: [조각 수, 굽이(왼쪽 -, 오른쪽 +), 높이 변화]
export const TRACKS = [
  { name: '과자 나라', theme: 'candy', speed: 0.56, laps: 2, xp: 90, coins: 40,
    road: [[70, 0, 0], [90, 2.4, 20], [50, 0, -20], [80, -3, 0], [40, 0, 30], [70, 4, 0], [50, -1.6, -30], [90, 0, 15], [80, -4.2, 0], [60, 2.4, -15], [80, 0, 25], [100, 3.6, -25], [60, -2, 0], [50, 0, 18], [70, -3.8, -18], [40, 3.2, 0], [40, -3.2, 0], [90, 0, 0]] },
  { name: '반짝 바닷가', theme: 'sea', speed: 0.66, laps: 2, xp: 100, coins: 44,
    road: [[80, 0, 0], [130, 2.6, 8], [60, 0, 0], [120, -3.2, -8], [60, 1.8, 12], [90, 3.9, 0], [60, 0, -12], [110, -2.4, 6], [70, -4.1, 0], [50, 0, 14], [120, 3.2, -20], [60, -2, 0], [70, 3.6, 0], [80, 0, 0]] },
  { name: '단풍 언덕', theme: 'forest', speed: 0.76, laps: 3, xp: 110, coins: 48,
    road: [[60, 0, 0], [70, 0, 45], [60, -3, -30], [80, 3.4, 25], [50, 0, -40], [70, -4.2, 20], [60, 0, 40], [90, 2.8, -45], [60, -2, 25], [80, 4, -20], [50, 0, 35], [80, -3.6, -30], [60, 0, -25], [70, 3, 20], [80, -3.8, -20], [90, 0, 0]] },
  { name: '미끌 눈마을', theme: 'snow', speed: 0.84, laps: 3, grip: 5, xp: 120, coins: 52,
    road: [[80, 0, 0], [90, 2.6, 25], [50, -2.2, 0], [80, -3.6, -25], [70, 0, 15], [100, 3.4, 0], [40, 0, -15], [90, -3.8, 20], [60, 2.6, 0], [70, 3.9, -20], [60, 0, 28], [90, -3, -28], [50, 2.8, 0], [50, -2.8, 0], [70, 3.7, 0], [80, 0, 0]] },
  { name: '별빛 밤하늘', theme: 'night', speed: 0.94, laps: 3, xp: 140, coins: 60,
    road: [[70, 0, 0], [70, 4.1, 20], [60, -4.1, 0], [60, 3.4, -20], [50, 0, 35], [90, -4.3, 0], [50, 2.6, -35], [60, -2.6, 20], [80, 4.2, 0], [40, 0, -20], [60, -3.8, 0], [60, 3.8, 30], [60, -3.8, -30], [70, 0, 15], [100, 4.3, -15], [60, -3, 0], [60, 4, 0], [90, 0, 0]] },
];
const ease = (a, b, t) => a + (b - a) * (.5 - Math.cos(t * Math.PI) / 2);
const built = {};
export function buildTrack(n) {
  if (built[n]) return built[n];
  const def = TRACKS[n - 1], segs = [], rnd = rng(n * 4049); let y = 0;
  for (const [len, curve, hill] of def.road) for (let i = 0; i < len; i++) {
    const t = i / len, k = Math.min(1, t * 4, (1 - t) * 4);
    segs.push({ curve: ease(0, curve, k), y: ease(y, y + hill * SEG * .5, t), side: [] });
    if (i === len - 1) y += hill * SEG * .5;
  }
  const items = []; let lastGift = -200;
  for (let i = 60; i < segs.length - 20; i += 34 + Math.floor(rnd() * 26)) {
    if (i > 120 && i - lastGift > 260) { lastGift = i; for (const x of [-.6, 0, .6]) items.push({ seg: i, x, type: 'gift' }); }
    else if (rnd() < .22) items.push({ seg: i, x: (rnd() - .5) * 1.2, type: 'pad' });
    else { const x = (rnd() - .5) * 1.1; for (let k = 0; k < 3; k++) items.push({ seg: i + k * 5, x: x + k * .12 * (rnd() < .5 ? -1 : 1), type: 'cookie' }); }
  }
  for (let i = 4; i < segs.length; i += 5 + Math.floor(rnd() * 6)) segs[i].side.push({ x: (rnd() < .5 ? -1 : 1) * (1.7 + rnd() * 1.8), art: Math.floor(rnd() * 4) });
  return built[n] = { ...def, n, segs, items, length: segs.length * SEG };
}
export const newKart = (x = 0) => ({ z: 0, x, v: 0, lap: 1, steer: 0, drift: 0, charge: 0, boost: 0, cookies: 0, top: 1, spin: 0, shield: 0, item: '', time: 0, done: false, gone: {} });
export const segAt = (track, z) => track.segs[Math.floor(((z % track.length) + track.length) % track.length / SEG)];
// 한 걸음(1/60초) 진행. 돌려주는 값은 그 사이 일어난 일
export function stepKart(k, want, track, dt = STEP) {
  const input = k.spin > 0 ? { steer: 0, drift: false } : want;
  const ev = [], ratio = k.v / MAX, curve = segAt(track, k.z).curve;
  k.steer += (input.steer - k.steer) * Math.min(1, dt * (track.grip ?? 9));
  const easy = input.easy ? 1 : 0; // 쉬운 조작: 굽이를 알아서 따라가고, 길 밖으로 나가지 않고, 드리프트도 저절로
  const sliding = (input.drift || (easy && Math.abs(curve) > 1.8 && k.steer * curve > 0)) && ratio > .4 && Math.abs(k.steer) > .2;
  if (sliding) { if (!k.drift) { k.drift = Math.sign(k.steer); k.charge = 0; } k.charge = Math.min(1.6, k.charge + dt); }
  else if (k.drift) { if (k.charge > .55) { k.boost = Math.max(k.boost, k.charge > 1.2 ? 1.5 : .8); ev.push('boost'); } k.drift = 0; k.charge = 0; }
  k.x += dt * 2 * ratio * (k.steer * (k.drift ? 1.5 : 1.05) - curve * PULL * ratio * (1 - easy * .88));
  const wall = easy ? .98 : 2.2; k.x = Math.max(-wall, Math.min(wall, k.x));
  const off = Math.abs(k.x) > 1.08, top = (off ? .42 : 1) * MAX * (k.boost > 0 ? off ? 1.6 : 1.28 : 1) * k.top * track.speed * (k.spin > 0 ? .3 : 1);
  k.boost = Math.max(0, k.boost - dt); k.spin = Math.max(0, k.spin - dt); k.shield = Math.max(0, k.shield - dt);
  k.v += k.v < top ? Math.min(top - k.v, MAX * dt * (k.boost > 0 ? .9 : .36)) : Math.max(top - k.v, -MAX * dt * (k.spin > 0 ? 1.6 : .75));
  const a = k.z; k.z += k.v * dt; k.time += dt;
  const la = Math.floor(a / track.length), base = la * track.length;
  for (const [i, it] of track.items.entries()) for (const z of [base + it.seg * SEG, base + track.length + it.seg * SEG]) {
    if (z <= a || z > k.z || Math.abs(k.x - it.x) > .27) continue;
    if (it.type === 'pad') { k.boost = Math.max(k.boost, 1.1); ev.push('pad'); }
    else if (it.type === 'gift') { k.gone[i] = Math.floor(z / track.length) + 1; ev.push('gift'); }
    else { k.gone[i] = Math.floor(z / track.length) + 1; k.cookies++; k.boost = Math.max(k.boost, .16); ev.push('cookie'); }
  }
  const lap = Math.floor(k.z / track.length) + 1;
  if (lap > k.lap) { k.lap = lap; if (lap > track.laps && !k.done) { k.done = true; ev.push('finish'); } else ev.push('lap'); }
  return ev;
}
// 자동 운전: 앞 굽이를 보고 안쪽으로 돈다. skill 0~1
export function autopilot(k, track, skill = 1, lane = 0) {
  const now = segAt(track, k.z).curve, ahead = segAt(track, k.z + 2600).curve, want = lane + Math.sign(ahead) * Math.min(.5, Math.abs(ahead) * .16) * skill;
  const hold = now * PULL * (k.v / MAX) / (k.drift ? 1.5 : 1.05), steer = Math.max(-1, Math.min(1, hold + (want - k.x) * 2.2));
  return { steer, drift: skill > .5 && Math.abs(now) > 1.9 && k.charge < 1.4 && Math.abs(steer) > .25 };
}
export const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
