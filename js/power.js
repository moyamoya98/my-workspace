// 어드벤처 2편의 힘: 맛 변신 다섯 가지, 갈래, 힘 섞기, 싸움 물건. 그리기와 나뉘어 있어 자동으로 시험할 수 있다
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), P2 = Math.PI * 2;
// 힘: 이름, 맛, 색, 기다리는 시간, 설명, 두 갈래(3단계에서 고른다)
export const POWERS = {
  fire: { name: '불꽃 구르기', form: '딸기떡', color: '#ff5a4a', cd: 6, text: '불덩이가 되어 데굴! 구르는 동안은 다치지 않아요', a: ['불꽃 길', '지나간 자리에 불길이 남아요'], b: ['한 번 더 데굴', '바로 한 번 더 구를 수 있어요'] },
  bolt: { name: '찌릿 번개', form: '콩떡', color: '#ffc928', cd: 7, text: '번개가 적 사이를 옮겨 다니며 찌릿찌릿 멈추게 해요', a: ['번개 사슬', '번개가 여섯까지 옮겨 다녀요'], b: ['꼬마 번개구름', '구름이 따라다니며 번개를 쳐요'] },
  frost: { name: '꽁꽁 숨결', form: '박하떡', color: '#5fcff5', cd: 9, text: '앞에 있는 적을 꽁꽁 얼려요. 얼음은 깨면 더 아파요', a: ['얼음 갑옷', '얼음이 공격을 한 번 막아 줘요'], b: ['눈보라', '둘레의 적을 모두 얼려요'] },
  wind: { name: '산들 회오리', form: '쑥떡', color: '#62c46a', cd: 10, text: '회오리가 적을 한곳으로 모아요', a: ['쑥 향기 바람', '회오리가 부는 동안 체력이 차요'], b: ['왕회오리', '더 크고 오래 불어요'] },
  moon: { name: '달빛 쾅', form: '달떡', color: '#b18cff', cd: 14, text: '하늘에서 달이 쿵! 가장 센 힘이에요', a: ['보름달 셋', '작은 달이 둘 더 떨어져요'], b: ['달그림자', '또 하나의 모찌가 함께 싸워요'] },
};
export const POWER_MAX = 5, SLOT_MAX = 3;
// 싸움 물건: [이름, 값, 설명]
export const TOOLS = { bomb: ['떡폭탄', 18, '펑! 둘레의 적을 크게 날려요'], nectar: ['꿀물', 15, '체력을 절반 채워요'], guard: ['방패 사탕', 20, '세 번까지 막아 줘요'], doze: ['졸음 가루', 16, '둘레의 적이 쿨쿨. 자는 적은 두 배로 아파요'] };
export const TOOL_MAX = 5;
export const freshPower = () => ({ orbs: 0, pow: {}, way: {}, slots: [], pack: { nectar: 2 }, tool: 'nectar' });
export function awaken(p, id) { if (p.pow[id]) return false; p.pow[id] = 1; if (p.slots.length < SLOT_MAX) p.slots.push(id); return true; }
export function grow(p, id) { if (!p.pow[id] || p.pow[id] >= POWER_MAX || p.orbs < 1) return false; p.orbs--; p.pow[id]++; return true; }
export function choose(p, id, way) { if (!(p.pow[id] >= 3) || !'ab'.includes(way)) return false; p.way[id] = way; return true; }
export function regrow(p) { for (const k in p.pow) { p.orbs += p.pow[k] - 1; p.pow[k] = 1; } p.way = {}; } // 힘구슬을 모두 돌려받는다
export function equip(p, i, id) { if (!p.pow[id] || i < 0 || i >= SLOT_MAX) return false; const was = p.slots.indexOf(id), old = p.slots[i]; if (was >= 0) { if (old) p.slots[was] = old; else return false; p.slots[i] = id; } else p.slots[Math.min(i, p.slots.length)] = id; return true; }
export function stock(p, id, n = 1) { const was = p.pack[id] || 0; p.pack[id] = Math.min(TOOL_MAX, was + n); return p.pack[id] - was; }
export const waitOf = (g, id) => POWERS[id].cd * .95 ** (g.p.pow[id] - 1) * (g.hero.form ? .6 : 1);
const might = (p, id) => 1 + (p.pow[id] - 1) * .16, way = (g, id) => g.p.pow[id] >= 3 ? g.p.way[id] : '';
export const asleep = f => f.stun > 0 || f.ice > 0 || f.doze > 0;
const alive = g => g.foes.filter(f => f.hp > 0), nearest = (g, p, r) => alive(g).filter(f => dist(f, p) < r + f.r).sort((a, b) => dist(a, p) - dist(b, p));
export function still(f, k, t) { f[k] = Math.max(f[k] || 0, f.boss ? (k === 'ice' ? .9 : .5) * Math.min(1, t) : t); if (f.st === 'aim' || f.st === 'leap') { if (f.boss) return; f.st = 'chase'; f.t = .5; } }
// 때린 뒤의 힘 섞기와 약점. 피해 배수를 돌려준다
export function react(g, f, el, heavy) {
  let k = 1; if (el && f.weak === el) { k *= 1.5; g.out.push({ e: 'weak', id: f.id, x: f.x, z: f.z }); }
  if (f.doze > 0) { k *= 2; f.doze = 0; }
  if (f.ice > 0 && (el === 'fire' || el === 'bolt' || el === 'moon' || heavy)) { k *= 1.8; f.ice = 0; g.out.push({ e: 'mix', k: 'shatter', id: f.id, x: f.x, z: f.z }); g.splash = { x: f.x, z: f.z, from: f.id }; }
  if (el === 'moon' && f.stun > 0) k *= 1.4;
  if (el === 'fire' && !(f.burn > 0)) { f.burn = 3; f.burnT = .5; } else if (el === 'fire') f.burn = 3;
  return k;
}
const zone = (g, z) => { const o = { max: z.t, tick: 0, id: `z${g.zid = (g.zid || 0) + 1}`, ...z }; g.zones.push(o); return o; };
function roll(g) { const h = g.hero, t = nearest(g, h, 9)[0], d = t ? Math.atan2(t.x - h.x, t.z - h.z) : h.dir; h.dir = d; h.roll = { t: .44, x: Math.sin(d), z: Math.cos(d), hit: new Set(), drop: 0 }; h.inv = Math.max(h.inv, .6); }
// 기술 쓰기. 쓸 수 없으면 false
export function cast(g, id, hit) {
  const h = g.hero, p = g.p; if (!p.pow[id] || h.cd[id] > 0 || h.roll) return false; const m = might(p, id), w = way(g, id);
  if (id === 'fire') { roll(g); if (w === 'b' && !h.again) { h.again = 2.5; h.cd.fire = .5; h.taste = id; g.out.push({ e: 'cast', k: id, x: h.x, z: h.z }); return true; } h.again = 0; }
  if (id === 'bolt') { let at = h; const n = (w === 'a' ? 6 : 3), seen = [], path = [[h.x, h.z]]; for (let i = 0; i < n; i++) { const f = alive(g).filter(f => !seen.includes(f) && dist(f, at) < (i ? 5.5 : 8) + f.r).sort((a, b) => dist(a, at) - dist(b, at))[0]; if (!f) break; seen.push(f); path.push([f.x, f.z]); at = { x: f.x, z: f.z }; } if (!seen.length) return false; seen.forEach((f, i) => { hit(f, 1.7 * m * .9 ** i, false, 'bolt'); still(f, 'stun', 1.3); }); g.out.push({ e: 'zap', path }); if (w === 'b') h.cloud = { t: 6, tick: .8 }; }
  if (id === 'frost') { const t = nearest(g, h, 6)[0]; if (t) h.dir = Math.atan2(t.x - h.x, t.z - h.z); for (const f of nearest(g, h, w === 'b' ? 6 : 5.4)) { let a = Math.atan2(f.x - h.x, f.z - h.z) - h.dir; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (w !== 'b' && a > .95 && dist(f, h) > f.r + 1) continue; hit(f, 1.1 * m, false, 'frost'); if (f.hp > 0) still(f, 'ice', 2.4 + p.pow[id] * .15); } if (w === 'a') h.guard = Math.max(h.guard || 0, 1); }
  if (id === 'wind') { const t = nearest(g, h, 9)[0], d = t ? Math.atan2(t.x - h.x, t.z - h.z) : h.dir, big = w === 'b'; zone(g, { kind: 'wind', x: h.x + Math.sin(d) * 1.6, z: h.z + Math.cos(d) * 1.6, vx: Math.sin(d) * 2.4, vz: Math.cos(d) * 2.4, r: big ? 4.4 : 3.2, t: big ? 4.4 : 3.2, m, heal: w === 'a' }); }
  if (id === 'moon') { const t = nearest(g, h, 10)[0] ?? { x: h.x + Math.sin(h.dir) * 3, z: h.z + Math.cos(h.dir) * 3 }; zone(g, { kind: 'moon', x: t.x, z: t.z, r: 3.8, t: .75, m }); if (w === 'a') for (let i = 0; i < 2; i++) { const o = nearest(g, h, 11)[i + 1] ?? { x: t.x + (i ? 2.5 : -2.5), z: t.z + 1 }; zone(g, { kind: 'moon', x: o.x, z: o.z, r: 2.6, t: 1.05 + i * .25, m: m * .55 }); } if (w === 'b') h.twin = { t: 7, tick: .5, a: 0 }; }
  h.cd[id] = waitOf(g, id); h.taste = id; g.out.push({ e: 'cast', k: id, x: h.x, z: h.z }); return true;
}
// 맛 변신: 별 기운이 가득 차면 마지막에 쓴 맛으로 8초 동안 변신한다. 때릴 때마다 그 맛의 힘이 실린다
export function morph(g) { const h = g.hero, id = h.taste ?? g.p.slots[0]; if (!id || h.star < 1 || h.form) return false; h.star = 0; h.form = id; h.formT = 8; h.inv = Math.max(h.inv, 1); for (const k in h.cd) h.cd[k] *= .3; g.out.push({ e: 'morph', k: id, x: h.x, z: h.z }); return true; }
// 싸움 물건 쓰기
export function useTool(g, hit, id = g.p.tool) {
  const h = g.hero, p = g.p; if (!(p.pack[id] > 0) || h.toolT > 0) return false; if (id === 'nectar' && h.hp >= h.max) return false;
  p.pack[id]--; h.toolT = 1;
  if (id === 'bomb') { const t = nearest(g, h, 7)[0]; zone(g, { kind: 'bomb', x: t ? t.x : h.x + Math.sin(h.dir) * 3, z: t ? t.z : h.z + Math.cos(h.dir) * 3, sx: h.x, sz: h.z, r: 3.6, t: .5 }); } else if (id === 'nectar') h.hp = Math.min(h.max, h.hp + h.max * .5); else if (id === 'guard') h.guard = 3; else for (const f of nearest(g, h, 7)) still(f, 'doze', 5);
  g.out.push({ e: 'tool', k: id, x: h.x, z: h.z }); return true;
}
// 한 걸음마다: 구르기, 회오리, 불길, 떨어지는 달, 따라다니는 구름과 달그림자
export function tick(g, dt, hit) {
  const h = g.hero, p = g.p, foes = alive(g); for (const k in h.cd) h.cd[k] = Math.max(0, h.cd[k] - dt); h.toolT = Math.max(0, h.toolT - dt);
  if (h.again > 0 && (h.again -= dt) <= 0) { h.again = 0; h.cd.fire = Math.max(h.cd.fire, waitOf(g, 'fire') * .7); }
  if (h.form && (h.formT -= dt) <= 0) { h.form = ''; g.out.push({ e: 'unmorph' }); }
  if (h.roll) { const r = h.roll, m = might(p, 'fire'); r.t -= dt; h.x += r.x * 12.5 * dt; h.z += r.z * 12.5 * dt; for (const f of foes) if (!r.hit.has(f) && dist(f, h) < f.r + 1.1) { r.hit.add(f); hit(f, 1.9 * m, true, 'fire'); } for (const q of g.zones) if (q.kind === 'wind' && !q.hot && dist(q, h) < q.r) heat(g, q, 'hot'); if (way(g, 'fire') === 'a' && (r.drop -= dt) <= 0) { r.drop = .09; zone(g, { kind: 'fire', x: h.x, z: h.z, r: 1.3, t: 3, m }); } if (r.t <= 0) h.roll = null; }
  for (const f of g.foes) { for (const k of ['stun', 'ice', 'doze']) if (f[k] > 0) f[k] = Math.max(0, f[k] - dt); if (f.hp > 0 && f.burn > 0) { f.burn -= dt; if ((f.burnT -= dt) <= 0) { f.burnT = .6; hit(f, .22 * might(p, 'fire'), false, 'ember'); } } }
  for (const q of g.zones) {
    q.t -= dt; q.tick -= dt;
    if (q.kind === 'wind') { q.x += q.vx * dt; q.z += q.vz * dt; const e = Math.exp(-dt * .8); q.vx *= e; q.vz *= e; for (const f of foes) { const d = dist(f, q); if (d > q.r + f.r || f.boss) continue; const v = Math.min(d, 5.5 * dt); f.x += (q.x - f.x) / (d || 1) * v; f.z += (q.z - f.z) / (d || 1) * v; if (f.st === 'aim') { f.st = 'chase'; f.t = .5; } } if (q.heal && dist(q, h) < q.r + 3) h.hp = Math.min(h.max, h.hp + h.max * .045 * dt); if (q.tick <= 0) { q.tick = .4; if (!q.hot && foes.some(f => f.burn > 0 && dist(f, q) < q.r)) heat(g, q, 'hot'); if (!q.zap && foes.some(f => f.stun > 0 && dist(f, q) < q.r)) heat(g, q, 'zap'); for (const f of foes) if (f.hp > 0 && dist(f, q) < q.r + f.r) { hit(f, .34 * q.m * (q.hot ? 1.7 : 1), false, q.hot ? 'fire' : 'wind'); if (q.zap && g.rnd() < .35) still(f, 'stun', .5); } } }
    else if (q.kind === 'fire' && q.tick <= 0) { q.tick = .5; for (const f of foes) if (f.hp > 0 && dist(f, q) < q.r + f.r) hit(f, .3 * q.m, false, 'fire'); }
    else if ((q.kind === 'moon' || q.kind === 'bomb') && q.t <= 0) { g.out.push({ e: 'boom', k: q.kind, x: q.x, z: q.z, r: q.r }); for (const f of foes) if (f.hp > 0 && dist(f, q) < q.r + f.r) hit(f, q.kind === 'moon' ? 4 * q.m : 3.4, true, q.kind === 'moon' ? 'moon' : 'bomb'); }
  }
  g.zones = g.zones.filter(q => q.t > 0);
  if (h.cloud) { h.cloud.t -= dt; if ((h.cloud.tick -= dt) <= 0) { h.cloud.tick = .9; const f = nearest(g, h, 7)[0]; if (f) { hit(f, .8 * might(p, 'bolt'), false, 'bolt'); still(f, 'stun', .35); g.out.push({ e: 'zap', path: [[f.x, f.z, 6], [f.x, f.z]] }); } } if (h.cloud.t <= 0) h.cloud = null; }
  if (h.twin) { const t = h.twin; t.t -= dt; t.a = (t.a + dt * 1.5) % P2; const f = nearest(g, h, 8)[0], x = f ? f.x + Math.sin(t.a) * (f.r + 1.2) : h.x + 1.6, z = f ? f.z + Math.cos(t.a) * (f.r + 1.2) : h.z + .6; t.x = t.x === undefined ? h.x : t.x + (x - t.x) * Math.min(1, dt * 6); t.z = t.z === undefined ? h.z : t.z + (z - t.z) * Math.min(1, dt * 6); if (f && (t.tick -= dt) <= 0) { t.tick = .55; hit(f, .7 * might(p, 'moon'), false, 'moon'); } if (t.t <= 0) h.twin = null; }
}
function heat(g, q, k) { q[k] = true; g.out.push({ e: 'mix', k: k === 'hot' ? 'firestorm' : 'thunder', x: q.x, z: q.z }); }
// 자동 시험용 손님이 고르는 기술과 물건
export function hint(g, io) {
  const h = g.hero, p = g.p, near = nearest(g, h, 6), n = near.length; if (!n) return;
  if (h.hp < h.max * .4 && p.pack.nectar > 0) { p.tool = 'nectar'; io.tool = true; } else if ((n > 2 || near[0].boss) && p.pack.bomb > 0) { p.tool = 'bomb'; io.tool = true; }
  const i = p.slots.findIndex(id => !(h.cd[id] > 0) && dist(near[0], h) < 5 + near[0].r); if (i >= 0) io.skill = i + 1;
}
