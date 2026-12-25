// 파티 미니게임 규칙 (화면과 무관). 세상 크기는 가로 100, 세로 150.
// 입력 io: { x: 손가락 가로 위치 또는 null, down: 누르고 있는가, taps: [[x, y]...] }
// 상대 셋은 목표 점수까지 시간에 맞춰 올라간다. g.fx에 쌓인 일은 화면이 소리와 조각으로 바꾼다.
export const LEVELS = 10, STEP = 1 / 60;
const RIVALS = [[1, 3, 5], [4, 9, 6], [3, 4, 2], [5, 1, 9], [6, 8, 3]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 단계가 오를수록 상대가 잘한다: 가장 잘하는 상대의 실력 .4 → .85
const skills = L => [.4, .28, .16].map((v, i) => v + (L - 1) * [.05, .045, .04][i]);
const fx = (g, kind, x, y, text = '') => g.fx.push({ kind, x, y, text });
const add = (g, n, x, y) => { g.score = Math.max(0, g.score + n); fx(g, n > 0 ? 'good' : 'bad', x, y, n > 0 ? `+${n}` : `${n}`); };
// 시간에 따라 점수가 오르는 상대
const pace = (g, full) => g.rivals.forEach(r => { r.score = Math.floor(r.skill * full * Math.min(1, g.t / g.time) * r.luck); });

export const MINIS = {
  catch: {
    name: '쿠키 받기', how: '좌우로 끌어서 쿠키를 받아요. 매운 고추는 피해요!', time: 30,
    init(g) { g.x = 50; g.things = []; g.next = .4; g.gap = .85 - g.L * .035; g.fall = 40 + g.L * 4; g.stun = 0; },
    step(g, io, dt) {
      g.stun = Math.max(0, g.stun - dt); if (io.x !== null && !g.stun) g.x += clamp(io.x - g.x, -190 * dt, 190 * dt); g.x = clamp(g.x, 9, 91);
      if ((g.next -= dt) <= 0 && g.t < g.time - 1.5) { g.next = g.gap; const q = g.rnd(); g.things.push({ x: 10 + g.rnd() * 80, y: -8, type: g.L > 1 && q < .14 + g.L * .012 ? 'chili' : q > .92 ? 'gold' : 'cookie' }); }
      g.things = g.things.filter(o => { o.y += g.fall * dt; if (o.y > 116 && o.y < 132 && Math.abs(o.x - g.x) < 13) { if (o.type === 'chili') { add(g, -2, o.x, 112); g.stun = .5; } else add(g, o.type === 'gold' ? 3 : 1, o.x, 112); return false; } return o.y < 160; });
      pace(g, (g.time / g.gap) * .95);
    },
    bot: (g, k) => { const o = g.things.filter(o => o.type !== 'chili' && o.y < 116).sort((a, b) => b.y - a.y)[0]; return { x: o ? o.x + (g.rnd() - .5) * 30 * (1 - k) : null, taps: [] }; },
  },
  mole: {
    name: '까꿍 친구', how: '얼굴을 내민 친구를 눌러요. 밤송이는 따가우니 누르지 마요!', time: 30,
    at: i => [20 + (i % 3) * 30, 48 + Math.floor(i / 3) * 34],
    init(g) { g.holes = Array(9).fill(null); g.next = .4; g.gap = .82 - g.L * .035; g.stay = 1.6 - g.L * .075; },
    step(g, io, dt) {
      if ((g.next -= dt) <= 0) { g.next = g.gap; const free = g.holes.flatMap((h, i) => h ? [] : [i]); if (free.length) { const q = g.rnd(); g.holes[free[Math.floor(g.rnd() * free.length)]] = { t: 0, type: g.L > 1 && q < .12 + g.L * .015 ? 'hog' : q > .92 ? 'gold' : 'pal', who: 1 + Math.floor(g.rnd() * 9) }; } }
      for (const [x, y] of io.taps) for (let i = 0; i < 9; i++) { const [a, b] = this.at(i), h = g.holes[i]; if (h && !h.hit && Math.abs(x - a) < 15 && Math.abs(y - b) < 17) { h.hit = .25; add(g, h.type === 'hog' ? -2 : h.type === 'gold' ? 3 : 1, a, b - 10); } }
      g.holes = g.holes.map(h => { if (!h) return null; h.t += dt; if (h.hit && (h.hit -= dt) <= 0) return null; return h.t > g.stay ? null : h; });
      pace(g, (g.time / g.gap) * .95);
    },
    bot(g, k) { const i = g.holes.findIndex(h => h && !h.hit && h.type !== 'hog' && h.t > (.9 - k * .6) * g.stay * .6); return { x: null, taps: i >= 0 && g.rnd() < .25 ? [this.at(i)] : [] }; },
  },
  rope: {
    name: '구름 줄넘기', how: '줄이 발밑에 올 때 눌러서 폴짝! 점점 빨라져요.', time: 40,
    init(g) { g.phase = -.5; g.air = 0; g.lives = 3; g.turn = 1.9 - g.L * .05; g.rivals.forEach(r => { r.out = false; r.air = 0; r.limit = Math.round((8 + r.skill * 28) * r.luck); }); },
    step(g, io, dt) {
      g.air = Math.max(0, g.air - dt); if (io.taps.length && !g.air) { g.air = .56; fx(g, 'hop', 50, 100); }
      g.rivals.forEach(r => { r.air = Math.max(0, r.air - dt); if (!r.out && !r.air && g.phase > .84 && g.phase + .02 < 1) r.air = .56; });
      const period = Math.max(.72, g.turn - g.t * (.018 + g.L * .0012)), was = g.phase; g.phase += dt / period;
      if (g.phase >= 1) { g.phase -= 1; if (was < 1) { if (g.air > .03 && g.air < .54) { g.score++; fx(g, 'tick', 50, 118); } else { g.lives--; fx(g, 'bad', 50, 105, '앗!'); }
        g.rivals.forEach(r => { if (r.out) return; if (r.score >= r.limit) { r.out = true; fx(g, 'out', 0, 0); } else r.score++; }); if (!g.lives) g.over = true; } }
      if (g.rivals.every(r => r.out && r.score < g.score)) g.over = true; // 끝까지 남으면 승리
    },
    bot: (g, k) => ({ x: null, taps: g.phase > .8 + (g.rnd() - .5) * .22 * (1 - k) && !g.air ? [[50, 50]] : [] }),
  },
  stack: {
    name: '떡 쌓기', how: '떡이 가운데 왔을 때 눌러서 반듯하게 쌓아요.', time: 40,
    init(g) { g.blocks = [{ x: 50, w: 46 }]; g.dir = 1; g.now = { x: 8, w: 46 }; g.v = 34 + g.L * 3.2; g.cuts = []; },
    step(g, io, dt) {
      const n = g.now, v = g.v + g.score * 1.5; n.x += g.dir * v * dt; if (n.x > 92) { n.x = 92; g.dir = -1; } if (n.x < 8) { n.x = 8; g.dir = 1; }
      if (io.taps.length) {
        const top = g.blocks.at(-1), off = n.x - top.x, perfect = Math.abs(off) < 2.6, w = perfect ? top.w : top.w - Math.abs(off);
        if (w < 3) { fx(g, 'bad', n.x, 60, '와르르!'); g.t = g.time; pace(g, 24); g.over = true; return; /* 상대는 남은 시간을 마저 쌓는다 */ }
        const x = perfect ? top.x : top.x + off / 2; g.blocks.push({ x, w }); g.score++;
        if (!perfect) g.cuts.push({ x: off > 0 ? x + w / 2 + Math.abs(off) / 2 : x - w / 2 - Math.abs(off) / 2, w: Math.abs(off), t: 0 });
        fx(g, perfect ? 'smash' : 'good', x, 60, perfect ? '딱 맞았어요!' : ''); if (perfect) g.blocks.at(-1).w = Math.min(46, w + 1.5);
        g.dir = g.score % 2 ? -1 : 1; g.now = { x: g.dir > 0 ? 8 : 92, w: g.blocks.at(-1).w };
      }
      g.cuts = g.cuts.filter(c => (c.t += dt) < .8); pace(g, 24);
    },
    bot: (g, k) => ({ x: null, taps: Math.abs(g.now.x - g.blocks.at(-1).x) < 1.2 + (1 - k) * 5 * g.rnd() ? [[50, 50]] : [] }),
  },
  ice: {
    name: '얼음 와장창', how: '빠르게 눌러서 얼음을 깨요! 빨갛게 뜨거울 땐 멈춰요.', time: 20,
    init(g) { g.max = 5; g.hp = 5; g.who = 3; g.hot = 0; g.calm = 3.2; g.warn = 0; g.stun = 0; },
    step(g, io, dt) {
      g.stun = Math.max(0, g.stun - dt);
      if (g.hot > 0) { if ((g.hot -= dt) <= 0) g.calm = 2.2 + g.rnd() * 2.6 - g.L * .1; } else if (g.L > 1 && (g.calm -= dt) <= 0) { g.hot = .8 + g.L * .04; g.calm = 9; g.grace = .32 - g.L * .012; }
      if (g.hot > 0) g.grace -= dt;
      for (const [x, y] of io.taps) {
        if (g.stun) continue;
        if (g.hot > 0) { if (g.grace < 0) { g.stun = .8; add(g, -1, 50, 60); } continue; }
        g.hp--; fx(g, 'crack', x, y);
        if (g.hp <= 0) { g.score++; fx(g, 'smash', 50, 80, '와장창!'); g.max = 5 + Math.floor(g.score / 3); g.hp = g.max; g.who = 1 + Math.floor(g.rnd() * 9); }
      }
      pace(g, 11.5);
    },
    bot: (g, k) => ({ x: null, taps: g.hot <= 0 && g.rnd() < (3.2 + k * 3) / 60 ? [[50, 80]] : [] }),
  },
  freeze: {
    name: '고양이가 본다', how: '누르고 있으면 달려요. 고양이가 돌아보면 바로 손을 떼요!', time: 45,
    init(g) { g.cat = 'away'; g.wait = 2; g.pos = 0; g.shame = 0; g.rivals.forEach(r => { r.pos = 0; r.shame = 0; r.v = 3.6 + r.skill * 8 * r.luck; }); },
    step(g, io, dt) {
      if ((g.wait -= dt) <= 0) { if (g.cat === 'away') { g.cat = 'turn'; g.wait = .75 - g.L * .035; fx(g, 'warn', 50, 20); } else if (g.cat === 'turn') { g.cat = 'look'; g.wait = .9 + g.rnd() * .7; g.grace = .14; } else { g.cat = 'away'; g.wait = 1.3 + g.rnd() * 2.2; } }
      if (g.cat === 'look') g.grace -= dt;
      g.shame = Math.max(0, g.shame - dt); g.run = !!io.down && !g.shame;
      if (g.run) { if (g.cat === 'look' && g.grace < 0) { g.pos = Math.max(0, g.pos - 14); g.shame = 1; fx(g, 'bad', 20, 120, '들켰다!'); } else g.pos += 9 * dt; }
      g.rivals.forEach(r => { r.shame = Math.max(0, r.shame - dt); r.run = g.cat === 'away' && !r.shame && r.pos < 100; if (r.run) r.pos = Math.min(100, r.pos + r.v * dt); if (r.pos >= 100 && !r.end) r.end = g.t; r.score = r.end ? Math.round(200 - r.end) : Math.floor(r.pos); });
      if (g.pos >= 100) { g.pos = 100; g.score = Math.round(200 - g.t); g.over = true; } else g.score = Math.floor(g.pos);
    },
    show: v => v > 100 ? '도착' : `${v}`,
    bot: (g, k) => ({ x: null, taps: [], down: g.cat === 'away' || (g.cat === 'turn' && g.wait > .1 + (1 - k) * .4 - (g.rnd() < .01 * (1 - k) ? 1 : 0)) }),
  },
  pop: {
    name: '풍선 팡팡', how: '위에 보이는 친구와 똑같은 풍선만 눌러서 터뜨려요!', time: 30,
    init(g) { g.things = []; g.next = .2; g.gap = .62 - g.L * .022; g.rise = 24 + g.L * 2.6; g.pals = [1, 5, 3, 7]; g.want = g.pals[0]; g.turn = 8; },
    step(g, io, dt) {
      if ((g.turn -= dt) <= 0) { g.turn = 8 - g.L * .25; g.want = g.pals[(g.pals.indexOf(g.want) + 1 + Math.floor(g.rnd() * 3)) % 4]; fx(g, 'warn', 50, 30, '바뀌었어요!'); }
      if ((g.next -= dt) <= 0) { g.next = g.gap; const q = g.rnd(); g.lane = ((g.lane ?? 0) + 1 + Math.floor(g.rnd() * 3)) % 4; g.things.push({ x: 15 + g.lane * 23 + g.rnd() * 4, y: 160, who: q > .95 ? 0 : g.rnd() < .5 ? g.want : g.pals[Math.floor(g.rnd() * 4)] }); }
      for (const [x, y] of io.taps) { const o = g.things.filter(o => Math.hypot(o.x - x, (o.y - y) * .85) < 13).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!o) continue; o.pop = true; const ok = !o.who || o.who === g.want; add(g, !o.who ? 3 : ok ? 1 : -1, o.x, o.y); }
      g.things = g.things.filter(o => !o.pop && (o.y -= g.rise * dt) > 18); pace(g, g.time / g.gap * .52);
    },
    bot(g, k) { const o = g.things.find(o => (!o.who || o.who === g.want) && o.y < 135); return { x: null, taps: o && g.rnd() < .03 + k * .07 ? [[o.x, o.y]] : [] }; },
  },
  echo: {
    name: '따라 해 봐', how: '친구들이 반짝이는 순서를 잘 보고, 똑같이 눌러요.', time: 45,
    at: i => [28 + (i % 2) * 44, 66 + Math.floor(i / 2) * 40],
    init(g) { g.len = g.L > 5 ? 3 : 2; g.beat = .62 - g.L * .027; this.deal(g); },
    deal(g) { g.seq = Array.from({ length: g.len }, () => Math.floor(g.rnd() * 4)); g.mode = 'show'; g.clock = -.6; g.at = 0; g.lit = -1; g.last = -1; },
    step(g, io, dt) {
      g.glow = Math.max(0, (g.glow || 0) - dt);
      if (g.mode === 'show') { g.clock += dt; const i = Math.floor(g.clock / g.beat); g.lit = i >= 0 && i < g.len && g.clock % g.beat < g.beat * .72 ? g.seq[i] : -1; if (i >= 0 && i < g.len && i !== g.last) { g.last = i; fx(g, 'tick', ...this.at(g.seq[i])); } if (i >= g.len) { g.mode = 'copy'; g.lit = -1; } }
      else if (g.mode === 'rest') { if ((g.clock -= dt) <= 0) this.deal(g); }
      else for (const [x, y] of io.taps) { const i = [0, 1, 2, 3].find(i => { const [a, b] = this.at(i); return Math.abs(a - x) < 21 && Math.abs(b - y) < 19; }); if (i === undefined || g.mode !== 'copy') continue; g.tap = i; g.glow = .2; const [a, b] = this.at(i);
        if (i !== g.seq[g.at]) { fx(g, 'bad', a, b, '앗, 다시!'); g.len = Math.max(2, g.len - 1); g.mode = 'rest'; g.clock = .7; } else { add(g, 1, a, b - 12); if (++g.at >= g.len) { fx(g, 'smash', 50, 86, '참 잘했어요!'); g.len = Math.min(8, g.len + 1); g.mode = 'rest'; g.clock = .5; } } }
      pace(g, 34);
    },
    bot(g, k) { const i = g.rnd() < .12 * (1 - k) ? Math.floor(g.rnd() * 4) : g.seq[g.at]; return { x: null, taps: g.mode === 'copy' && g.rnd() < .03 + k * .04 ? [this.at(i)] : [] }; },
  },
  claw: {
    name: '구름 뽑기', how: '집게가 인형 위에 왔을 때 눌러요. 밤송이는 따가워요!', time: 35,
    init(g) { g.x = 50; g.dir = 1; g.y = 0; g.mode = 'move'; g.v = 30 + g.L * 2.5; g.belt = 7 + g.L * 1.7; g.reach = 9.6 - g.L * .28; g.row = 0; g.things = []; for (let i = 0; i < 7; i++) this.toy(g, i * 23); },
    toy(g, x) { const q = g.rnd(); g.things.push({ x, type: g.L > 1 && q < .1 + g.L * .014 ? 'hog' : q > .9 ? 'gold' : 'pal', who: 1 + Math.floor(g.rnd() * 9) }); },
    step(g, io, dt) {
      g.things.forEach(o => { if (o !== g.got) o.x -= g.belt * dt; }); g.things = g.things.filter(o => o.x > -14 || o === g.got); const far = Math.max(...g.things.filter(o => o !== g.got).map(o => o.x)); if (far < 124) this.toy(g, far + 23);
      if (g.mode === 'move') { g.x += g.dir * g.v * dt; if (g.x > 88) { g.x = 88; g.dir = -1; } if (g.x < 12) { g.x = 12; g.dir = 1; } if (io.taps.length) { g.mode = 'down'; fx(g, 'hop', g.x, 40); } }
      else if (g.mode === 'down') { if ((g.y += dt / .38) >= 1) { g.y = 1; g.mode = 'up'; g.got = g.things.find(o => Math.abs(o.x - g.x) < g.reach) ?? null; if (!g.got) fx(g, 'crack', g.x, 108, '아깝다!'); } }
      else { if ((g.y -= dt / .45) <= 0) { g.y = 0; g.mode = 'move'; const o = g.got; g.got = null; if (o) { g.things = g.things.filter(q => q !== o); add(g, o.type === 'hog' ? -2 : o.type === 'gold' ? 3 : 1, g.x, 42); } } else if (g.got) g.got.x = g.x; }
      pace(g, 26);
    },
    bot: (g, k) => ({ x: null, taps: g.mode === 'move' && g.things.some(o => o.type !== 'hog' && Math.abs(o.x - g.belt * .38 - g.x) < 3 + (1 - k) * 8 * g.rnd()) && g.rnd() < .1 + k * .3 ? [[50, 50]] : [] }),
  },
  fly: {
    name: '둥실둥실 풍선', how: '누르면 떠오르고 떼면 내려와요. 별은 모으고 먹구름은 피해요!', time: 35,
    init(g) { g.y = 75; g.v = 0; g.things = []; g.next = .3; g.run = 34 + g.L * 3; g.wave = g.rnd() * 6; g.n = 0; g.safe = 0; },
    step(g, io, dt) {
      g.up = !!io.down; g.v = clamp(g.v + (io.down ? -130 : 130) * dt, -50, 50); g.y += g.v * dt; if (g.y < 22) { g.y = 22; g.v = 0; } if (g.y > 132) { g.y = 132; g.v = 0; } g.safe = Math.max(0, g.safe - dt);
      if ((g.next -= dt) <= 0 && g.t < g.time - 2) { g.next = 15 / g.run; g.wave += .24 + g.L * .008; const y = 74 + Math.sin(g.wave) * (22 + g.L * .8); g.n++; g.things.push({ x: 112, y, type: g.n % 14 === 0 ? 'gold' : 'star' }); if (g.n % Math.max(4, 9 - Math.floor(g.L * .5)) === 0) g.things.push({ x: 112, y: y > 74 ? y - 40 : y + 40, type: 'storm' }); }
      g.things = g.things.filter(o => { o.x -= g.run * dt; const d = Math.hypot(o.x - 27, o.y - g.y); if (o.type === 'storm') { if (d < 15 && !g.safe) { g.safe = 1.2; add(g, -2, 27, g.y - 14); } } else if (d < 13) { add(g, o.type === 'gold' ? 3 : 1, o.x, o.y); return false; } return o.x > -20; });
      pace(g, g.time * g.run / 15 * .88);
    },
    bot(g, k) { const o = g.things.find(o => o.type !== 'storm' && o.x > 27 + k * 6); return { x: null, taps: [], down: !!o && g.y + g.v * (.15 + k * .1) > o.y + (g.rnd() - .5) * 30 * (1 - k) }; },
  },
  sort: {
    name: '간식 배달', how: '간식을 좋아하는 친구 쪽을 눌러요. 왼쪽일까, 오른쪽일까?', time: 25,
    init(g) { g.side = [0, 1]; g.kinds = g.L > 3 ? 4 : 2; g.line = []; for (let i = 0; i < 5; i++) this.snack(g); g.stun = 0; g.fly = []; g.swap = 7; },
    snack(g) { g.line.push(Math.floor(g.rnd() * g.kinds)); }, // 짝수는 고양이, 홀수는 토끼 간식
    step(g, io, dt) {
      g.stun = Math.max(0, g.stun - dt); g.slide = Math.max(0, (g.slide || 0) - dt * 7); g.fly = g.fly.filter(o => (o.t += dt * 4) < 1);
      if (g.L > 5 && (g.swap -= dt) <= 0) { g.swap = 7.5 - g.L * .25; g.side.reverse(); g.stun = .55; fx(g, 'warn', 50, 40, '자리 바꿈!'); }
      for (const [x] of io.taps) { if (g.stun) continue; const i = x < 50 ? 0 : 1, k = g.line.shift(), ok = g.side[i] === k % 2; this.snack(g); g.slide = 1; g.fly.push({ k, i, t: 0 }); add(g, ok ? 1 : -1, i ? 80 : 20, 62); if (!ok) g.stun = .55; }
      pace(g, 38);
    },
    bot(g, k) { const i = g.side.indexOf(g.line[0] % 2); return { x: null, taps: !g.stun && g.rnd() < .022 + k * .014 ? [[(g.rnd() < .08 * (1 - k) ? 1 - i : i) ? 80 : 20, 80]] : [] }; },
  },
  cups: {
    name: '어느 컵일까', how: '쿠키가 들어간 컵을 눈으로 따라가다가, 멈추면 눌러요!', time: 45,
    init(g) { g.n = g.L > 5 ? 4 : 3; g.round = 0; this.deal(g); },
    x: (g, i) => 50 + (i - (g.n - 1) / 2) * (g.n > 3 ? 24 : 30),
    deal(g) { g.pos = Array.from({ length: g.n }, (_, i) => i); g.cookie = Math.floor(g.rnd() * g.n); g.mode = 'show'; g.clock = 1; g.left = 2 + Math.ceil(g.L / 2) + Math.min(4, Math.floor(g.round / 2)); g.beat = .5 - g.L * .026; g.move = null; g.pick = -1; g.round++; },
    step(g, io, dt) { // pos[컵] = 자리
      if (g.mode === 'show') { if ((g.clock -= dt) <= 0) g.mode = 'mix'; }
      else if (g.mode === 'mix') { if (!g.move) { if (!g.left--) { g.mode = 'pick'; fx(g, 'warn', 50, 60, '어디 있을까?'); } else { const a = Math.floor(g.rnd() * g.n), b = (a + 1 + Math.floor(g.rnd() * (g.n - 1))) % g.n; g.move = { a, b, t: 0 }; } } else if ((g.move.t += dt / g.beat) >= 1) { const { a, b } = g.move; [g.pos[a], g.pos[b]] = [g.pos[b], g.pos[a]]; g.move = null; } }
      else if (g.mode === 'pick') { const p = io.taps[0]; if (p) { const i = g.pos.findIndex(s => Math.abs(this.x(g, s) - p[0]) < (g.n > 3 ? 12 : 15)); if (i >= 0) { g.pick = i; g.mode = 'open'; g.clock = .9; const x = this.x(g, g.pos[i]); if (i === g.cookie) add(g, 1, x, 78); else fx(g, 'bad', x, 78, '여긴 없네!'); } } }
      else if ((g.clock -= dt) <= 0) this.deal(g);
      pace(g, g.time / (2.7 + (3 + g.L / 2) * (.5 - g.L * .026)));
    },
    bot(g, k) { const i = g.rnd() < .7 + k * .3 ? g.cookie : Math.floor(g.rnd() * g.n); return { x: null, taps: g.mode === 'pick' && g.rnd() < .04 ? [[this.x(g, g.pos[i]), 90]] : [] }; },
  },
};
export function newMini(id, L, rnd = Math.random) {
  const m = MINIS[id], who = RIVALS[(L + Object.keys(MINIS).indexOf(id)) % RIVALS.length], sk = skills(L);
  const g = { id, L, rnd, t: 0, time: m.time, score: 0, over: false, fx: [], rivals: who.map((w, i) => ({ who: w, score: 0, skill: sk[i], luck: .92 + rnd() * .16 })) };
  m.init(g); return g;
}
export function stepMini(g, io, dt = STEP) { if (g.over) return; g.t += dt; MINIS[g.id].step(g, io, dt); if (g.t >= g.time) g.over = true; }
// 같은 점수면 모찌가 앞선다
export const miniOrder = g => [{ who: 0, score: g.score }, ...g.rivals].sort((a, b) => b.score - a.score || a.who - b.who);
export const miniPlace = g => miniOrder(g).findIndex(r => r.who === 0) + 1;
export const miniPay = L => ({ xp: 20 + L * 6, coins: 10 + L * 3 });
