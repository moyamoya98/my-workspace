// 파일 없이 그때그때 만드는 효과음
let ctx = null, out0 = null, room = null;
// 모든 소리가 지나는 길: 너무 커지지 않게 누르고, 방처럼 살짝 울리게 한다
function bus() {
  if (out0?.context === ctx) return out0; const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(ctx.destination); out0 = ctx.createGain(); out0.gain.value = 3; out0.connect(cp);
  const n = Math.floor(ctx.sampleRate * .9), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  room = ctx.createConvolver(); room.buffer = b; const w = ctx.createGain(); w.gain.value = .16; out0.connect(room); room.connect(w); w.connect(cp); return out0;
}
export const sound = { mute: false };
function tone(f, at, len, type = 'sine', vol = .12, to = f) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(bus()); o.start(t); o.stop(t + len + .02);
}
// 바삭한 조각 소리: 짧은 잡음 알갱이를 여러 번. hz가 높을수록 유리처럼 들린다
function crunch(hz = 1500, k = 5, vol = .5) {
  for (let i = 0; i < k; i++) { const t = ctx.currentTime + i * .028 + Math.random() * .014, n = Math.floor(ctx.sampleRate * .05), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let j = 0; j < n; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / n) ** 4;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = hz * (.7 + Math.random() * .9); f.Q.value = 1.1; g.gain.value = vol * (1 - i / k * .6); s.connect(f).connect(g).connect(bus()); s.start(t); }
}
const bell = (f, at, vol = .09) => { tone(f, at, .5, 'sine', vol); tone(f * 2.76, at, .16, 'sine', vol * .3); };
const PLAY = {
  tap: () => tone(620, 0, .07, 'sine', .11, 760),
  good: k => { const u = 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, k)] / 12); tone(520 * u, 0, .13, 'sine', .15, 880 * u); }, // 연속으로 맞힐수록 높은 소리
  bad: () => tone(240, 0, .22, 'triangle', .16, 150),
  crack: () => { crunch(4200, 3, .4); bell(1568 + Math.random() * 500, .01, .06); },
  smash: k => { crunch(1500, 7, .7); tone(150, 0, .16, 'triangle', .16, 70); const u = 2 ** (Math.min(6, k) / 6); [784, 988, 1319].forEach((f, i) => bell(f * u, .05 + i * .06, .08)); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .22, 'triangle', .15)),
  swing: () => tone(420, 0, .1, 'sine', .07, 900),
  thud: () => { crunch(); tone(180, 0, .12, 'triangle', .2, 90); },
  slam: () => { crunch(); tone(110, 0, .35, 'triangle', .28, 45); },
  star: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, i * .05, .35, 'triangle', .1)),
  talk: () => tone(560 + Math.random() * 240, 0, .05, 'triangle', .06),
  fire: () => { crunch(500, 9, .6); tone(140, 0, .5, 'sawtooth', .05, 420); tone(90, 0, .4, 'triangle', .2, 200); },
  bolt: () => { crunch(5200, 6, .55); tone(1900, 0, .16, 'square', .05, 260); tone(2600, .07, .12, 'square', .035, 500); },
  frost: () => { [2093, 2637, 3136, 3951].forEach((f, i) => bell(f, i * .05, .05)); crunch(6200, 8, .25); },
  wind: () => { tone(260, 0, .9, 'sine', .12, 760); tone(390, .1, .8, 'sine', .07, 980); crunch(900, 12, .16); },
  moon: () => { [523, 659, 988, 1319].forEach((f, i) => bell(f, i * .09, .09)); tone(900, .1, .7, 'sine', .08, 160); },
  morph: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { bell(f, i * .055, .09); tone(f / 2, i * .055, .3, 'triangle', .08); }); tone(180, 0, .7, 'sine', .14, 900); },
  buy: () => [784, 1175].forEach((f, i) => tone(f, i * .1, .2)),
};
// 배경 음악: 짧은 화음 진행 위에 오르골 소리를 얹는다
const TUNE = {
  home: { bpm: 84, chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], tune: [12, 0, 16, 19, 0, 16, 14, 0, 12, 0, 9, 12, 0, 16, 0, 14, 12, 0, 9, 7, 0, 9, 12, 0, 14, 0, 16, 14, 0, 11, 0, 0], key: 60 },
  tale: { bpm: 66, chords: [[0, 7, 12, 16], [9, 12, 16, 21], [2, 9, 14, 17], [7, 11, 14, 19]], tune: [19, 0, 0, 16, 0, 0, 12, 0, 14, 0, 0, 16, 0, 0, 0, 0, 17, 0, 0, 14, 0, 0, 9, 0, 11, 0, 0, 14, 0, 0, 0, 0], key: 58 },
  field: { bpm: 104, chords: [[0, 4, 7, 12], [5, 9, 12, 17], [2, 5, 9, 14], [7, 11, 14, 17]], tune: [12, 0, 14, 16, 0, 19, 0, 16, 17, 0, 16, 14, 0, 12, 0, 0, 9, 0, 12, 14, 0, 17, 0, 14, 16, 0, 14, 11, 0, 7, 0, 0], key: 62 },
  puzzle: { bpm: 76, chords: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], tune: [16, 0, 0, 14, 0, 11, 0, 0, 12, 0, 0, 9, 0, 0, 0, 0, 14, 0, 0, 12, 0, 9, 0, 0, 11, 0, 14, 0, 0, 0, 0, 0], key: 60 },
  race: { bpm: 132, chords: [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 17]], tune: [12, 0, 16, 19, 0, 19, 16, 0, 14, 0, 19, 23, 0, 19, 0, 0, 12, 0, 16, 21, 0, 21, 19, 16, 17, 0, 21, 24, 0, 21, 19, 0], key: 60 },
  party: { bpm: 122, chords: [[0, 4, 7, 12], [9, 12, 16, 21], [5, 9, 12, 17], [7, 11, 14, 19]], tune: [12, 0, 12, 16, 0, 19, 0, 0, 21, 0, 19, 16, 0, 12, 0, 0, 17, 0, 17, 21, 0, 24, 0, 21, 19, 0, 0, 23, 21, 0, 19, 0], key: 60 },
  boss: { bpm: 138, chords: [[0, 3, 7, 12], [8, 12, 15, 20], [5, 8, 12, 17], [7, 11, 14, 19]], tune: [12, 12, 0, 15, 14, 0, 12, 0, 8, 0, 12, 0, 15, 14, 12, 0, 17, 0, 15, 14, 0, 12, 14, 0, 11, 0, 14, 0, 19, 0, 14, 0], key: 57 },
};
let song = '', timer = 0, at = 0, beat = 0, out = null;
export function music(name = '') {
  if (name === song && (timer || !name)) return; song = name; clearInterval(timer); timer = 0; if (out) { const o = out; try { o.gain.setTargetAtTime(0, ctx.currentTime, .25); } catch { /* 이미 멈춤 */ } setTimeout(() => o.disconnect(), 1500); out = null; }
  if (!name || sound.mute) return; try { ctx ??= new AudioContext(); } catch { return; }
  const q = TUNE[name], len = 30 / q.bpm; out = ctx.createGain(); out.gain.value = .5; out.connect(bus()); beat = 0; at = 0;
  const note = (n, t, d, vol, type) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((n - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (type === 'sine' ? .08 : .008)); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); };
  timer = setInterval(() => { if (ctx.state !== 'running' || document.hidden) { at = 0; return; } if (at < ctx.currentTime) at = ctx.currentTime + .06;
    while (at < ctx.currentTime + .35) { const i = beat % 32, c = q.chords[Math.floor(i / 8)]; if (i % 8 === 0) c.forEach(n => note(q.key + n - 12, at, len * 8.5, .035, 'sine')); if (i % 4 === 0) note(q.key + c[0] - 24, at, len * 3.5, .1, 'triangle'); if (i % 2) note(q.key + c[(i >> 1) % 4], at, len * 2, .022, 'triangle'); const m = q.tune[i]; if (m && (beat % 128 < 96 || i % 3)) { note(q.key + m + 12, at, len * 4, .06, 'triangle'); note(q.key + m + 24, at, len * 2, .018, 'sine'); } at += len; beat++; } }, 90);
}
// 화면이 꺼지면 소리 장치도 쉬게 해 배터리를 아낀다
export const rest = hidden => { if (hidden) ctx?.suspend(); else if (!sound.mute) ctx?.resume(); };
export const wake = () => { if (ctx?.state === 'suspended' && !sound.mute) ctx.resume(); };
export function play(name, k = 0) {
  if (sound.mute) return;
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); PLAY[name](k); } catch { /* 소리가 안 나도 게임은 계속 */ }
}
