// 어드벤처 규칙: 능력치, 장비, 이야기, 싸움. 그리기와 완전히 나뉘어 있어 자동으로 시험할 수 있다
import { rng } from './puzzle.js';
export const STEP = 1 / 60;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const expNeed = n => Math.round(24 + (n - 1) * 20 + (n - 1) ** 2 * 5);
// 장비: 무기는 힘, 모자는 체력, 부적은 방어와 별 기운
export const GEAR = {
  stick: ['weapon', '새싹 막대', 1, 'stick'], candy: ['weapon', '빙글 막대사탕', 2, 'candy'], mush: ['weapon', '반짝 버섯 망치', 3, 'mush'], frost: ['weapon', '고드름 검', 4, 'frost'], star: ['weapon', '별빛 지팡이', 5, 'star'],
  leaf: ['charm', '네잎 부적', 1], shell: ['charm', '조개 부적', 2], moon: ['charm', '달조각 부적', 3], comet: ['charm', '꼬리별 부적', 4],
  knit: ['coat', '포근한 망토', 1], bark: ['coat', '나무결 망토', 2], fur: ['coat', '눈꽃 망토', 3], sky: ['coat', '밤하늘 망토', 4],
};
export const SLOTS = { weapon: '무기', coat: '망토', charm: '부적' };
export const upCost = lv => 20 + lv * 25; // 장비 강화 값(별사탕)
export const UP_MAX = 10;
export function stats(p) {
  const g = k => { const id = p.wear[k]; return id ? GEAR[id][2] * 2 + (p.up[id] || 0) : 0; };
  return { hp: 60 + p.lv * 14 + g('coat') * 12, atk: 7 + p.lv * 2.2 + g('weapon') * 3, def: p.lv * .5 + g('charm') * 1.3, star: 1 + g('charm') * .06 };
}
export const freshHero = () => ({ lv: 1, xp: 0, candy: 0, wear: { weapon: 'stick', coat: '', charm: '' }, own: ['stick'], up: {}, ch: 1, step: 0, done: {}, open: {}, pieces: 0, intro: false });

// 말썽꾸러기들: [이름, 체력, 힘, 빠르기, 크기, 경험치]
export const FOES = {
  jelly: ['초록 젤리', 24, 7, 2.1, .8, 6], chest: ['밤송이', 34, 10, 2.7, .7, 9], mush: ['버섯 병정', 46, 12, 2.2, .8, 12], jelly2: ['보라 젤리', 60, 14, 2.5, .8, 14], puff: ['꼬마 먹구름', 70, 16, 3, .8, 18],
  snowman: ['심술 눈사람', 95, 19, 2.3, .8, 23], jelly3: ['얼음 젤리', 85, 18, 2.7, .8, 21], crab: ['노을 게', 125, 23, 3, .9, 29], jelly4: ['귤 젤리', 115, 21, 2.8, .8, 26], jelly5: ['별밤 젤리', 150, 26, 3, .8, 34],
  king: ['왕젤리', 300, 13, 2.3, 2, 70, 'boss'], mushking: ['버섯 대왕', 720, 19, 2.4, 2, 140, 'boss'], snowking: ['눈사람 대왕', 1250, 25, 2.5, 2, 220, 'boss'], crabking: ['노을 게 대왕', 1900, 31, 2.9, 2.2, 320, 'boss'], storm: ['먹구름 대장', 2900, 37, 3, 2.2, 500, 'boss'],
};
const C = { cat: '치치', berry: '딸기', frog: '개굴이', owl: '부엉 할머니', star: '별이', hero: '모찌' };
export const NAMES = C;
// 이야기. 줄 앞의 이름이 말하는 친구. kind: talk 이야기 / beat 혼내기 / find 줍기 / boss 대장
export const CHAPTERS = [
  { name: '햇살 초원', mood: 'meadow', foes: ['jelly', 'chest'], elder: 'cat', prize: ['candy', 'knit'], steps: [
    { kind: 'talk', who: 'cat', text: '치치에게 가기', lines: ['cat|모찌! 큰일이야. 어젯밤 별나무가 와장창 깨졌어!', 'cat|별빛이 사라지자 순하던 젤리들이 말썽을 부리기 시작했어.', 'hero|모찌! (걱정 마, 내가 도와줄게!)', 'cat|고마워! 먼저 길을 막은 초록 젤리들을 살살 혼내 줘.'] },
    { kind: 'beat', foe: 'jelly', n: 5, text: '초록 젤리 혼내 주기' },
    { kind: 'talk', who: 'berry', text: '딸기에게 가기', lines: ['berry|우와, 모찌 정말 용감하다!', 'berry|나는 별나무 씨앗을 줍다가 밤송이에게 쫓겨서 다 흘렸어…', 'berry|풀밭에서 반짝이는 씨앗 5개만 찾아 줄래?'] },
    { kind: 'find', n: 5, text: '반짝이는 씨앗 찾기' },
    { kind: 'beat', foe: 'chest', n: 6, text: '따끔한 밤송이 혼내 주기' },
    { kind: 'talk', who: 'owl', text: '부엉 할머니에게 가기', lines: ['owl|왔구나, 작은 별지기야. 깨진 별나무는 다섯 조각이 되어 흩어졌단다.', 'owl|첫 조각은 저 언덕 위, 왕젤리가 꿀꺽 삼켜 버렸지.', 'owl|이 망토를 두르렴. 땅에 빨간 동그라미가 보이면 얼른 피하는 거야!'], gift: 'knit' },
    { kind: 'boss', foe: 'king', text: '왕젤리에게서 별 조각 되찾기' },
    { kind: 'talk', who: 'star', text: '별 조각 만나기', lines: ['star|고마워, 모찌! 나는 별나무의 첫 번째 조각이야.', 'star|나머지 조각은 속삭임 숲 너머에 있어. 나도 함께 갈게!', 'hero|모찌! (모두 찾아 줄게!)'] }] },
  { name: '속삭임 숲', mood: 'forest', foes: ['mush', 'jelly2'], elder: 'frog', prize: ['mush', 'leaf'], steps: [
    { kind: 'talk', who: 'frog', text: '개굴이에게 가기', lines: ['frog|쉿! 이 숲에서는 나무들이 서로 속삭여.', 'frog|그런데 버섯 병정들이 쿵쿵 행진해서 아무도 잠을 못 자.', 'frog|조금만 조용히 시켜 줄래? 개굴.'] },
    { kind: 'beat', foe: 'mush', n: 8, text: '버섯 병정 조용히 시키기' },
    { kind: 'find', n: 6, text: '흩어진 반딧불 모으기' },
    { kind: 'talk', who: 'berry', text: '딸기에게 가기', lines: ['berry|모찌! 네가 걱정돼서 따라왔어.', 'berry|반딧불이 길을 밝혀 주네. 이 네잎 부적을 받아. 행운이 올 거야!', 'berry|보라 젤리들이 다리를 막고 있으니 조심해.'], gift: 'leaf' },
    { kind: 'beat', foe: 'jelly2', n: 9, text: '보라 젤리 혼내 주기' },
    { kind: 'talk', who: 'owl', text: '부엉 할머니에게 가기', lines: ['owl|버섯 대왕은 외로워서 병정을 자꾸 만드는 거란다.', 'owl|힘으로 이긴 뒤에는, 꼭 안아 주렴.'] },
    { kind: 'boss', foe: 'mushking', text: '버섯 대왕 만나기' },
    { kind: 'talk', who: 'star', text: '별 조각 만나기', lines: ['star|두 번째 조각도 돌아왔어! 숲이 다시 자장가를 불러.', 'star|버섯 대왕도 이제 친구가 많아졌대.', 'star|다음은 하얀 눈꽃 산이야. 단단히 두르고 가자!'] }] },
  { name: '눈꽃 산', mood: 'snow', foes: ['snowman', 'jelly3'], elder: 'cat', prize: ['frost', 'fur', 'shell'], steps: [
    { kind: 'talk', who: 'cat', text: '치치에게 가기', lines: ['cat|에취! 여긴 너무 추워, 모찌.', 'cat|눈사람들이 난로에 넣을 장작을 다 숨겨 버렸어.'] },
    { kind: 'find', n: 6, text: '숨겨진 장작 찾기' },
    { kind: 'beat', foe: 'snowman', n: 10, text: '심술 눈사람 혼내 주기' },
    { kind: 'talk', who: 'frog', text: '개굴이에게 가기', lines: ['frog|개… 굴… 꽁꽁 얼 뻔했어. 고마워!', 'frog|이 눈꽃 망토는 아주 따뜻해. 네가 입어.'], gift: 'fur' },
    { kind: 'beat', foe: 'jelly3', n: 12, text: '얼음 젤리 녹이기' },
    { kind: 'talk', who: 'owl', text: '부엉 할머니에게 가기', lines: ['owl|눈사람 대왕은 봄이 오면 자기가 사라질까 봐 겁이 났단다.', 'owl|별빛이 있으면 녹지 않는다고 알려 주렴.'] },
    { kind: 'boss', foe: 'snowking', text: '눈사람 대왕 만나기' },
    { kind: 'talk', who: 'star', text: '별 조각 만나기', lines: ['star|세 번째 조각이야! 눈사람 대왕이 웃는 거 봤어?', 'star|저 멀리 노을이 지는 바닷가가 보여. 가 보자!'] }] },
  { name: '노을 바닷가', mood: 'sunset', foes: ['crab', 'jelly4'], elder: 'berry', prize: ['shell', 'bark', 'moon'], steps: [
    { kind: 'talk', who: 'berry', text: '딸기에게 가기', lines: ['berry|여기는 하루 종일 노을이 져. 예쁘지?', 'berry|그런데 별 조각이 떨어진 뒤로 밤이 오지 않아서 모두 졸려.'] },
    { kind: 'beat', foe: 'crab', n: 12, text: '노을 게 혼내 주기' },
    { kind: 'find', n: 7, text: '노래하는 조개 줍기' },
    { kind: 'talk', who: 'cat', text: '치치에게 가기', lines: ['cat|조개들이 노래하네! 달조각도 하나 섞여 있었어.', 'cat|이건 네가 가져. 먹구름 대장의 냄새가 가까워지고 있어…'], gift: 'moon' },
    { kind: 'beat', foe: 'jelly4', n: 14, text: '귤 젤리 혼내 주기' },
    { kind: 'boss', foe: 'crabking', text: '노을 게 대왕 만나기' },
    { kind: 'talk', who: 'star', text: '별 조각 만나기', lines: ['star|네 번째 조각! 이제 하나만 남았어.', 'star|마지막 조각은 별나무의 뿌리, 별빛 정원에 있어.', 'hero|모찌! (끝까지 함께야!)'] }] },
  { name: '별빛 정원', mood: 'night', foes: ['puff', 'jelly5'], elder: 'owl', prize: ['star', 'sky', 'comet'], steps: [
    { kind: 'talk', who: 'owl', text: '부엉 할머니에게 가기', lines: ['owl|여기가 별나무가 서 있던 곳이란다.', 'owl|먹구름 대장은 별빛이 눈부셔서 나무를 깨뜨렸지. 사실은 별과 놀고 싶었는데 말이야.'] },
    { kind: 'beat', foe: 'puff', n: 14, text: '꼬마 먹구름 달래기' },
    { kind: 'find', n: 8, text: '별가루 모으기' },
    { kind: 'talk', who: 'frog', text: '개굴이에게 가기', lines: ['frog|우리가 모은 별가루로 망토를 짰어. 밤하늘처럼 반짝이지?', 'frog|모두 너를 응원해, 모찌!'], gift: 'sky' },
    { kind: 'beat', foe: 'jelly5', n: 16, text: '별밤 젤리 혼내 주기' },
    { kind: 'boss', foe: 'storm', text: '먹구름 대장과 마지막 승부' },
    { kind: 'talk', who: 'star', text: '별나무 되살리기', lines: ['star|다섯 조각이 모두 모였어! 별나무가 다시 빛나!', 'star|먹구름 대장도 이제 별 옆에서 솜사탕처럼 웃고 있어.', 'hero|모찌~! (모두 고마워!)', 'star|네가 이 섬의 진짜 별이야, 모찌.'] }] },
];
// 섬 모양: 남쪽 마을에서 북쪽 대장 언덕까지 길을 따라 이어진다
export function world(ch) {
  const r = rng(ch * 977 + 5), blobs = [[0, 0, 12]], route = [[0, 7], [0, 0]]; let x = 0, z = 0;
  for (let i = 0; i < 4; i++) { x += (i % 2 ? -1 : 1) * (ch % 2 ? 1 : -1) * (4 + r() * 4); z -= 16 + r() * 3; blobs.push([x, z, 9.5 + r() * 2.5]); route.push([x * .75, z + 5], [x, z]); }
  x *= .5; z -= 21; blobs.push([x, z, 13]); route.push([x, z + 9], [x, z]);
  const boss = { x, z }, field = (a, b) => { let s = 0; for (const [u, v, q] of blobs) s += Math.exp((q - Math.hypot(a - u, b - v)) * .55); return Math.log(s) / .55; };
  const open = i => blobs[i], homes = [[-6.3, -3.2, .75], [6.4, -2.4, -.75], [-6.6, 4.2, 1.2]], pals = { cat: { x: -2.6, z: -2.2 }, berry: { x: 3, z: -4.4 }, frog: { x: 4, z: 2.4 }, owl: { x: -3.6, z: 3 } };
  const chests = [1, 2, 3, 4].map(i => { const [a, b, q] = open(i), s = r() < .5 ? -1 : 1; return { x: a + s * q * .72, z: b + (r() - .5) * 5, id: i }; });
  const walls = homes.map(([a, b]) => ({ x: a, z: b, r: 1.9 })); chests.forEach(c => walls.push({ x: c.x, z: c.z, r: .7 }));
  return { ch, blobs, route, boss, field, homes, pals, chests, walls };
}
const roomFor = (g, k) => { const [x, z, q] = g.w.blobs[1 + k % 4]; for (let i = 0; i < 20; i++) { const a = g.rnd() * 6.28, d = Math.sqrt(g.rnd()) * q * .75, p = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; if (g.w.field(p.x, p.z) > 2 && !g.w.walls.some(w => dist(w, p) < w.r + 1)) return p; } return { x, z }; };
export const stepOf = g => CHAPTERS[g.ch - 1].steps[g.p.step];
let ID = 1;
function foe(g, kind, x, z) { const [, life, power, spd, r, xp, boss] = FOES[kind], hard = 1 + (g.ch - 1) * .4, hp = life * hard * (boss ? 1.6 : 1), atk = power * (1 + (g.ch - 1) * .22), m = 1 + (g.again ? .8 : 0); return { id: ID++, kind, x, z, hx: x, hz: z, dir: g.rnd() * 6, hp: hp * m, max: hp * m, atk: atk * m, spd, r, xp, boss: !!boss, st: 'idle', t: g.rnd() * 2, hurt: 0, kx: 0, kz: 0, turn: 0 }; }
export function newQuest(p, ch = p.ch, rnd = Math.random) {
  const s = stats(p), g = { p, ch, rnd, w: world(ch), again: ch < p.ch || p.done[ch], t: 0, out: [], foes: [], drops: [], finds: [], marks: [], zoneT: 0, hero: { x: 0, z: 5, dir: Math.PI, hp: s.hp, max: s.hp, atk: 0, combo: 0, comboT: 0, inv: 0, star: 0, v: 0, r: .6, kx: 0, kz: 0 }, have: 0, talk: false };
  if (g.again && ch !== p.ch) g.free = true; // 지난 지역은 자유롭게 놀며 레벨을 올린다
  CHAPTERS[ch - 1].foes.forEach((k, j) => { for (let i = 0; i < 7; i++) { const q = roomFor(g, i + j * 2 + (j ? 2 : 0)); g.foes.push(foe(g, k, q.x, q.z)); } });
  enter(g); return g;
}
function enter(g) {
  g.have = 0; g.finds = []; if (g.free) return; const q = stepOf(g); if (!q) return;
  if (q.kind === 'find') for (let i = 0; i < q.n + 2; i++) g.finds.push({ ...roomFor(g, i), id: ID++ });
  if (q.kind === 'boss') g.foes.push(foe(g, q.foe, g.w.boss.x, g.w.boss.z));
  if (q.kind === 'beat' && g.foes.filter(f => f.kind === q.foe).length < q.n) for (let i = 0; i < q.n; i++) { const r = roomFor(g, i); g.foes.push(foe(g, q.foe, r.x, r.z)); }
}
// 지금 가야 할 곳. 화면의 화살표가 이쪽을 가리킨다
export function goal(g) {
  if (g.free) return null; const q = stepOf(g); if (!q) return null; const near = l => l.slice().sort((a, b) => dist(a, g.hero) - dist(b, g.hero))[0] ?? null;
  if (q.kind === 'talk') return q.who === 'star' ? g.w.boss : g.w.pals[q.who]; if (q.kind === 'find') return near(g.finds); return near(g.foes.filter(f => f.kind === q.foe && f.hp > 0));
}
function gain(g, n) { const p = g.p; p.xp += n; while (p.xp >= expNeed(p.lv)) { p.xp -= expNeed(p.lv); p.lv++; const s = stats(p); g.hero.max = s.hp; g.hero.hp = s.hp; g.out.push({ e: 'level', lv: p.lv }); } }
export function earn(p, id) { if (p.own.includes(id)) { p.candy += 40; return false; } p.own.push(id); const [slot, , rank] = GEAR[id], now = p.wear[slot]; if (!now || GEAR[now][2] < rank) p.wear[slot] = id; return true; }
// 이야기를 다 들으면 다음 일로 넘어간다
export function next(g) {
  const q = stepOf(g), p = g.p; if (!q || g.free) return; g.talk = false;
  if (q.gift) { earn(p, q.gift); g.out.push({ e: 'gear', id: q.gift }); }
  gain(g, 12 + g.ch * 10 + p.step * 2); p.candy += 10 + g.ch * 5; p.step++; g.out.push({ e: 'step' });
  if (p.step >= CHAPTERS[g.ch - 1].steps.length) { p.done[g.ch] = true; p.pieces = Math.max(p.pieces, g.ch); g.out.push({ e: 'chapter', ch: g.ch }); if (g.ch < CHAPTERS.length) { p.ch = g.ch + 1; p.step = 0; } g.free = true; return; }
  enter(g);
}
function strike(g, f, power, stop = true) {
  const n = Math.max(1, Math.round(stats(g.p).atk * power * (.9 + g.rnd() * .2))), big = g.rnd() < .12, dmg = big ? Math.round(n * 1.6) : n; f.hp -= dmg; f.hurt = .22; f.awake = true; const d = dist(f, g.hero) || 1; if (!f.boss) { f.kx = (f.x - g.hero.x) / d * (stop ? 8 : 2); f.kz = (f.z - g.hero.z) / d * (stop ? 8 : 2); if (stop && f.st === 'aim') { f.st = 'chase'; f.t = .5; } }
  g.out.push({ e: 'hit', id: f.id, x: f.x, z: f.z, n: dmg, big, h: f.boss ? 4 : 1.8 });
  if (f.hp > 0) return; f.gone = f.boss ? 1e9 : 11; const c = f.boss ? 14 : 1 + (g.rnd() < .5); for (let i = 0; i < c; i++) g.drops.push({ kind: 'candy', x: f.x, z: f.z, vx: (g.rnd() - .5) * 7, vz: (g.rnd() - .5) * 7, t: 0, id: ID++ });
  if (g.rnd() < .22) g.drops.push({ kind: 'heart', x: f.x, z: f.z, vx: 1, vz: -1, t: 0, id: ID++ }); g.out.push({ e: 'pop', id: f.id, x: f.x, z: f.z, boss: f.boss, kind: f.kind }); gain(g, f.xp);
  const q = g.free ? null : stepOf(g); if (q && q.foe === f.kind) { g.have++; g.out.push({ e: 'count' }); if (q.kind === 'boss') { g.foes = g.foes.filter(o => o === f || !o.pet); next(g); } else if (g.have >= q.n) next(g); }
}
function hurtHero(g, n, from) { const h = g.hero; if (h.inv > 0 || h.hp <= 0) return; const d = Math.max(1, Math.round(n * 40 / (40 + stats(g.p).def * 4))), l = dist(h, from) || 1; h.hp -= d; h.inv = 1; h.kx = (h.x - from.x) / l * 9; h.kz = (h.z - from.z) / l * 9; g.out.push({ e: 'ouch', n: d, x: h.x, z: h.z }); if (h.hp <= 0) { h.hp = 0; g.out.push({ e: 'faint' }); h.down = 2.2; } }
const slide = (g, o, dt) => { o.x += o.kx * dt; o.z += o.kz * dt; const k = Math.exp(-7 * dt); o.kx *= k; o.kz *= k; keep(g, o); };
// 섬 밖으로 나가거나 집을 뚫지 않게 한다
function keep(g, o) { for (const w of g.w.walls) { const d = Math.hypot(o.x - w.x, o.z - w.z), m = w.r + o.r * .7; if (d < m && d > 0) { o.x = w.x + (o.x - w.x) / d * m; o.z = w.z + (o.z - w.z) / d * m; } } for (let i = 0; i < 4; i++) { const f = g.w.field(o.x, o.z); if (f > .9) break; const e = .1, a = (g.w.field(o.x + e, o.z) - f) / e, b = (g.w.field(o.x, o.z + e) - f) / e, l = a * a + b * b || 1; o.x += a * (.92 - f) / l; o.z += b * (.92 - f) / l; } }
// io: { x, z: 방향(-1~1), hit: 공격 누름, star: 별 기술, talk: 말 걸기 }
export function step(g, io, dt = STEP) {
  const h = g.hero; g.t += dt; if (g.talk) return;
  if (h.down > 0) { if ((h.down -= dt) <= 0) { h.x = 0; h.z = 5; h.hp = h.max; h.inv = 2; g.marks = []; g.foes.forEach(f => { f.st = 'idle'; f.awake = false; f.x = f.hx; f.z = f.hz; if (f.boss && f.hp > 0) f.hp = f.max; }); g.out.push({ e: 'wake' }); } return; }
  h.inv = Math.max(0, h.inv - dt); h.atk = Math.max(0, h.atk - dt); if ((h.comboT -= dt) <= 0) h.combo = 0;
  const m = Math.min(1, Math.hypot(io.x, io.z)), slow = h.atk > .12 ? .35 : 1; h.v += (m * slow - h.v) * Math.min(1, dt * 12);
  if (m > .1) { const a = Math.atan2(io.x, io.z); let d = a - h.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); h.dir += d * Math.min(1, dt * 14); h.x += io.x * 6.4 * slow * dt; h.z += io.z * 6.4 * slow * dt; }
  slide(g, h, dt);
  if (g.w.field(h.x, h.z) && Math.hypot(h.x, h.z) < 9 && h.hp < h.max) h.hp = Math.min(h.max, h.hp + h.max * .08 * dt); // 마을에서는 쉬면서 낫는다
  const live = g.foes.filter(f => f.hp > 0);
  if (io.hit && h.atk <= 0) {
    h.combo = h.combo % 3 + 1; h.comboT = .8; h.atk = h.combo === 3 ? .42 : .3; const t = live.filter(f => dist(f, h) < 3.6 + f.r).sort((a, b) => dist(a, h) - dist(b, h))[0]; if (t) h.dir = Math.atan2(t.x - h.x, t.z - h.z);
    const reach = h.combo === 3 ? 2.9 : 2.4; g.out.push({ e: 'swing', combo: h.combo }); if (t) { const d = dist(t, h) || 1, l = clamp(d - t.r - 1.3, 0, .9); h.x += (t.x - h.x) / d * l; h.z += (t.z - h.z) / d * l; }
    for (const f of live) { const d = dist(f, h); if (d > reach + f.r) continue; let a = Math.atan2(f.x - h.x, f.z - h.z) - h.dir; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (h.combo === 3 || a < 1.25 || d < f.r + .6) { strike(g, f, h.combo === 3 ? 1.5 : 1, h.combo === 3); h.star = Math.min(1, h.star + .07); } }
  }
  if (io.star && h.star >= 1) { h.star = 0; h.inv = Math.max(h.inv, .9); g.out.push({ e: 'star', x: h.x, z: h.z }); for (const f of live) if (dist(f, h) < 7 + f.r && f.hp > 0) strike(g, f, 3.4 * stats(g.p).star); }
  for (const f of g.foes) think(g, f, dt);
  g.foes = g.foes.filter(f => !(f.hp <= 0 && (f.boss || f.pet) && f.gone < 1e9 - 3));
  for (const k of g.marks) if ((k.t -= dt) <= 0) { g.out.push({ e: 'slam', x: k.x, z: k.z, r: k.r }); if (Math.hypot(k.x - h.x, k.z - h.z) < k.r + .25) hurtHero(g, k.atk, k); } g.marks = g.marks.filter(k => k.t > 0);
  g.drops = g.drops.filter(d => { d.t += dt; const l = dist(d, h); if (d.t < .45) { d.x += d.vx * dt; d.z += d.vz * dt; } else if (l < 4.5) { const v = Math.min(l, 13 * dt); d.x += (h.x - d.x) / (l || 1) * v; d.z += (h.z - d.z) / (l || 1) * v; } if (d.t > .45 && l < .8) { if (d.kind === 'candy') g.p.candy++; else h.hp = Math.min(h.max, h.hp + h.max * .25); g.out.push({ e: 'pick', kind: d.kind }); return false; } return d.t < 40; });
  const q = g.free ? null : stepOf(g);
  if (q?.kind === 'find') { const i = g.finds.findIndex(f => dist(f, h) < 1.3); if (i >= 0) { g.finds.splice(i, 1); g.have++; g.out.push({ e: 'found' }); if (g.have >= q.n) next(g); } }
  for (const c of g.w.chests) { const key = `${g.ch}-${c.id}`; if (!g.p.open[key] && dist(c, h) < 1.9) { g.p.open[key] = true; const list = CHAPTERS[g.ch - 1].prize, id = list[c.id - 1]; const n = 20 + g.ch * 12; g.p.candy += n; g.out.push({ e: 'chest', id: c.id, x: c.x, z: c.z, n }); if (id) { earn(g.p, id); g.out.push({ e: 'gear', id }); } } }
  g.near = null; if (q?.kind === 'talk') { const a = goal(g); if (dist(a, h) < 2.7) { g.near = q.who; if (io.talk || io.hit) { g.talk = true; g.out.push({ e: 'talk', who: q.who, lines: q.lines }); } } }
}
function think(g, f, dt) {
  const h = g.hero; f.hurt = Math.max(0, f.hurt - dt); if (f.hp <= 0) { if ((f.gone -= dt) <= 0) { f.hp = f.max; f.x = f.hx; f.z = f.hz; f.st = 'idle'; f.awake = false; f.born = .5; g.out.push({ e: 'born', id: f.id }); } return; }
  slide(g, f, dt); f.t -= dt; const d = dist(f, h), town = Math.hypot(h.x, h.z) < 9.5, far = Math.hypot(f.x - f.hx, f.z - f.hz);
  if (f.boss) return boss(g, f, d, dt);
  if (f.awake && (far > 15 || town)) { f.awake = false; f.st = 'home'; } if (!f.awake && f.st !== 'home' && d < 5.2 && !town) f.awake = true;
  const go = (x, z, v) => { const l = Math.hypot(x - f.x, z - f.z) || 1; f.x += (x - f.x) / l * v * dt; f.z += (z - f.z) / l * v * dt; f.dir = Math.atan2(x - f.x, z - f.z); f.run = 1; }; f.run = 0;
  if (f.st === 'home') { go(f.hx, f.hz, f.spd * 1.5); if (far < 1) f.st = 'idle'; return; }
  if (!f.awake) { if (f.t < 0) { f.t = 1.5 + g.rnd() * 3; const a = g.rnd() * 6.28; f.gx = f.hx + Math.cos(a) * 2.2; f.gz = f.hz + Math.sin(a) * 2.2; } if (f.gx !== undefined && Math.hypot(f.gx - f.x, f.gz - f.z) > .3) go(f.gx, f.gz, f.spd * .4); return; }
  if (f.st === 'leap') { f.x += f.vx * dt; f.z += f.vz * dt; f.run = 1; if (d < f.r + .75) hurtHero(g, f.atk, f); if (f.t < 0) { f.st = 'chase'; f.t = 1.1 + g.rnd() * .7; } return; }
  if (f.st === 'aim') { f.dir = Math.atan2(h.x - f.x, h.z - f.z); if (f.t < 0) { f.st = 'leap'; f.t = .34; f.vx = Math.sin(f.dir) * 8.5; f.vz = Math.cos(f.dir) * 8.5; } return; }
  const crowd = g.foes.filter(o => o !== f && (o.st === 'aim' || o.st === 'leap')).length; // 한꺼번에 덤비지 않는다
  if (d < 3 && f.t < 0 && crowd < 2) { f.st = 'aim'; f.t = .62; g.out.push({ e: 'aim', id: f.id }); } else if (d > 1.9) go(h.x, h.z, f.spd);
  for (const o of g.foes) if (o !== f && o.hp > 0) { const l = dist(o, f); if (l < 1.5 && l > 0) { f.x += (f.x - o.x) / l * dt * 2; f.z += (f.z - o.z) / l * dt * 2; } }
}
function boss(g, f, d, dt) {
  const h = g.hero, hard = f.hp < f.max * .5; f.run = 0; if (!f.awake) { if (d < 11) { f.awake = true; f.st = 'chase'; f.t = 1.6; g.out.push({ e: 'boss', id: f.id }); } return; }
  const face = () => { f.dir = Math.atan2(h.x - f.x, h.z - f.z); }, mark = (x, z, r, t, k = 1) => g.marks.push({ x, z, r, t, max: t, atk: f.atk * k, id: ID++ });
  if (f.st === 'jump') { const k = dt / Math.max(dt, f.t + dt); f.x += (f.gx - f.x) * k; f.z += (f.gz - f.z) * k; f.air = Math.sin(Math.PI * clamp(1 - f.t / f.full, 0, 1)); if (f.t < 0) { f.st = 'rest'; f.air = 0; f.t = hard ? 1.2 : 1.9; } return; }
  if (f.st === 'rest') { if (f.t < 0) { f.st = 'chase'; f.t = hard ? .8 : 1.4; } return; }
  if (f.st === 'aim') { face(); if (f.t < 0) { f.st = 'rest'; f.t = hard ? 1.2 : 1.8; } return; }
  face(); if (d > 3.6) { f.x += Math.sin(f.dir) * f.spd * dt; f.z += Math.cos(f.dir) * f.spd * dt; f.run = 1; }
  if (f.t > 0) return; f.turn++; const k = f.turn % 3;
  if (k === 1) { f.st = 'jump'; f.t = f.full = 1.15; const l = Math.max(1, d - .5); f.gx = f.x + Math.sin(f.dir) * Math.min(l, 9); f.gz = f.z + Math.cos(f.dir) * Math.min(l, 9); mark(f.gx, f.gz, 3.4, 1.15, 1.3); }
  else if (k === 2) { f.st = 'aim'; f.t = 1.4; for (let i = 0; i < (hard ? 6 : 4); i++) mark(h.x + (i ? (g.rnd() - .5) * 9 : 0), h.z + (i ? (g.rnd() - .5) * 9 : 0), 1.7, 1.05 + i * .16); g.out.push({ e: 'roar', id: f.id }); }
  else { f.st = 'rest'; f.t = 1.2; if (g.foes.filter(o => o.pet && o.hp > 0).length < 3) for (let i = 0; i < 2; i++) { const o = foe(g, CHAPTERS[g.ch - 1].foes[i], f.x + (i ? 3 : -3), f.z + 2); o.pet = true; o.awake = true; o.hp = o.max *= .5; g.foes.push(o); g.out.push({ e: 'born', id: o.id }); } }
}
// 자동 시험용 손님: skill 0이면 피하지 않고 달려들기만 한다
export function player(g, skill = .5) {
  const h = g.hero, io = { x: 0, z: 0, hit: false, star: h.star >= 1, talk: false }, to = (x, z, s = 1) => { const l = Math.hypot(x - h.x, z - h.z) || 1; io.x = (x - h.x) / l * s; io.z = (z - h.z) / l * s; };
  const k = g.marks.find(k => Math.hypot(k.x - h.x, k.z - h.z) < k.r + .6 && k.t < .3 + skill * .8); if (k && skill > 0) { to(k.x, k.z, -1); return io; }
  if (h.hp < h.max * .3 && skill > .3) { to(0, 2); return io; }
  const t = goal(g); if (!t) return io; const f = g.foes.filter(f => f.hp > 0 && f.awake).sort((a, b) => dist(a, h) - dist(b, h))[0];
  if (f && dist(f, h) < 4) { if (dist(f, h) > f.r + 1.7) to(f.x, f.z); io.hit = true; return io; }
  const wp = g.w.route, i = wp.reduce((b, p, i) => Math.hypot(p[0] - h.x, p[1] - h.z) < Math.hypot(wp[b][0] - h.x, wp[b][1] - h.z) ? i : b, 0), j = wp.reduce((b, p, i) => Math.hypot(p[0] - t.x, p[1] - t.z) < Math.hypot(wp[b][0] - t.x, wp[b][1] - t.z) ? i : b, 0);
  if (dist(t, h) < 9 || i === j) to(t.x, t.z); else { const n = wp[i + Math.sign(j - i)]; to(n[0], n[1]); } io.talk = true; io.hit = !!t.hp && dist(t, h) < 3.5 + (t.r || 0); return io;
}
