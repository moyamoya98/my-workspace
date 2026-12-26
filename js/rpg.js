// 어드벤처 규칙: 능력치, 장비, 이야기, 싸움. 그리기와 완전히 나뉘어 있어 자동으로 시험할 수 있다
import { rng } from './puzzle.js';
import { ITEMS as ITEMS1, NAMES as NAMES1 } from './tale.js';
import { ITEMS2, NAMES2 } from './tale2.js';
import { EPISODES1 } from './saga1.js';
import { EPISODES2 } from './saga2.js';
import { EPISODES3, ITEMS3, NAMES3 } from './saga3.js';
import { EPISODES4, ITEMS4, NAMES4 } from './saga4.js';
import { POWERS, TOOLS, TOOL_MAX, asleep, awaken, cast, freshPower, hint, morph, react, stock, tick, useTool } from './power.js';
// 책마다 몇 화인지. 연재는 한 지역이 세 화씩이다
export const ITEMS = { ...ITEMS1, ...ITEMS2, ...ITEMS3, ...ITEMS4 }, NAMES = { ...NAMES1, ...NAMES2, ...NAMES3, ...NAMES4, n: '' }, BOOKS = [EPISODES1, EPISODES2, EPISODES3, EPISODES4].filter(b => b.length), ALL = BOOKS.flat();
export const first = v => 1 + BOOKS.slice(0, v - 1).reduce((a, b) => a + b.length, 0), last = v => first(v) + (BOOKS[v - 1]?.length ?? 0) - 1, volOf = ch => { let v = 1; while (v < BOOKS.length && ch > last(v)) v++; return v; };
export const part = ch => Math.ceil((ch - first(volOf(ch)) + 1) / 3); // 그 책의 몇 번째 지역인가
export { EPISODES1, EPISODES2 };
export const STEP = 1 / 60;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const expNeed = n => Math.round(60 + (n - 1) * 45 + (n - 1) ** 2 * 5); // 한 장에 두세 레벨씩 오른다
// 장비: 무기는 힘, 모자는 체력, 부적은 방어와 별 기운
export const GEAR = {
  stick: ['weapon', '새싹 막대', 1, 'stick'], candy: ['weapon', '빙글 막대사탕', 2, 'candy'], mush: ['weapon', '반짝 버섯 망치', 3, 'mush'], frost: ['weapon', '고드름 검', 4, 'frost'], star: ['weapon', '별빛 지팡이', 5, 'star'],
  leaf: ['charm', '네잎 부적', 1], shell: ['charm', '조개 부적', 2], moon: ['charm', '달조각 부적', 3], comet: ['charm', '꼬리별 부적', 4],
  knit: ['coat', '포근한 망토', 1], bark: ['coat', '나무결 망토', 2], fur: ['coat', '눈꽃 망토', 3], sky: ['coat', '밤하늘 망토', 4],
};
export const SLOTS = { weapon: '무기', coat: '망토', charm: '부적' };
export const upCost = lv => 20 + lv * 25; // 장비 강화 값(별사탕)
export const UP_MAX = 10;
// 별 기술: [이름, 배우는 레벨, 설명]
export const SKILLS = { nova: ['별똥별 팡', 1, '둘레를 한 번에 쓸어 낸다'], whirl: ['꽃잎 회오리', 5, '3초 동안 돌며 쓸어 낸다'], nap: ['포근한 낮잠', 8, '체력 절반을 채우고 잠깐 무적'], rain: ['별비', 11, '가까운 적들 위로 별이 쏟아진다'] };
// 별빛 탑에서 층마다 고르는 축복
export const BLESS = { atk: ['튼튼 주먹', '힘 +20%'], hp: ['폭신한 떡살', '체력 +15%, 그만큼 회복'], fast: ['재빠른 손', '공격이 10% 빨라진다'], crit: ['반짝 행운', '크게 맞힐 확률 +10%'], leech: ['달콤한 한입', '때릴 때마다 체력 조금 회복'], star: ['별 주머니', '별 기술이 30% 빨리 찬다'], def: ['말랑 갑옷', '받는 피해 -7%'], heal: ['딸기 우유', '체력 60% 회복'] };
export const MARKS = [4, 20, 80]; // 도감 별을 받는 수
export const marksOf = p => Object.entries(p.kills).reduce((a, [k, n]) => a + (KIND[k][6] ? [1, 5, 15] : MARKS).filter(m => n >= m).length, 0);
export function stats(p) {
  const g = k => { const id = p.wear[k]; return id ? GEAR[id][2] * 2 + (p.up[id] || 0) : 0; };
  const m = marksOf(p); return { hp: 60 + p.lv * 14 + g('coat') * 12 + m * 4, atk: 7 + p.lv * 2.2 + g('weapon') * 3 + m * .7, def: p.lv * .5 + g('charm') * 1.3, star: 1 + g('charm') * .06 };
}
export const freshHero = () => ({ lv: 1, xp: 0, candy: 0, wear: { weapon: 'stick', coat: '', charm: '' }, own: ['stick'], up: {}, ch: 1, step: 0, done: {}, open: {}, pieces: 0, skill: 'nova', kills: {}, favors: 0, tower: 0, bag: [], book: 4, film: false });

// 2편의 모찌: 별나무에 힘을 나눠 주어 처음부터 다시 자란다. 1편을 끝냈으면 별사탕을 들고 시작한다
export const freshHero2 = p => ({ ...freshHero(), ...freshPower(), vol: 2, ch: first(2), candy: p?.done?.[last(1)] ? 200 : 0 });
// 한 명의 모찌가 1편부터 끝까지 이어 간다. 1편을 끝내면 숨은 힘이 열리고 2편으로 넘어간다
export function turnPage(p) { return Object.assign(p, { ...freshPower(), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)), vol: 2, ch: first(2), step: 0 }); }
// 연재로 새로 쓰기 전의 저장(book 2 까지): 레벨, 장비, 별사탕, 힘은 그대로 두고 이야기만 1화부터
export function retell(old, second) {
  let p = { ...freshHero(), ...old }; if (second) p = unite(p, second);
  Object.assign(p, { vol: 1, ch: 1, step: 0, done: {}, open: {}, pieces: 0, bag: [], mark: {}, film: false, film2: false, book: 4 }); delete p.later; if (old && (old.step || old.ch > 1)) p.renewed = 1; return p;
}
// book 3: 1편만 새 이야기이던 때. 1편은 읽던 그대로 두고, 예전 2편을 읽던 사람은 새 2편의 첫 화부터
export function renew2(p) {
  const on = p.vol === 2 || p.later; delete p.later; p.book = 4; p.film2 = false; for (const k of ['done', 'open']) p[k] = Object.fromEntries(Object.entries(p[k] ?? {}).filter(([n]) => +n < first(2)));
  if (p.vol === 2) { p.ch = first(2); p.step = 0; p.bag = []; } if (on) p.renewed = 2; return p;
}
// 예전에는 두 편의 모찌가 따로였다. 레벨은 높은 쪽, 장비와 힘은 모두 합쳐 한 명으로 만든다
export function unite(a, b) {
  if (!b) return a; const p = { ...freshHero(), ...a }, q = { ...freshHero(), ...freshPower(), ...b }, top = (x, y) => { const o = { ...x }; for (const k in y) o[k] = Math.max(o[k] || 0, y[k]); return o; };
  if (q.lv > p.lv) { p.lv = q.lv; p.xp = q.xp; } p.candy += q.candy; p.own = [...new Set([...p.own, ...q.own])]; p.bag = [...new Set([...p.bag, ...q.bag])]; p.up = top(p.up, q.up); p.open = { ...p.open, ...q.open }; p.tower = Math.max(p.tower, q.tower); p.favors += q.favors; for (const k in q.kills) p.kills = { ...p.kills, [k]: (p.kills[k] || 0) + q.kills[k] };
  for (const slot in SLOTS) for (const id of p.own) if (GEAR[id][0] === slot && (!p.wear[slot] || GEAR[id][2] > GEAR[p.wear[slot]][2])) p.wear = { ...p.wear, [slot]: id };
  for (const k of ['orbs', 'pow', 'way', 'slots', 'pack', 'tool']) p[k] = q[k]; return p;
}
// 2편부터는 이어 온 모찌의 세기에 맞춰 상대도 강해진다: 장마다 [기준 레벨, 체력, 힘]
const BASE = { 6: [3, 144, 22], 7: [6, 194, 30], 8: [9, 238, 37], 9: [11, 292, 46], 10: [13, 390, 52], 11: [16, 440, 60], 12: [18, 480, 66], 13: [20, 520, 72], 14: [22, 560, 78], 15: [24, 600, 84], 16: [26, 640, 90], 17: [28, 680, 96], 18: [30, 720, 102], 19: [32, 760, 108], 20: [34, 800, 114] };
const plan = ch => { const L = 1 + (ch - 1) * .85, k = Math.floor((ch - 1) / 4); return [L, 60 + L * 14 + Math.min(4, k + 1) * 24 * (ch > 2), 7 + L * 2.2 + Math.min(3, k) * 6]; }; // 새 1편의 화마다 기준
export const edge = (p, ch) => { const b = volOf(ch) === 1 ? plan(ch) : BASE[part(ch) + volOf(ch) * 5 - 5], s = stats(p); return { hp: Math.max(1, s.atk / b[2]) ** .92, atk: Math.max(1, s.hp / b[1]) ** .92 * Math.max(1, (40 + s.def * 4) / (40 + b[0] * 4)) ** .8, xp: Math.max(1, expNeed(p.lv) / expNeed(b[0])) }; };

// 말썽꾸러기들: [이름, 체력, 힘, 빠르기, 크기, 경험치]
export const FOES = {
  jelly: ['초록 젤리', 24, 7, 2.1, .8, 6], chest: ['밤송이', 34, 10, 2.7, .7, 9], mush: ['버섯 병정', 46, 12, 2.2, .8, 12], jelly2: ['보라 젤리', 60, 14, 2.5, .8, 14], puff: ['꼬마 먹구름', 70, 16, 3, .8, 18],
  snowman: ['심술 눈사람', 95, 19, 2.3, .8, 23], jelly3: ['얼음 젤리', 85, 18, 2.7, .8, 21], crab: ['노을 게', 125, 23, 3, .9, 29], jelly4: ['귤 젤리', 115, 21, 2.8, .8, 26], jelly5: ['별밤 젤리', 150, 26, 3, .8, 34],
  king: ['왕젤리', 300, 13, 2.3, 2, 70, 'boss'], mushking: ['버섯 대왕', 720, 19, 2.4, 2, 140, 'boss'], snowking: ['눈사람 대왕', 1250, 25, 2.5, 2, 220, 'boss'], crabking: ['노을 게 대왕', 1900, 31, 2.9, 2.2, 320, 'boss'], storm: ['먹구름 대장', 2900, 37, 3, 2.2, 500, 'boss'],
  granny: ['부엉 할머니', 3300, 38, 3.1, 2.1, 560, 'boss'],
};
// 2편의 적: 맨 뒤는 약한 맛. 장마다 새로 깨어난 힘이 잘 듣는다
export const FOES2 = {
  shade: ['그림자 졸병', 30, 8, 2.4, .75, 8, '', 'fire'], gourd: ['꼬마 호박', 44, 10, 2.2, .8, 11, '', 'fire'], cactus: ['꼬마 선인장', 62, 13, 2.2, .8, 15, '', 'bolt'], mole: ['모래 두더지', 54, 14, 3, .75, 15, '', 'bolt'],
  bat: ['수정 박쥐', 66, 16, 3.3, .7, 18, '', 'frost'], gem: ['수정 돌이', 120, 18, 1.9, .9, 24, '', 'frost'], cog: ['태엽 병정', 120, 21, 2.6, .8, 27, '', 'wind'], kite: ['연 도깨비', 98, 22, 3.2, .75, 26, '', 'wind'], knight: ['그림자 기사', 180, 26, 2.6, .9, 36, '', 'moon'], wisp: ['도깨비 등불', 130, 27, 3.1, .75, 32, '', 'moon'],
  pumpking: ['호박 기사', 420, 13, 2.4, 2, 90, 'boss', 'fire'], cactking: ['선인장 장군', 900, 19, 2.4, 2, 170, 'boss', 'bolt'], golem: ['수정 거인', 1500, 25, 2.2, 2.2, 260, 'boss', 'frost'], clockowl: ['태엽 부엉이', 2200, 31, 2.9, 2, 360, 'boss', 'wind'], geumeum: ['그믐 마왕', 3400, 37, 3, 2.1, 560, 'boss', 'moon'],
};
// 3편의 적: 지역마다 세기를 그대로 적는다(배수 없음)
export const FOES3 = {
  gull: ['갈매기 도깨비', 560, 66, 3.3, .75, 40, '', 'bolt'], coat: ['빈 외투', 760, 72, 2.3, .85, 44, '', 'fire'], worm: ['책벌레', 700, 76, 2.7, .85, 48, '', 'fire'], ink: ['먹물 방울', 780, 80, 2.8, .8, 50, '', 'frost'],
  scale: ['저울 도깨비', 860, 86, 2.5, .8, 54, '', 'bolt'], mask: ['웃는 가면', 800, 90, 3.2, .8, 56, '', 'wind'], medusa: ['아기 해파리', 860, 94, 2.9, .75, 60, '', 'bolt'], shellet: ['따개비', 1150, 98, 1.8, .95, 62, '', 'frost'], pale: ['하얀 그림자', 1000, 102, 3.1, .8, 66, '', 'moon'], plate: ['빈 문패', 1200, 106, 2.4, .9, 70, '', 'wind'],
  anchor: ['닻 선장', 27000, 165, 2.4, 2.1, 640, 'boss', 'frost'], octo: ['문어 사서', 32000, 185, 2.5, 2.2, 720, 'boss', 'fire'], vault: ['장부의 또르', 33000, 200, 2.4, 2.2, 800, 'boss', 'bolt'], queen: ['해파리 여왕', 36000, 215, 2.6, 2.1, 880, 'boss', 'wind'], hollow: ['빈 모찌', 39000, 230, 3, 2, 1000, 'boss', 'moon'],
};
// 4편의 적
export const FOES4 = {
  shard: ['별 부스러기', 1080, 110, 3.2, .75, 74, '', 'wind'], copy: ['흉내쟁이', 1250, 113, 2.6, .8, 76, '', 'fire'], bulb: ['거꾸로 버섯', 1450, 116, 2, .9, 80, '', 'fire'], moth: ['잠나방', 1180, 119, 3.2, .75, 82, '', 'wind'],
  angler: ['새끼 아귀', 1350, 122, 2.8, .85, 86, '', 'bolt'], splash: ['물도깨비', 1450, 125, 2.6, .85, 88, '', 'frost'], orb: ['달돌이', 1700, 128, 2.1, .9, 92, '', 'moon'], dust: ['먼지 토끼', 1300, 131, 3.4, .75, 94, '', 'wind'], snuff: ['꺼진 등불', 1500, 134, 2.8, .8, 98, '', 'fire'], crow: ['말 없는 허수아비', 1800, 137, 2.3, .9, 100, '', 'bolt'],
  fakestar: ['흉내 별', 42000, 238, 2.8, 2.1, 1100, 'boss', 'wind'], stoneowl: ['돌부엉이', 46000, 250, 2.1, 2.2, 1200, 'boss', 'fire'], tidal: ['큰 밀물', 49000, 262, 2.2, 2.3, 1300, 'boss', 'frost'], lonestar: ['혼자 켜진 별', 50000, 270, 3, 2, 1400, 'boss', 'moon'], firstmoon: ['첫 번째 달', 58000, 285, 2.5, 2.3, 1600, 'boss', 'moon'],
};
export const KIND = { ...FOES, ...FOES2, ...FOES3, ...FOES4 };
// 섬 모양: 남쪽 마을에서 북쪽 대장 언덕까지 길을 따라 이어진다
export function world(ch) {
  const r = rng(ch * 977 + 5), blobs = [[0, 0, 12]], route = [[0, 7], [0, 0]]; let x = 0, z = 0;
  for (let i = 0; i < 4; i++) { x += (i % 2 ? -1 : 1) * (ch % 2 ? 1 : -1) * (4 + r() * 4); z -= 16 + r() * 3; blobs.push([x, z, 9.5 + r() * 2.5]); route.push([x * .75, z + 5], [x, z]); }
  x *= .5; z -= 21; blobs.push([x, z, 13]); route.push([x, z + 9], [x, z]);
  const boss = { x, z }, field = (a, b) => { let s = 0; for (const [u, v, q] of blobs) s += Math.exp((q - Math.hypot(a - u, b - v)) * .55); return Math.log(s) / .55; };
  const open = i => blobs[i], homes = [[-6.3, -3.2, .75], [6.4, -2.4, -.75], [-6.6, 4.2, 1.2]], cast = ALL[ch - 1].cast, used = {}, pals = Object.fromEntries(Object.entries(cast).filter(([, i]) => i >= 0).map(([k, i]) => { const [a, b] = blobs[i], n = used[i] = (used[i] || 0) + 1, s = (i + n + ch) % 2 ? 1 : -1; return [k, i ? { x: a + s * 3.1, z: b + 1.5 } : { x: s * 2.9, z: -1.5 - n * 1.3 }]; }));
  const chests = [1, 2, 3, 4].map(i => { const [a, b, q] = open(i), s = r() < .5 ? -1 : 1; return { x: a + s * q * .72, z: b + (r() - .5) * 5, id: i }; });
  const walls = homes.map(([a, b]) => ({ x: a, z: b, r: 1.9 })); chests.forEach(c => walls.push({ x: c.x, z: c.z, r: .7 }));
  const spots = blobs.map(([a, b, q], i) => { const n = Object.values(cast).includes(i) ? Object.entries(cast).find(([, v]) => v === i)[0] : null, s = n && pals[n].x > a ? -1 : 1; return { x: a + s * 3.6, z: b - 3 }; });
  return { ch, spots, blobs, route, boss, field, homes, pals, chests, walls };
}
const roomFor = (g, k) => { const [x, z, q] = g.w.blobs[1 + k % 4]; for (let i = 0; i < 20; i++) { const a = g.rnd() * 6.28, d = Math.sqrt(g.rnd()) * q * .75, p = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; if (g.w.field(p.x, p.z) > 2 && !g.w.walls.some(w => dist(w, p) < w.r + 1) && !g.shut?.some(s => g.p.step <= s.i && s.z < z && p.z < s.z + 1.5)) return p; } return { x, z }; }; // 아직 닫힌 길 너머에는 놓지 않는다
const off = (w, x, z) => { let d = 99; for (let i = 1; i < w.route.length; i++) { const [a, b] = w.route[i - 1], [c, e] = w.route[i], u = c - a, v = e - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(x - a - u * k, z - b - v * k)); } return d; };
function wild(g, zone) { let best = null, far = -1; for (let i = 0; i < 14; i++) { const p = roomFor(g, zone - 1), d = Math.min(off(g.w, p.x, p.z), ...Object.values(g.w.pals).map(q => dist(q, p) * .8)); if (d > far) { far = d; best = p; } } return best; }
function candyAt(g, zone, i) { const [a, b] = g.w.blobs[zone], [c, e] = g.w.blobs[zone - 1], k = g.rnd(); g.drops.push({ kind: 'candy', x: c + (a - c) * k + (g.rnd() - .5) * 5, z: e + (b - e) * k + (g.rnd() - .5) * 2, vx: 0, vz: 0, t: 1, stay: true, id: ID++ }); }
export const stepOf = g => g.tower ? null : ALL[g.ch - 1].steps[g.p.step];
// 장의 마지막 이야기는 대장 언덕에서 듣는다
export const atEnd = (g, q) => q?.kind === 'talk' && q.who === 'star' && q === ALL[g.ch - 1].steps.at(-1) && ALL[g.ch - 1].steps.some(o => o.kind === 'boss');
let ID = 1;
const EPB = { king: 4.6, mushking: 3.8, snowking: 3.4, crabking: 2.8, storm: 1.95, granny: 2.4, pumpking: 17, cactking: 13, golem: 11, clockowl: 10, geumeum: 7.5 }, HIT = { king: 1.15, mushking: 1.5, snowking: 1.6, crabking: 1.6, storm: 1.2, granny: 1.6, pumpking: 3, cactking: 3, golem: 3, clockowl: 3, geumeum: 3 }; // 새 1편 대장의 체력: 한 번에 한 가지 표정이 다 나올 만큼
function foe(g, kind, x, z) { const [, life, power, spd, r, xp, boss, weak] = KIND[kind], v3 = volOf(g.ch) >= 3, two = volOf(g.ch) === 2, c = part(g.ch), hard = 1 + (c - 1) * .25, n2 = c - 1, hp = v3 ? life : two ? life * (boss && !g.tower ? EPB[kind] : (boss ? [4.5, 6, 7.5, 8, 9] : [1.8, 2.3, 2.8, 3.2, 3.6])[n2]) : life * hard * (g.tower ? boss ? .62 : .8 : boss ? EPB[kind] : [0, .8, .7, .6, .45, .4][c]), atk = v3 ? power : two ? power * (boss && !g.tower ? HIT[kind] : (boss ? [1.3, 1.7, 2, 2.25, 2.4] : [1.2, 1.6, 2, 2.3, 2.6])[n2]) : power * (1 + (c - 1) * .22) * (boss && !g.tower ? HIT[kind] : 1), m = 1 + (g.again ? .8 : 0), up = !g.tower ? edge(g.p, g.ch) : { hp: 1, atk: 1 }; return { id: ID++, kind, x, z, hx: x, hz: z, dir: g.rnd() * 6, hp: hp * m * up.hp, max: hp * m * up.hp, atk: atk * m * up.atk, spd, r, xp, weak, boss: !!boss, st: 'idle', t: g.rnd() * 2, hurt: 0, kx: 0, kz: 0, turn: 0 }; }
export function newQuest(p, ch = p.ch, rnd = Math.random) {
  const s = stats(p), g = { p, ch, rnd, w: world(ch), again: ch < p.ch || !!p.done[ch], t: 0, out: [], foes: [], drops: [], finds: [], marks: [], zoneT: 0, hero: { x: 0, z: 5, dir: Math.PI, hp: s.hp, max: s.hp, atk: 0, combo: 0, comboT: 0, inv: 0, star: 0, v: 0, r: .6, kx: 0, kz: 0, cd: {}, toolT: 0 }, zones: [], have: 0, talk: false, buff: {}, mates: [], duo: 0 };
  if (!g.again) g.shut = ALL[ch - 1].steps.flatMap((q, i) => q.kind === 'gate' ? [{ i, z: g.w.blobs[q.zone][1] - 4 }] : []); // 아직 닫힌 길
  if (!g.again) for (const q of ALL[ch - 1].steps.slice(0, p.step)) place(g, q);
  if (g.again && ch !== p.ch) g.free = true; // 지난 지역은 자유롭게 놀며 레벨을 올린다
  // 말썽꾸러기는 길에서 떨어진 풀숲에 조금만 산다. 피해 가도 된다
  ALL[ch - 1].foes.forEach((k, j) => { for (let i = 0; i < 2; i++) { const q = wild(g, 1 + i * 2 + j); g.foes.push(foe(g, k, q.x, q.z)); } });
  join(g, (g.again ? null : ALL[ch - 1].steps.slice(0, p.step).findLast(q => q.party)?.party) ?? ALL[ch - 1].party ?? []);
  for (let i = 0; i < 34; i++) candyAt(g, 1 + (i % 4), i);
  enter(g); return g;
}
// 일행: 모찌 뒤를 따라 걷는다. 그믐은 가까운 적을 함께 치고, 가끔 대신 막아 주고, 숨이 맞으면 둘이 같이 친다
export function join(g, who) { const h = g.hero; g.mates = who.map((k, i) => g.mates.find(m => m.k === k) ?? { k, i, x: h.x + [-1.8, 1.8, 0][i], z: h.z + 1.6 + (i > 1 ? 1.2 : 0), dir: Math.PI, v: 0, r: .6, t: 1, cover: 0, kx: 0, kz: 0 }); g.mates.forEach((m, i) => { m.i = i; }); }
export const mate = (g, k = 'geumeum') => g.mates?.find(m => m.k === k);
function walk(g, dt) {
  const h = g.hero; for (const m of g.mates) {
    m.t -= dt; m.cover -= dt; const lead = m.i > 1; /* 셋째는 한 발 앞에서 이끈다 */ let x = h.x + [-2.1, 2.1, 1.5][m.i] + Math.sin(h.dir) * (lead ? 2.4 : -.9), z = h.z - .7 + Math.cos(h.dir) * (lead ? 2.4 : -.7), stop = .5, face = null;
    const t = g.sneak || g.chase ? null : g.foes.filter(f => f.hp > 0 && f.awake && dist(f, h) < 9 && !asleep(f)).sort((a, b) => dist(a, m) - dist(b, m))[0];
    if (t && m.k === 'geumeum') { face = t; x = t.x; z = t.z; stop = t.r + 1.3; if (dist(m, t) < t.r + 1.9 && m.t <= 0) { m.t = 1.5; m.hit = .3; strike(g, t, .5, false, 'mate'); } } else if (t) { face = t; const l = dist(t, h) || 1; const s = (h.x - t.x) * (m.z - t.z) - (h.z - t.z) * (m.x - t.x) > 0 ? 1 : -1; x = h.x + (h.x - t.x) / l * 1.5 - (h.z - t.z) / l * 3.6 * s; z = h.z + (h.z - t.z) / l * 1.5 + (h.x - t.x) / l * 3.6 * s; }
    const l = Math.hypot(x - m.x, z - m.z); if (l > 13) { m.x = h.x - Math.sin(h.dir) * 1.5; m.z = h.z - Math.cos(h.dir) * 1.5; } const v = l < stop ? 0 : Math.min(9, l * 3); m.v += (Math.min(1, v / 6) - m.v) * Math.min(1, dt * 9);
    if (v) { m.x += (x - m.x) / l * v * dt; m.z += (z - m.z) / l * v * dt; } for (const o of [h, ...g.mates]) if (o !== m) { const d = dist(o, m); if (d < 1.9 && d > 0) { m.x += (m.x - o.x) / d * 3 * dt; m.z += (m.z - o.z) / d * 3 * dt; } } keep(g, m);
    const a = face && v < 1 ? Math.atan2(face.x - m.x, face.z - m.z) : v ? Math.atan2(x - m.x, z - m.z) : h.dir; let d = a - m.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); m.dir += d * Math.min(1, dt * 8);
  }
}
function together(g, t) { const m = mate(g); g.duo = 0; m.x = t.x + (t.x - g.hero.x) * .5; m.z = t.z + (t.z - g.hero.z) * .5; m.hit = .4; m.t = 1.5; g.out.push({ e: 'duo', x: t.x, z: t.z }); for (const f of g.foes) if (f.hp > 0 && dist(f, t) < 4 + f.r) strike(g, f, 3.4, true, 'mate'); }
// 할 일이 시작될 때 친구들이 옮겨 간다
function place(g, q) { for (const k in q.at ?? {}) { const [z, dx, dz] = [].concat(q.at[k]); delete g.w.pals[k]; if (dx !== undefined) { const [x, y] = g.w.blobs[z]; g.w.pals[k] = { x: x + dx, z: y + dz }; continue; } if (z >= 0) { const [x, y] = g.w.blobs[z], s = Object.values(g.w.pals).some(o => dist(o, { x: x + 3.1, z: y + 1.5 }) < 2) ? -1 : 1; g.w.pals[k] = { x: x + s * 3.1, z: y + 1.5 }; } } }
// 살펴볼 물건의 자리. pos 가 있으면 그 자리, 없으면 친구가 없는 쪽
export const lookAt = (w, q) => q.pos ? { x: w.blobs[q.zone][0] + q.pos[0], z: w.blobs[q.zone][1] + q.pos[1] } : w.spots[q.zone];
function enter(g) {
  g.have = 0; g.finds = []; g.look = g.gate = g.wave = g.sneak = g.chase = g.spot = null; if (g.free) return; const q = stepOf(g), all = ALL[g.ch - 1].steps; if (!q) return; const back = all.slice(0, g.p.step).reverse().find(o => o.kind === 'talk'), home = Math.max(1, ALL[g.ch - 1].cast[back?.who] ?? 1);
  place(g, q); if (q.party) join(g, q.party);
  if (q.at) g.out.push({ e: 'move' });
  if (q.kind === 'say') { const [x, z] = g.w.blobs[q.zone]; g.spot = { x, z: z + 1 }; }
  if (q.kind === 'sneak') { const [x, z] = g.w.blobs[q.zone], [a, b] = g.w.blobs[q.zone - 1], l = Math.hypot(x - a, z - b), nx = -(z - b) / l, nz = (x - a) / l; g.sneak = { x, z, from: { x: a, z: b }, seen: 0, tries: 0, calm: 0, guards: Array.from({ length: q.n }, (_, i) => { const k = (i + .75) / (q.n + .35), s = i % 2 ? 1 : -1; return { id: ID++, kind: q.foe, cx: a + (x - a) * k, cz: b + (z - b) * k, nx, nz, u: s * 3, s: -s, wait: 0, x: 0, z: 0, dir: 0, see: 0 }; }) }; g.foes = g.foes.filter(f => dist(f, g.sneak) > 14 && dist(f, g.sneak.from) > 12); patrol(g.sneak, 0); }
  if (q.kind === 'chase') chaseFrom(g, q);
  if (q.kind === 'cut') { g.talk = true; g.after = 'next'; g.out.push({ e: 'cut', pic: q.pic, cast: q.cast, lines: q.lines }); }
  if (q.kind === 'find') for (let i = 0; i < q.n + 2; i++) g.finds.push({ ...roomFor(g, q.zone ? q.zone - 1 : home - 1 + i % 2), id: ID++ });
  if (q.kind === 'look' || q.kind === 'wake') g.look = { ...lookAt(g.w, q), thing: q.thing ?? 'moonstone' };
  if (q.kind === 'gate') { const [x, z] = g.w.blobs[q.zone]; g.gate = { x, z: z - 4, thing: q.thing, power: q.power }; }
  if (q.kind === 'wave') { const [x, z] = g.w.blobs[q.zone]; g.wave = { x, z, n: -1, all: q.waves.length }; }
  if (q.kind === 'buy' && g.p.bag.includes(q.item)) return next(g);
  if (q.kind === 'buy') for (let i = g.p.candy; i < ITEMS[q.item][1] + 5; i++) candyAt(g, 2 + i % 3, i);
  if (q.kind === 'boss') g.foes.push(foe(g, q.foe, g.w.boss.x, g.w.boss.z));
  if (q.kind === 'beat') { const [x, z] = g.w.blobs[4], charm = q.soft, soft = g.p.bag.includes(charm); for (let i = 0; i < q.n; i++) { const f = foe(g, q.foe, x + (i - (q.n - 1) / 2) * 2.6, z + 6.5); f.pet = true; if (soft) { f.hp = f.max *= .5; f.atk *= .5; } g.foes.push(f); } if (soft) g.out.push({ e: 'charm', id: charm }); }
}
// 숨어들기: 파수꾼이 길을 가로질러 오가며 앞을 살핀다. 눈에 오래 띄면 들켜서 처음으로 돌아간다
export const SIGHT = 5.4, ANGLE = .52;
const patrol = (s, dt) => { for (const u of s.guards) { if (u.wait > 0) { u.wait -= dt; if (u.wait <= 0) u.s *= -1; } else { u.u += u.s * 2 * dt; if (Math.abs(u.u) > 4.4) { u.u = Math.sign(u.u) * 4.4; u.wait = 1.1; } } u.x = u.cx + u.nx * u.u; u.z = u.cz + u.nz * u.u; const want = Math.atan2(u.nx * u.s, u.nz * u.s); let d = want - u.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); u.dir += dt ? d * Math.min(1, dt * 5) : d; } };
export const spies = (u, h, far = SIGHT) => { const d = dist(u, h); if (d > far) return 0; let a = Math.atan2(h.x - u.x, h.z - u.z) - u.dir; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return a < ANGLE || d < 1.3 ? 1 - d / far * .6 : 0; };
function sneak(g, dt) {
  const s = g.sneak, h = g.hero, far = SIGHT - Math.min(2, s.tries * .5); s.far = far; patrol(s, dt); let hot = 0; for (const u of s.guards) { u.see = spies(u, h, far); hot = Math.max(hot, u.see); }
  if (hot && !s.hot) g.out.push({ e: 'spot', x: h.x, z: h.z }); s.hot = hot > 0; s.seen = clamp(s.seen + (hot ? dt * (1.1 + hot * 1.5) : -dt * .6), 0, 1);
  if (s.seen >= 1) { s.tries++; s.seen = 0; g.out.push({ e: 'caught' }); h.x = s.from.x; h.z = s.from.z; h.inv = 1; } else if (dist(s, h) < 2.6) { g.sneak = null; next(g); }
}
// 쫓기와 달아나기. 길을 따라 달리고, 앞에 돌이 떨어진다. 놓치거나 붙잡히면 그 자리에서 다시
const way = (g, to) => { const h = g.hero, i = near4(g, h), l = []; for (let k = i; k !== to; k += Math.sign(to - k)) l.push(g.w.blobs[k]); l.push(g.w.blobs[to]); if (l.length > 1) l.shift(); return l.map(([x, z]) => ({ x, z })); };
const near4 = (g, h) => g.w.blobs.reduce((b, [x, z], i) => { const d = Math.hypot(x - h.x, z - h.z); return d < b[1] ? [i, d] : b; }, [0, 1e9])[0];
function chaseFrom(g, q) {
  const h = g.hero, path = way(g, q.zone), p = path[0], l = dist(p, h) || 1, s = q.flee ? -7 : 5; g.chase = { flee: !!q.flee, who: q.who, foe: q.foe, big: q.big ?? 1, id: ID++, zone: q.zone, path, i: 0, from: { x: h.x, z: h.z }, x: h.x + (p.x - h.x) / l * s, z: h.z + (p.z - h.z) / l * s, dir: Math.atan2(p.x - h.x, p.z - h.z), v: 0, lost: 0, rock: 1.6, wait: q.flee ? 1.4 : .5, tries: g.chase?.tries ?? 0, end: path.at(-1) };
  g.foes = g.foes.filter(f => f.pet || off(g.w, f.x, f.z) > 5.5);
}
function chase(g, dt) {
  const c = g.chase, h = g.hero, go = (x, z, v) => { const l = Math.hypot(x - c.x, z - c.z) || 1; c.x += (x - c.x) / l * Math.min(l, v * dt); c.z += (z - c.z) / l * Math.min(l, v * dt); c.dir = Math.atan2(x - c.x, z - c.z) || c.dir; c.v = v; }, again = () => { const t = c.tries + 1; h.x = c.from.x; h.z = c.from.z; h.inv = 1.5; g.marks = []; chaseFrom(g, stepOf(g)); g.chase.tries = t; g.out.push({ e: 'lost', flee: c.flee }); };
  if ((c.wait -= dt) > 0) return; const d = dist(c, h), ease = Math.min(.9, c.tries * .3);
  if (c.flee) { go(h.x, h.z, 4.9 + Math.min(1, g.t % 1e4 * 0 + (c.run = (c.run || 0) + dt) * .06) + (d > 9 ? 1.6 : 0) - ease); if (d < 1.1 + c.big * .45) return again(); if (dist(c.end, h) < 3.2) { g.marks = []; g.chase = null; return next(g); } }
  else { const p = c.path[c.i]; if (p) { go(p.x, p.z, (d < 3.4 ? 6.2 : d > 8 ? 4.3 : 5.5) - ease); if (dist(c, p) < .8) c.i++; } else { c.v = 0; c.dir = Math.atan2(h.x - c.x, h.z - c.z); } if ((c.lost = d > 15 ? c.lost + dt : 0) > 2.5) return again(); if (!p && d < 2.6 || d < 1.2 && c.i >= c.path.length - 1) { g.marks = []; g.chase = null; if (c.who && g.w.pals[c.who]) g.w.pals[c.who] = { x: c.x, z: c.z }; g.out.push({ e: 'move' }); return next(g); } }
  if ((c.rock -= dt) <= 0 && h.v > .3) { c.rock = 1.15 + ease; const a = h.dir + (g.rnd() - .5) * .5, l = 4.6 + g.rnd() * 1.5; g.marks.push({ x: h.x + Math.sin(a) * l, z: h.z + Math.cos(a) * l, r: 1.35, t: .85, max: .85, atk: 6 + part(g.ch) * 2, id: ID++, rock: true }); }
}
// 별빛 탑: 둥근 하늘섬에서 한 층씩. 10층마다 풍경이 바뀌고, 5층마다 대장이 나온다
export function newTower(p, floor = 1, rnd = Math.random) {
  const h = stats(p).hp, w = { ch: 0, blobs: [[0, 0, 14.5]], route: [[0, 9], [0, 3], [0, 0]], boss: { x: 0, z: 0 }, homes: [], pals: {}, chests: [], walls: [] }; w.field = (x, z) => 14.5 - Math.hypot(x, z);
  const g = { p, ch: 1, rnd, w, tower: true, free: true, mates: [], duo: 0, floor: floor - 1, t: 0, out: [], foes: [], drops: [], finds: [], marks: [], buff: {}, hero: { x: 0, z: 7, dir: Math.PI, hp: h, max: h, atk: 0, combo: 0, comboT: 0, inv: 0, star: 0, v: 0, r: .6, kx: 0, kz: 0, cd: {}, toolT: 0 }, zones: [], have: 0, talk: false };
  for (let i = 0; i < (floor - 1) * .6; i++) bless(g, Object.keys(BLESS)[Math.floor(rnd() * 7)]); climb(g); return g;
}
export const scene = (floor, vol = 1) => { const n = Math.floor((floor - 1) / 10) % 5; return vol === 1 ? [3, 6, 9, 12, 14][n] : first(vol) + 2 + n * 3; }; // 1편은 대장이 있는 화의 풍경
export function bless(g, id) { const b = g.buff, h = g.hero; b[id] = (b[id] || 0) + 1; if (id === 'hp') { h.max = Math.round(h.max * 1.15); h.hp = Math.min(h.max, h.hp + h.max * .2); } if (id === 'heal') h.hp = Math.min(h.max, h.hp + h.max * .6); }
export function climb(g) {
  g.floor++; g.ch = scene(g.floor, g.p.vol === 1 ? 1 : BOOKS[3] && g.p.done[last(4)] ? 4 : BOOKS[2] && g.p.done[last(3)] ? 3 : 2); g.talk = false; g.pick = null; g.marks = []; g.foes = []; const f = g.floor, c = ALL[g.ch - 1], big = f % 5 === 0, n = big ? 1 : Math.min(9, 3 + Math.floor((f % 10) * .5) + Math.floor(f / 10)), two = g.p.vol === 2, life = (two ? 34 : 26) * 1.14 ** f, power = (two ? 10.5 : 9) * 1.125 ** f; // 2편은 기술이 있으니 조금 더 세게
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * .55, o = foe(g, big ? c.steps.find(q => q.kind === 'boss').foe : c.foes[i % 2], big ? 0 : Math.cos(a) * 9, big ? -6 : Math.sin(a) * 9); o.hp = o.max = life * (big ? 9 : i % 2 ? 1.3 : 1); o.atk = power * (big ? 1.35 : i % 2 ? 1.2 : 1); o.xp = Math.round((4 + f * .8) * (big ? 7 : 1)); o.awake = !big; g.foes.push(o); }
}
// 부탁: 이야기를 끝낸 섬에서 친구들이 계속 부탁을 한다
const ASK = { cat: '마침 잘 왔어. 손이 하나 모자라던 참이야.', berry: '기록하느라 자리를 못 비워. 대신 좀 다녀와 줄래?', frog: '촌장 일이라는 게 끝이 없군. 하나만 맡아 주게.', owl: '섬은 큰일보다 작은 일로 돌아간단다. 도와주겠니?', storm: '…갚을 게 많다. 그런데 이 덩치로는 못 하는 일이 있어서.', puff: '형한테는 비밀인데, 하나만 도와줄래?' };
export const keeper = g => ALL[g.ch - 1].shop ?? 'snail';
function asker(g) { const k = Object.keys(g.w.pals).filter(q => q !== 'snail'); return k.length ? k[g.p.favors % k.length] : null; }
export function favor(g) {
  const c = ALL[g.ch - 1], who = asker(g), k = ['find', 'visit', 'find', 'beat'][g.p.favors % 4], pals = Object.keys(g.w.pals).filter(q => q !== who), to = pals[(g.p.favors * 3 + 1) % pals.length], n = k === 'beat' ? 3 : k === 'visit' ? 1 : 5; g.talk = false;
  g.side = { kind: k, foe: c.foes[g.p.favors % 2], n, have: 0, who, to, text: { find: '떨어뜨린 별가루 찾아 주기', visit: `${NAMES[to]}에게 편지 전하기`, beat: `${KIND[c.foes[g.p.favors % 2]][0]} 달래기` }[k] };
  if (k === 'find') for (let i = 0; i < n + 1; i++) g.finds.push({ ...roomFor(g, i), id: ID++ }); g.out.push({ e: 'side' });
}
function favorDone(g) { const p = g.p, n = 20 + part(g.ch) * 12 + Math.min(40, p.favors * 2); p.favors++; p.candy += n; g.side = null; g.finds = []; gain(g, 30 + part(g.ch) * 24 + p.lv * 3); g.out.push({ e: 'favor', n }); }
// 가게. 이야기 물건은 가방에, 간식은 바로 먹고, 장비는 바로 입는다
export const priceOf = (id, ch) => freebie(ch) ? 0 : ITEMS[id]?.[1] ?? TOOLS[id]?.[1] ?? GEAR[id][2] * 70;
// gift: 값을 받지 않는 가게. 물건마다 하나씩만 준다
export const freebie = ch => !!ALL[ch - 1]?.gift;
export function buy(g, id) {
  const p = g.p, n = priceOf(id, g.ch); if (freebie(g.ch) && p.pack?.[id] > 0) return false; if (p.candy < n || p.own.includes(id) || p.bag.includes(id) || (TOOLS[id] && p.pack[id] >= TOOL_MAX)) return false; p.candy -= n;
  if (TOOLS[id]) { stock(p, id); return true; }
  if (id === 'milk') g.hero.hp = g.hero.max; else if (GEAR[id]) earn(p, id); else p.bag.push(id); return true;
}
// 대화나 가게를 닫은 뒤 이야기를 이어간다
export function answer(g) {
  const k = g.after; g.talk = false; g.after = null; const q = stepOf(g); if (k === 'next') next(g); else if (k === 'favor') favor(g); else if (k === 'visit') favorDone(g); else if (k === 'shop' && !g.free && q?.kind === 'buy' && g.p.bag.includes(q.item)) next(g);
}
// 지금 가야 할 곳. 화면의 화살표가 이쪽을 가리킨다
export function goal(g) {
  if (g.tower) return null; const q = g.free ? g.side ?? { kind: 'talk', who: asker(g) } : stepOf(g); if (!q) return null; const near = l => l.slice().sort((a, b) => dist(a, g.hero) - dist(b, g.hero))[0] ?? null;
  if (q.kind === 'visit') return g.w.pals[q.to]; if (q.kind === 'look' || q.kind === 'wake') return g.look; if (q.kind === 'say') return g.spot; if (q.kind === 'sneak') return g.sneak; if (q.kind === 'chase') return g.chase && (g.chase.flee ? g.chase.end : g.chase); if (q.kind === 'gate') return g.gate; if (q.kind === 'wave') return near(g.foes.filter(f => f.wave && f.hp > 0)) ?? g.wave; if (q.kind === 'buy') return g.w.pals[keeper(g)]; if (q.kind === 'talk') return atEnd(g, q) ? g.w.boss : g.w.pals[q.who]; if (q.kind === 'find') return near(g.finds); return near(g.foes.filter(f => f.kind === q.foe && f.hp > 0));
}
function gain(g, n) { const p = g.p; p.xp += n * (g.tower ? 1 : edge(p, g.ch).xp); while (p.xp >= expNeed(p.lv)) { p.xp -= expNeed(p.lv); p.lv++; if (p.vol === 2) p.orbs++; const s = stats(p); g.hero.max = s.hp; g.hero.hp = s.hp; g.out.push({ e: 'level', lv: p.lv }); } }
export function earn(p, id) { if (p.own.includes(id)) { p.candy += 40; return false; } p.own.push(id); const [slot, , rank] = GEAR[id], now = p.wear[slot]; if (!now || GEAR[now][2] < rank) p.wear[slot] = id; return true; }
// 이야기를 다 들으면 다음 일로 넘어간다
export function next(g) {
  const q = stepOf(g), p = g.p; if (!q || g.free) return; g.talk = false;
  if (q.gift) { earn(p, q.gift); g.out.push({ e: 'gear', id: q.gift }); }
  if (q.kind === 'wake') { awaken(p, q.power); if (!p.slots.includes(q.power)) p.slots[2] = q.power; g.hero.taste = q.power; g.hero.star = 1; g.hero.cd[q.power] = 0; g.out.push({ e: 'awaken', k: q.power }); }
  if (q.kind === 'boss' && p.vol === 2) p.orbs += 2;
  const c = part(g.ch) + (volOf(g.ch) >= 3 ? 4 : 0); gain(g, (24 + c * 24) * .42); p.candy += 4 + c * 2; p.step++; g.out.push({ e: 'step' });
  if (p.step >= ALL[g.ch - 1].steps.length) { p.done[g.ch] = true; if (volOf(g.ch) === 1 && g.ch % 3 === 0) p.pieces = Math.max(p.pieces, c); g.out.push({ e: 'chapter', ch: g.ch }); if (g.ch === last(1)) turnPage(p); else if (g.ch < ALL.length) { p.ch = g.ch + 1; p.step = 0; } g.free = true; return; }
  enter(g);
}
function strike(g, f, power, stop = true, el = '') {
  if (f.hp <= 0) return; const two = g.p.vol === 2; if (two) { if (!el && g.hero.form) el = g.hero.form; power *= react(g, f, el, stop && !el) * (g.hero.form ? 1.25 : 1); }
  const b = g.buff, n = Math.max(1, Math.round(stats(g.p).atk * (1 + (b.atk || 0) * .2) * power * (.9 + g.rnd() * .2))), big = g.rnd() < .12 + (b.crit || 0) * .1, dmg = big ? Math.round(n * 1.6) : n; f.hp -= dmg; if (f.boss && !g.tower && (f.phase ?? 0) < 2) f.hp = Math.max(f.hp, f.max * (2 - (f.phase ?? 0)) / 3 - 1); f.hurt = .22; f.awake = true; const d = dist(f, g.hero) || 1; if (!f.boss) { f.kx = (f.x - g.hero.x) / d * (stop ? 8 : 2); f.kz = (f.z - g.hero.z) / d * (stop ? 8 : 2); if (stop && f.st === 'aim' && !(g.tower && g.rnd() < g.floor * .02)) { f.st = 'chase'; f.t = .5; } }
  g.out.push({ e: 'hit', id: f.id, x: f.x, z: f.z, n: dmg, big, h: f.boss ? 4 : 1.8, el });
  if (g.splash) { const q = g.splash; g.splash = null; for (const o of g.foes) if (o.id !== q.from && o.hp > 0 && dist(o, q) < 3 + o.r) strike(g, o, .8, false, 'shard'); }
  if (b.leech) g.hero.hp = Math.min(g.hero.max, g.hero.hp + g.hero.max * .003 * Math.min(4, b.leech));
  if (f.hp > 0 || f.gone > 0) return; if (f.boss) g.marks = []; f.gone = f.boss || g.tower ? 1e9 : 11; const k = g.p.kills, was = marksOf(g.p); k[f.kind] = (k[f.kind] || 0) + 1; if (marksOf(g.p) > was) g.out.push({ e: 'mark', kind: f.kind }); const c = f.boss ? 14 : 1 + (g.rnd() < .5); for (let i = 0; i < c; i++) g.drops.push({ kind: 'candy', x: f.x, z: f.z, vx: (g.rnd() - .5) * 7, vz: (g.rnd() - .5) * 7, t: 0, id: ID++ });
  if (g.rnd() < .22) g.drops.push({ kind: 'heart', x: f.x, z: f.z, vx: 1, vz: -1, t: 0, id: ID++ }); g.out.push({ e: 'pop', id: f.id, x: f.x, z: f.z, boss: f.boss, kind: f.kind }); gain(g, f.xp);
  if (f.wave) { if (!g.foes.some(o => o.wave && o.hp > 0)) wave(g); return; }
  if (g.tower) { if (!g.foes.some(o => o.hp > 0)) { g.marks = []; g.p.tower = Math.max(g.p.tower, g.floor); g.p.candy += 8 + g.floor * 2; gain(g, 10 + g.floor * 2); g.hero.hp = Math.min(g.hero.max, g.hero.hp + g.hero.max * .12); g.over = 1; } return; }
  if (g.side?.kind === 'beat' && g.side.foe === f.kind) { g.side.have++; g.out.push({ e: 'count' }); if (g.side.have >= g.side.n) favorDone(g); return; }
  const q = g.free ? null : stepOf(g); if (q && q.foe === f.kind) { g.have++; g.out.push({ e: 'count' }); if (q.kind === 'boss') { g.foes = g.foes.filter(o => o === f || !o.pet); next(g); } else if (g.have >= q.n) next(g); }
}
// 몰려오는 그림자: 한 무리를 물리치면 다음 무리가 온다
function wave(g) {
  const q = stepOf(g), w = g.wave; if (!w) return; if (++w.n >= q.waves.length) { g.wave = null; g.foes = g.foes.filter(o => !o.wave || o.hp <= 0); return next(g); }
  const [kind, n] = q.waves[w.n]; g.out.push({ e: 'wave', n: w.n + 1, all: q.waves.length }); if (w.n) { g.drops.push({ kind: 'heart', x: g.hero.x, z: g.hero.z - 2, vx: 0, vz: 0, t: 0, id: ID++ }); }
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + w.n, o = foe(g, kind, w.x + Math.cos(a) * 6, w.z + Math.sin(a) * 6); keep(g, o); o.hx = o.x; o.hz = o.z; o.pet = o.wave = o.awake = true; o.t = .8 + i * .3; o.born = .5; g.foes.push(o); g.out.push({ e: 'born', id: o.id }); }
}
// 새 힘으로 길을 연다
function open(g, q) { g.hero.cd[q.power] = 1; g.gate.t = 0; g.out.push({ e: 'gate', k: q.power, thing: q.thing, x: g.gate.x, z: g.gate.z, text: q.done }); next(g); }
function hurtHero(g, n, from) { const h = g.hero; if (h.inv > 0 || h.hp <= 0) return; { const m = mate(g); if (m && m.cover <= 0 && !g.chase) { m.cover = 20; m.x = h.x + (from.x - h.x) * .4; m.z = h.z + (from.z - h.z) * .4; h.inv = 1; g.out.push({ e: 'cover', x: m.x, z: m.z }); return; } } if (h.guard > 0) { h.guard--; h.inv = .7; g.out.push({ e: 'guard', x: h.x, z: h.z, left: h.guard }); return; } const d = Math.max(1, Math.round(n * 40 / (40 + stats(g.p).def * 4) * .93 ** (g.buff.def || 0) * (g.ease ?? 1))), l = dist(h, from) || 1; h.hp -= d; h.inv = 1; h.kx = (h.x - from.x) / l * 9; h.kz = (h.z - from.z) / l * 9; g.out.push({ e: 'ouch', n: d, x: h.x, z: h.z }); if (h.hp <= 0) { h.hp = 0; g.out.push({ e: 'faint' }); h.down = 2.2; if (!g.tower && g.foes.some(f => f.boss && f.awake && f.hp > 0)) g.ease = Math.max(.35, (g.ease ?? 1) * .78); /* 쓰러질수록 조금씩 쉬워진다 */ } }
const slide = (g, o, dt) => { o.x += o.kx * dt; o.z += o.kz * dt; const k = Math.exp(-7 * dt); o.kx *= k; o.kz *= k; keep(g, o); };
// 섬 밖으로 나가거나 집을 뚫지 않게 한다
function keep(g, o) { if (o === g.hero && g.shut) for (const q of g.shut) if (g.p.step <= q.i && o.z < q.z + .9 && o.z > q.z - 1.5) o.z = q.z + .9; for (const w of g.w.walls) { const d = Math.hypot(o.x - w.x, o.z - w.z), m = w.r + o.r * .7; if (d < m && d > 0) { o.x = w.x + (o.x - w.x) / d * m; o.z = w.z + (o.z - w.z) / d * m; } } for (let i = 0; i < 4; i++) { const f = g.w.field(o.x, o.z); if (f > .9) break; const e = .1, a = (g.w.field(o.x + e, o.z) - f) / e, b = (g.w.field(o.x, o.z + e) - f) / e, l = a * a + b * b || 1; o.x += a * (.92 - f) / l; o.z += b * (.92 - f) / l; } }
// io: { x, z: 방향(-1~1), hit: 공격 누름, star: 별 기술, talk: 말 걸기 }
export function step(g, io, dt = STEP) {
  const h = g.hero; g.t += dt; if (g.talk) return;
  if (g.over && (g.over -= dt) <= 0) { g.over = 0; g.talk = true; const l = Object.keys(BLESS), a = []; while (a.length < 3) { const k = l[Math.floor(g.rnd() * l.length)]; if (!a.includes(k)) a.push(k); } g.pick = a; g.out.push({ e: 'floor', n: g.floor }); return; }
  if (h.down > 0) { if ((h.down -= dt) <= 0) { if (g.tower) { h.down = 0; g.talk = true; g.out.push({ e: 'fall', n: g.floor }); return; } h.x = 0; h.z = 5; h.hp = h.max; h.inv = 2; g.marks = []; g.foes.forEach(f => { f.st = 'idle'; f.awake = false; f.x = f.hx; f.z = f.hz; if (f.boss && f.hp > 0) f.hp = Math.min(f.max, f.hp + f.max * .3); }); g.out.push({ e: 'wake' }); } return; }
  h.inv = Math.max(0, h.inv - dt); h.atk = Math.max(0, h.atk - dt); if ((h.comboT -= dt) <= 0) h.combo = 0;
  { const q = stepOf(g); if (q?.kind === 'wave' && g.wave?.n < 0 && dist(g.wave, h) < 7) wave(g); if (q?.kind === 'gate' && io.skill && g.p.slots[io.skill - 1] === q.power && dist(g.gate, h) < 5) { open(g, q); io.skill = 0; } }
  const hit2 = (f, k, stop, el) => strike(g, f, k, stop, el); if (g.p.vol === 2) { if (io.skill) cast(g, g.p.slots[io.skill - 1], hit2); if (io.tool) useTool(g, hit2); if (io.star) morph(g); tick(g, dt, hit2); }
  const m = h.roll ? 0 : Math.min(1, Math.hypot(io.x, io.z)), slow = h.atk > .12 ? .35 : 1; h.v += (m * slow - h.v) * Math.min(1, dt * 12);
  if (m > .1) { const a = Math.atan2(io.x, io.z); let d = a - h.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); h.dir += d * Math.min(1, dt * 14); h.x += io.x * 6.4 * slow * dt; h.z += io.z * 6.4 * slow * dt; }
  slide(g, h, dt); if (g.mates?.length) walk(g, dt);
  if (!g.tower && Math.hypot(h.x, h.z) < 9 && h.hp < h.max) h.hp = Math.min(h.max, h.hp + h.max * .08 * dt); // 마을에서는 쉬면서 낫는다
  if (g.sneak) sneak(g, dt); if (g.chase) chase(g, dt); if (g.talk) return;
  const live = g.foes.filter(f => f.hp > 0);
  const back = !g.tower && m > .5 && live.some(f => f.boss && f.awake && dist(f, h) < 9 && ((f.x - h.x) * io.x + (f.z - h.z) * io.z) / (dist(f, h) * m || 1) < -.25); // 대장에게서 물러설 때는 휘두르지 않고 빠르게 빠진다
  const auto = !back && live.some(f => f.awake && dist(f, h) < 2.7 + f.r); // 가까이 가면 저절로 공격한다
  if ((auto || io.hit) && h.atk <= 0 && !h.roll) {
    h.combo = h.combo % 3 + 1; h.comboT = .8; h.atk = (h.combo === 3 ? .42 : .3) * .9 ** Math.min(6, g.buff.fast || 0); const t = live.filter(f => dist(f, h) < 3.6 + f.r).sort((a, b) => dist(a, h) - dist(b, h))[0]; if (t) h.dir = Math.atan2(t.x - h.x, t.z - h.z);
    const reach = h.combo === 3 ? 2.9 : 2.4; g.out.push({ e: 'swing', combo: h.combo }); if (t) { const d = dist(t, h) || 1, l = clamp(d - t.r - 1.3, 0, .9); h.x += (t.x - h.x) / d * l; h.z += (t.z - h.z) / d * l; }
    for (const f of live) { const d = dist(f, h); if (d > reach + f.r) continue; let a = Math.atan2(f.x - h.x, f.z - h.z) - h.dir; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (h.combo === 3 || a < 1.25 || d < f.r + .6) { strike(g, f, h.combo === 3 ? 1.5 : 1, h.combo === 3); if (mate(g) && (g.duo = Math.min(1, g.duo + .045)) >= 1 && h.combo === 3 && f.hp > 0) together(g, f); h.star = Math.min(1, h.star + .07 * (1 + Math.min(4, g.buff.star || 0) * .3) / (g.tower ? 1 + g.floor * .02 : 1)); } }
  }
  if (io.star && h.star >= 1 && g.p.vol !== 2) { const k = g.p.skill; h.star = 0; h.inv = Math.max(h.inv, .9); g.out.push({ e: 'star', x: h.x, z: h.z, k });
    if (k === 'nova') { for (const f of live) if (dist(f, h) < 7 + f.r && f.hp > 0) strike(g, f, 3.4 * stats(g.p).star); } else if (k === 'whirl') { h.whirl = 3; h.tick = 0; } else if (k === 'nap') { h.hp = Math.min(h.max, h.hp + h.max * .5); h.inv = 3; }
    else { g.rain = live.filter(f => dist(f, h) < 13).sort((a, b) => dist(a, h) - dist(b, h)).slice(0, 7).map((f, i) => ({ f, t: .35 + i * .14 })); if (g.rain.length === 1) for (let i = 1; i < 4; i++) g.rain.push({ f: g.rain[0].f, t: .35 + i * .2, k: .45 }); } }
  if (h.whirl > 0) { h.whirl -= dt; if ((h.tick -= dt) <= 0) { h.tick = .3; g.out.push({ e: 'swing', combo: 3 }); for (const f of live) if (dist(f, h) < 3.6 + f.r && f.hp > 0) strike(g, f, .62 * stats(g.p).star); } }
  if (g.rain) { for (const q of g.rain) if ((q.t -= dt) <= 0 && q.f.hp > 0) { g.out.push({ e: 'drop', x: q.f.x, z: q.f.z }); strike(g, q.f, 3.6 * (q.k ?? 1) * stats(g.p).star); } g.rain = g.rain.filter(q => q.t > 0); if (!g.rain.length) g.rain = null; }
  for (const f of g.foes) think(g, f, dt);
  g.foes = g.foes.filter(f => !(f.hp <= 0 && (f.boss || f.pet) && f.gone < 1e9 - 3));
  for (const k of g.marks) if ((k.t -= dt) <= 0) { g.out.push({ e: 'slam', x: k.x, z: k.z, r: k.r }); if (Math.hypot(k.x - h.x, k.z - h.z) < k.r + .25) hurtHero(g, k.atk, k); } g.marks = g.marks.filter(k => k.t > 0);
  g.drops = g.drops.filter(d => { d.t += dt; const l = dist(d, h); if (d.t < .45) { d.x += d.vx * dt; d.z += d.vz * dt; } else if (l < 4.5) { const v = Math.min(l, 13 * dt); d.x += (h.x - d.x) / (l || 1) * v; d.z += (h.z - d.z) / (l || 1) * v; } if (d.t > .45 && l < .8) { if (d.kind === 'candy') g.p.candy++; else h.hp = Math.min(h.max, h.hp + h.max * .25); g.out.push({ e: 'pick', kind: d.kind }); return false; } return d.stay || d.t < 40; });
  const q = g.free ? g.side : stepOf(g);
  if (q?.kind === 'find') { const i = g.finds.findIndex(f => dist(f, h) < 1.3); if (i >= 0) { g.finds.splice(i, 1); if (g.side) g.side.have++; else g.have++; g.out.push({ e: 'found' }); if (g.side ? g.side.have >= q.n : g.have >= q.n) g.side ? favorDone(g) : next(g); } }
  for (const c of g.w.chests) { const key = `${g.ch}-${c.id}`; if (!g.p.open[key] && dist(c, h) < 1.9) { g.p.open[key] = true; const list = ALL[g.ch - 1].prize, id = list[c.id - 1]; const n = 20 + part(g.ch) * 12; g.p.candy += n; if (g.p.vol === 2) for (const k of ['bomb', 'nectar']) stock(g.p, k); g.out.push({ e: 'chest', id: c.id, x: c.x, z: c.z, n }); if (id) { earn(g.p, id); g.out.push({ e: 'gear', id }); } } }
  // 말 걸기, 살펴보기, 가게
  g.near = null; if (g.tower) return; const say = (who, lines, after) => { g.talk = true; g.after = after; g.out.push({ e: 'talk', who, lines, after }); }, go = io.talk || io.hit;
  if (q?.kind === 'gate' && dist(g.gate, h) < 3.4) { g.near = 'gate'; if (go) open(g, q); return; }
  if ((q?.kind === 'look' || q?.kind === 'wake') && dist(g.look, h) < 2.6) { g.near = 'look'; if (go) say('hero', q.lines, 'next'); return; }
  if (atEnd(g, q) && dist(g.w.boss, h) < 3.4) { g.near = 'star'; if (go) say('star', q.lines, 'next'); return; }
  if (q?.kind === 'say' && dist(g.spot, h) < 4.6) return say('n', q.lines, 'next'); if (g.sneak || g.chase || g.wave?.n >= 0 || g.foes.some(f => f.boss && f.awake && f.hp > 0)) return;
  const who = Object.keys(g.w.pals).filter(k => dist(g.w.pals[k], h) < 2.7).sort((a, b) => (b === q?.who) - (a === q?.who) || dist(g.w.pals[a], h) - dist(g.w.pals[b], h))[0]; if (!who) return; g.near = who; if (!go) return;
  if (g.side?.kind === 'visit' && g.side.to === who) say(who, ['hero|편지야. 답장은 안 해도 된대.', `${who}|${NAMES[g.side.who]}에게서? 고마워, 모찌.`], 'visit');
  else if (q?.kind === 'talk' && q.who === who) say(who, q.lines, 'next'); else if (who === keeper(g)) say(who, [], 'shop');
  else if (g.free && !g.side && asker(g) === who) say(who, [`${who}|${ASK[who] ?? '부탁이 하나 있어. 들어줄래?'}`, 'hero|응. 다녀올게.'], 'favor'); else say(who, [`${who}|${ALL[g.ch - 1].chat[who]}`], 'chat');
}
function think(g, f, dt) {
  const h = g.hero; f.hurt = Math.max(0, f.hurt - dt); if (f.hp <= 0) { if ((f.gone -= dt) <= 0) { f.hp = f.max; f.x = f.hx; f.z = f.hz; f.st = 'idle'; f.awake = false; f.born = .5; g.out.push({ e: 'born', id: f.id }); } return; }
  slide(g, f, dt); if (asleep(f)) { f.run = 0; return; } f.t -= dt; const d = dist(f, h), town = !g.tower && (Math.hypot(h.x, h.z) < 9.5 || !f.pet && !f.wave && Object.values(g.w.pals).some(q => dist(q, h) < 3.6)), far = Math.hypot(f.x - f.hx, f.z - f.hz);
  if (f.boss) return boss(g, f, d, dt);
  if (!g.tower && f.awake && !f.wave && (far > 9 || town)) { f.awake = false; f.st = 'home'; } if (!f.awake && f.st !== 'home' && d < (g.tower ? 5.2 : 3.4) && !town) f.awake = true;
  const go = (x, z, v) => { const l = Math.hypot(x - f.x, z - f.z) || 1; f.x += (x - f.x) / l * v * dt; f.z += (z - f.z) / l * v * dt; f.dir = Math.atan2(x - f.x, z - f.z); f.run = 1; }; f.run = 0;
  if (f.st === 'home') { go(f.hx, f.hz, f.spd * 1.5); if (far < 1) f.st = 'idle'; return; }
  if (!f.awake) { if (f.t < 0) { f.t = 1.5 + g.rnd() * 3; const a = g.rnd() * 6.28; f.gx = f.hx + Math.cos(a) * 2.2; f.gz = f.hz + Math.sin(a) * 2.2; } if (f.gx !== undefined && Math.hypot(f.gx - f.x, f.gz - f.z) > .3) go(f.gx, f.gz, f.spd * .4); return; }
  if (f.st === 'leap') { f.x += f.vx * dt; f.z += f.vz * dt; f.run = 1; if (d < f.r + .75) hurtHero(g, f.atk, f); if (f.t < 0) { f.st = 'chase'; f.t = 1.1 + g.rnd() * .7; } return; }
  if (f.st === 'aim') { f.dir = Math.atan2(h.x - f.x, h.z - f.z); if (f.t < 0) { f.st = 'leap'; f.t = .34; f.vx = Math.sin(f.dir) * 8.5; f.vz = Math.cos(f.dir) * 8.5; } return; }
  const crowd = g.foes.filter(o => o !== f && (o.st === 'aim' || o.st === 'leap')).length; // 한꺼번에 덤비지 않는다
  if (d < 3 && f.t < 0 && crowd < 2 + (g.tower ? Math.floor(g.floor / 10) : 0)) { f.st = 'aim'; f.t = .62; g.out.push({ e: 'aim', id: f.id }); } else if (d > 1.9) go(h.x, h.z, f.spd);
  for (const o of g.foes) if (o !== f && o.hp > 0) { const l = dist(o, f); if (l < 1.5 && l > 0) { f.x += (f.x - o.x) / l * dt * 2; f.z += (f.z - o.z) / l * dt * 2; } }
}
function boss(g, f, d, dt) {
  const h = g.hero, hard = f.hp < f.max * .5; f.run = 0; if (!f.awake) { if (d < 11) { f.awake = true; f.st = 'chase'; f.t = 1.6; g.out.push({ e: 'boss', id: f.id }); } return; }
  const face = () => { f.dir = Math.atan2(h.x - f.x, h.z - f.z); }, mark = (x, z, r, t, k = 1) => g.marks.push({ x, z, r, t, max: t, atk: f.atk * k, id: ID++ });
  const ep = !g.tower;
  if (ep && !(f.air > .1) && d < f.r + .7) { const a = d > .05 ? Math.atan2(h.x - f.x, h.z - f.z) : 0, l = Math.min(f.r + .7 - d, 7 * dt); h.x += Math.sin(a) * l; h.z += Math.cos(a) * l; keep(g, h); } // 몸이 겹치지 않게 밀려난다
  if (ep) { const n = f.hp < f.max / 3 ? 2 : f.hp < f.max * 2 / 3 ? 1 : 0; if (n > (f.phase ?? 0)) { f.phase = n; f.st = 'rest'; f.t = 1.5; f.air = 0; f.low = false; g.marks = []; g.out.push({ e: 'bark', k: f.kind, n, id: f.id }); for (const s of [-1, 1]) g.drops.push({ kind: 'heart', x: f.x, z: f.z, vx: s * 6, vz: 5, t: 0, id: ID++ }); return; } }
  if (ep && f.st === 'chase' && Math.hypot(h.x - f.hx, h.z - f.hz) > 17) { const l = Math.hypot(f.hx - f.x, f.hz - f.z); if (l > .5) { f.dir = Math.atan2(f.hx - f.x, f.hz - f.z); f.x += (f.hx - f.x) / l * f.spd * 1.6 * dt; f.z += (f.hz - f.z) / l * f.spd * 1.6 * dt; f.run = 1; } f.t = Math.max(f.t, .8); return; } // 멀리 달아나면 제자리로 돌아가 기다린다
  if (f.st === 'pull') { if (d > f.r + 1) { h.x += (f.x - h.x) / d * 1.7 * dt; h.z += (f.z - h.z) / d * 1.7 * dt; } if (f.t < 0) { f.st = 'rest'; f.t = 1.7; } return; }
  if (f.st === 'cast') { face(); if (f.left > 0 && (f.beat -= dt) <= 0) { f.beat = .4; f.left--; mark(h.x, h.z, 1.55, .85); if (f.kind === 'hollow') mark(f.x * 2 - h.x, f.z * 2 - h.z, 1.55, .85); if (hard && f.left % 2) mark(h.x + (g.rnd() - .5) * 8, h.z + (g.rnd() - .5) * 8, 1.55, 1); } if (f.t < 0) { f.st = 'rest'; f.t = 2.8; } return; }
  if (f.st === 'wait') { face(); if ((f.beat -= dt) <= 0) { f.beat = hard ? .32 : .42; if (h.v > .15) mark(h.x, h.z, 1.7, .75, 1.1); else { const b = g.rnd() * 6.283, l = 3.1 + g.rnd() * 4; mark(h.x + Math.sin(b) * l, h.z + Math.cos(b) * l, 1.4, .8); } } if (f.t < 0) { f.st = 'rest'; f.t = 3.4; } return; }
  if (f.st === 'jump') { const k = dt / Math.max(dt, f.t + dt); f.x += (f.gx - f.x) * k; f.z += (f.gz - f.z) * k; f.air = Math.sin(Math.PI * clamp(1 - f.t / f.full, 0, 1)) * (f.low ? .12 : 1); if (f.t < 0) { f.air = 0; if (f.low && f.rolls > 0) { f.rolls--; face(); return special(f, h, hard, mark, g, true); } f.st = 'rest'; f.low = false; f.t = hard ? 1.2 : 1.9; } return; }
  if (f.st === 'rest') { if (f.t < 0) { f.st = 'chase'; f.t = hard ? .8 : 1.4; } return; }
  if (f.st === 'aim') { face(); if (f.t < 0) { f.st = 'rest'; f.t = hard ? 1.2 : 1.8; } return; }
  face(); if (d > 3.6) { f.x += Math.sin(f.dir) * f.spd * dt; f.z += Math.cos(f.dir) * f.spd * dt; f.run = 1; }
  if (g.p.vol === 2 && !g.tower && ['geumeum', 'hollow'].includes(f.kind) && hard && !f.cheered) { f.cheered = true; h.hp = Math.min(h.max, h.hp + h.max * .4); h.star = 1; g.out.push({ e: 'cheer', k: f.kind }); } // 갇혀 있던 치치가 응원한다
  if (f.t > 0) return; f.turn++; const two = g.p.vol === 2, k = ep ? [0, 1, 4, 2, 4][f.turn % 5] : two ? [0, 1, 2, 4][f.turn % 4] : f.turn % 3;
  if (k === 4) return special(f, h, hard, mark, g);
  if (k === 1) { f.st = 'jump'; f.t = f.full = 1.15; const l = Math.max(1, d - .5); f.gx = f.x + Math.sin(f.dir) * Math.min(l, 9); f.gz = f.z + Math.cos(f.dir) * Math.min(l, 9); if (ep) { const x = f.gx - f.hx, z = f.gz - f.hz, q = Math.min(1, 9 / (Math.hypot(x, z) || 1)); f.gx = f.hx + x * q; f.gz = f.hz + z * q; } mark(f.gx, f.gz, 3.4, 1.15, 1.3); }
  else if (k === 2) { f.st = 'aim'; f.t = 1.4; for (let i = 0; i < (hard ? 6 : 4); i++) mark(h.x + (i ? (g.rnd() - .5) * 9 : 0), h.z + (i ? (g.rnd() - .5) * 9 : 0), 1.7, 1.05 + i * .16); g.out.push({ e: 'roar', id: f.id }); }
  else { f.st = 'rest'; f.t = 1.2; if (g.foes.filter(o => o.pet && o.hp > 0).length < 3) for (let i = 0; i < 2; i++) { const o = foe(g, ALL[g.ch - 1].foes[i], f.x + (i ? 3 : -3), f.z + 2); o.pet = true; o.awake = true; o.hp = o.max *= .5; g.foes.push(o); g.out.push({ e: 'born', id: o.id }); } }
}
// 2편 대장마다 하나뿐인 기술. 빨간 동그라미의 모양이 저마다 달라 피하는 법도 다르다
function special(f, h, hard, mark, g, more) {
  if (f.kind === 'fakestar') { const K = ['cactking', 'snowking', 'clockowl', 'granny']; f.copy = ((f.copy ?? -1) + 1) % 4; f.kind = K[f.copy]; special(f, h, hard, mark, g, more); f.kind = 'fakestar'; return; } // 남의 기술을 하나씩 흉내 낸다. 피하는 법은 이미 배웠다
  const a = Math.atan2(h.x - f.x, h.z - f.z), at = (b, d, r, t, k) => mark(f.x + Math.sin(b) * d, f.z + Math.cos(b) * d, r, t, k); f.st = 'aim'; f.t = 1.7; g.out.push({ e: 'special', k: f.kind, id: f.id });
  if (f.kind === 'king') { f.st = 'pull'; f.t = 2; mark(f.x, f.z, hard ? 5.2 : 4.4, 2, 1.3); } // 숨을 들이마신다: 끌려가지 않게 멀리 달아난다
  if (f.kind === 'mushking') { const c = Math.cos(a), s = Math.sin(a); f.t = 2.9; for (let i = -4; i <= 4; i++) for (let j = 0; j < 5; j++) mark(f.x + s * (1 + j * 2.1) + c * i * 2.1, f.z + c * (1 + j * 2.1) - s * i * 2.1, 1.05, i % 2 ? hard ? 2 : 2.4 : 1.25); } // 하나, 둘: 줄을 맞춰 번갈아 밟는다. 밟고 지나간 줄로 옮겨 선다
  if (f.kind === 'snowking') { const o = Math.floor(g.rnd() * 9); f.t = 2.6; for (let i = 0; i < 9; i++) if (i !== o) mark(h.x + Math.sin(i * .698) * 3.5, h.z + Math.cos(i * .698) * 3.5, 1.3, 2.3); mark(h.x, h.z, 2.3, hard ? 1.4 : 1.7, 1.2); } // 얼음 울타리에 갇힌다: 하나뿐인 틈으로 빠져나간다
  if (f.kind === 'crabking') { const c = Math.cos(a), s = Math.sin(a), n = hard ? 2 : 1; f.t = 1.9 + n * 1.2; for (let w = 0; w < n; w++) { const o = Math.floor(g.rnd() * 3) - 1 + (w ? 1 : 0); for (let j = 0; j < 5; j++) for (let i = -4; i <= 4; i++) if (i !== o) mark(f.x + s * (1.5 + j * 2.5) + c * i * 2.5, f.z + c * (1.5 + j * 2.5) - s * i * 2.5, 1.3, 1.3 + j * .2 + w * 1.5); } } // 파도가 밀려온다: 한 줄만 비어 있다
  if (f.kind === 'storm') { f.st = 'cast'; f.left = hard ? 7 : 5; f.beat = 0; f.t = f.left * .4 + .9; } // 벼락이 발밑을 따라온다: 멈추지 말고 달린다
  if (f.kind === 'granny') { f.t = hard ? 3.6 : 2.4; const ring = (d, t) => { const n = Math.round(d * 2.5); for (let i = 0; i < n; i++) at(a + i * 6.283 / n, d, 1.25, t); }; ring(2.6, 1.1); ring(5.2, 1.65); ring(7.8, 2.2); if (hard) { ring(5.2, 2.75); ring(2.6, 3.3); } } // 별빛 고리가 퍼졌다가 돌아온다: 고리 사이로 옮겨 선다
  if (f.kind === 'pumpking') { for (let i = 0; i < 5; i++) at(a, 2 + i * 2.1, 1.5, .95 + i * .1); if (!more) f.rolls = !g.tower ? hard ? 2 : 1 : 0; f.st = 'jump'; f.t = f.full = 1.35; f.low = true; f.gx = f.x + Math.sin(a) * 9; f.gz = f.z + Math.cos(a) * 9; } // 한 줄로 굴러온다: 옆으로 비킨다. 연재에서는 벽에 튕긴 듯 다시 굴러온다
  if (f.kind === 'cactking') { for (let i = 0; i < 9; i++) at(a + i * .698, 4.6, 1.5, 1.25); if (hard) for (let i = 0; i < 12; i++) at(a + i * .5236, 7.8, 1.6, 1.8); } // 둥글게 가시: 바짝 붙거나 멀리 간다
  if (f.kind === 'golem') { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) at(a + i * 1.571, 3 + j * 2.6, 1.35, 1.2 + j * .1); if (hard) { f.t = 2.3; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) at(a + .785 + i * 1.571, 3 + j * 2.6, 1.35, 2 + j * .1); } } // 십자로 솟는 수정: 사이로 피한다
  if (f.kind === 'clockowl') { const n = hard ? 12 : 9; f.t = .9 + n * .17; for (let i = 0; i < n; i++) for (const d of [3.4, 6]) at(a + 1 + i * .5236, d, 1.45, .9 + i * .17); } // 시곗바늘이 한 바퀴 돈다: 지나간 자리로 돌아간다
  if (f.kind === 'anchor') { const n = hard ? 2 : 1; f.t = 3.1; for (let j = 0; j < n; j++) { const b = a + (j ? (g.rnd() < .5 ? .7 : -.7) : 0); for (let i = 0; i < 6; i++) { at(b, 2 + i * 1.9, 1.35, 1.05 + i * .1 + j * .3); at(b, 2 + i * 1.9, 1.35, 2.9 - i * .1 + j * .3); } } at(a, 11.5, 2.4, 1.6, 1.2); } // 닻이 날아갔다가 같은 길로 끌려온다: 비킨 자리로 돌아오지 않는다
  if (f.kind === 'octo') { const n = hard ? 2 : 1; f.t = 2.2 + n * 1.3; let sx = h.x, sz = h.z; for (let w = 0; w < n; w++) { let b, X, Z, i = 0; do { b = g.rnd() * 6.283; X = sx + Math.sin(b) * 3.3; Z = sz + Math.cos(b) * 3.3; } while (++i < 24 && (g.w.field(X, Z) < 2 || Math.hypot(X - f.x, Z - f.z) < f.r + 1.8)); sx = X; sz = Z; for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) { const p = sx + u * 2.3, q = sz + v * 2.3; if (Math.hypot(p - sx, q - sz) > 2.2) mark(p, q, 1.4, 1.9 + w * 1.5); } } } // 지우개가 온 바닥을 지운다: 남겨 둔 빈칸으로 들어간다
  if (f.kind === 'vault') { const n = hard ? 3 : 2, s0 = g.rnd() < .5 ? 1 : -1, c = Math.cos(a), s = Math.sin(a); f.t = 1.5 + n * 1.15; for (let w = 0; w < n; w++) for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const u = (i * 2.4 + 1.45) * s0 * (w % 2 ? -1 : 1), v = -1 + j * 2.4; mark(f.x + s * v + c * u, f.z + c * v - s * u, 1.4, 1.35 + w * 1.15); } } // 저울이 기운다: 왼쪽과 오른쪽이 번갈아 눌린다
  if (f.kind === 'queen') { f.t = hard ? 4 : 3; const x = h.x, z = h.z; for (let i = 0; i < 10; i++) mark(x + Math.sin(i * .6283) * 3.1, z + Math.cos(i * .6283) * 3.1, 1.15, 1.25); mark(x, z, 2, 2.35, 1.2); if (hard) for (let i = 0; i < 14; i++) mark(x + Math.sin(i * .4488) * 5, z + Math.cos(i * .4488) * 5, 1.15, 3.4); } // 자장가: 처음에는 가만히, 그다음에는 달아난다
  if (f.kind === 'hollow') { f.st = 'cast'; f.left = hard ? 8 : 6; f.beat = 0; f.t = f.left * .4 + .9; } // 모찌의 걸음을 거울처럼 따라 밟는다
  if (f.kind === 'stoneowl') { const x = h.x, z = h.z, n = hard ? 4 : 3; f.t = 1.4 + n * .6; for (let j = 0; j < n; j++) { const d = (n - 1 - j) * 2.35, m = d ? Math.round(d * 2.6) : 1; for (let i = 0; i < m; i++) mark(x + Math.sin(i * 6.283 / m) * d, z + Math.cos(i * 6.283 / m) * d, d ? 1.3 : 1.9, 1.2 + j * .62); } } // 침묵이 밖에서 안으로 조여 온다: 먼저 터진 바깥으로 빠져나간다
  if (f.kind === 'tidal') { const c = Math.cos(a), s = Math.sin(a), n = hard ? 2 : 1; f.st = 'pull'; f.t = 2.1 + n * 1.4; let o = 0; for (let w = 0; w < n; w++) { o = w ? o + (o > 0 ? -2 : 2) : Math.floor(g.rnd() * 3) - 1; for (let j = 0; j < 5; j++) for (let i = -4; i <= 4; i++) if (i !== o) mark(f.x + s * (12.5 - j * 2.4) + c * i * 2.4, f.z + c * (12.5 - j * 2.4) - s * i * 2.4, 1.3, 1.3 + j * .24 + w * 1.7); } } // 바다가 끌어당기며 등 뒤에서 물결이 닫힌다: 빈 물길에 서서 버틴다
  if (f.kind === 'lonestar') { f.t = 3.1; for (let u = -5; u <= 5; u++) for (let v = -5; v <= 5; v++) { const x = u * 2.25 + (v & 1) * 1.1, z = v * 2.05, l = Math.hypot(x, z); if (l > 5.2 && l < 12) mark(f.x + x, f.z + z, 1.45, 2.5, 1.1); } if (hard) { const s = g.rnd() < .5 ? 1 : -1; for (let i = 0; i < 4; i++) at(a + s * (.55 + i * .7), 3.6, 1.25, 2.1); } } // 혼자 다 막으려 한다: 달아나지 말고 별이 옆에 선다
  if (f.kind === 'firstmoon') { f.st = 'wait'; f.t = hard ? 3.6 : 3; f.beat = .9; } // 가지 말라고 한다: 움직이지 않고 기다려 준다
  if (f.kind === 'geumeum') { mark(h.x, h.z, 3.9, 1.6, 1.4); g.marks.at(-1).moon = true; if (hard) for (let i = 0; i < 6; i++) at(a + i * 1.047, 5.6, 1.4, 2.1); } // 까만 달이 떨어진다
}
// 자동 시험용 손님: skill 0이면 피하지 않고 달려들기만 한다
export function player(g, skill = .5) {
  const h = g.hero, io = { x: 0, z: 0, hit: false, star: h.star >= 1, talk: false }; if (g.p.vol === 2 && skill > 0) hint(g, io); const to = (x, z, s = 1) => { const l = Math.hypot(x - h.x, z - h.z) || 1; io.x = (x - h.x) / l * s; io.z = (z - h.z) / l * s; };
  if (g.sneak) { const s = g.sneak, l = dist(s, h) || 1, a = { x: h.x + (s.x - h.x) / l * 1.6, z: h.z + (s.z - h.z) / l * 1.6 }; if (skill > 0 && g.t % 24 < 18 /* 보초와 박자가 맞물려 끝없이 물러서지 않게 */ && s.guards.some(u => spies(u, a, SIGHT + .6) || spies(u, h, SIGHT + .4))) { if (s.guards.some(u => spies(u, h, SIGHT + .4))) to(h.x * 2 - s.x, h.z * 2 - s.z); return io; } to(s.x, s.z); return io; }
  const k = g.marks.find(k => Math.hypot(k.x - h.x, k.z - h.z) < k.r + .6 && k.t < .3 + skill * .8 && !g.chase?.flee);
  if (k && skill > 0 && !g.tower) { /* 가장 덜 위험한 쪽을 골라 비킨다 */ const risk = (x, z) => g.marks.reduce((a, k) => a + (Math.hypot(k.x - x, k.z - z) < k.r + .45 ? 1 / (.25 + k.t) : 0), 0); let best = [risk(h.x, h.z), 0, 0]; for (let i = 0; i < 16; i++) for (const d of [1.3, 2.6, 4.2, 6]) { const X = h.x + Math.sin(i * .3927) * d, Z = h.z + Math.cos(i * .3927) * d, v = risk(X, Z) + d * .04; if (v < best[0] - .02 && g.w.field(X, Z) > 1) best = [v, X, Z]; } if (best[1] || best[2]) to(best[1], best[2]); return io; }
  if (k && skill > 0) { to(k.x, k.z, -1); return io; }
  if (h.hp < h.max * .3 && skill > .3) { to(0, 2); return io; }
  if (h.hp < h.max * .5 && g.tower && skill > .3 && g.foes.some(f => f.st === 'aim' && dist(f, h) < 3)) { to(-h.x || 1, -h.z || 1); return io; }
  if (g.chase?.flee) { const e = g.chase.path.find((q, i) => i >= (g.chase.at ?? 0) && (dist(q, h) > 3 || (g.chase.at = i + 1, false))) ?? g.chase.end; to(e.x, e.z); return io; }
  const t = g.tower ? g.foes.find(f => f.hp > 0) : goal(g); if (!t) return io; const f = g.foes.filter(f => f.hp > 0 && f.awake).sort((a, b) => dist(a, h) - dist(b, h))[0];
  if (f && dist(f, h) < 4) { if (dist(f, h) > f.r + 1.7) to(f.x, f.z); io.hit = true; return io; }
  const wp = g.w.route, i = wp.reduce((b, p, i) => Math.hypot(p[0] - h.x, p[1] - h.z) < Math.hypot(wp[b][0] - h.x, wp[b][1] - h.z) ? i : b, 0), j = wp.reduce((b, p, i) => Math.hypot(p[0] - t.x, p[1] - t.z) < Math.hypot(wp[b][0] - t.x, wp[b][1] - t.z) ? i : b, 0);
  if (g.tower || dist(t, h) < 9 || i === j) to(t.x, t.z); else { const n = wp[i + Math.sign(j - i)]; to(n[0], n[1]); } io.talk = dist(t, h) < 2.6; return io;
}
