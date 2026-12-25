// 파일 없이 그때그때 만드는 효과음
let ctx = null;
export const sound = { mute: false };
function tone(f, at, len, type = 'sine', vol = .12, to = f) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
function crunch() {
  const n = ctx.sampleRate * .16, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2 * (i % 900 < 450 ? .35 : .1);
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
}
const PLAY = {
  tap: () => tone(620, 0, .06),
  good: k => { const u = 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, k)] / 12); tone(520 * u, 0, .13, 'sine', .15, 880 * u); }, // 연속으로 맞힐수록 높은 소리
  bad: () => tone(240, 0, .22, 'triangle', .16, 150),
  crack: () => { crunch(); tone(1300, 0, .09, 'sine', .08, 900); },
  smash: () => { crunch(); [660, 880, 1100].forEach((f, i) => tone(f, .05 + i * .07, .16)); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .22, 'triangle', .15)),
  swing: () => tone(420, 0, .1, 'sine', .07, 900),
  thud: () => { crunch(); tone(180, 0, .12, 'triangle', .2, 90); },
  slam: () => { crunch(); tone(110, 0, .35, 'triangle', .28, 45); },
  star: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, i * .05, .35, 'triangle', .1)),
  talk: () => tone(560 + Math.random() * 240, 0, .05, 'triangle', .06),
  buy: () => [784, 1175].forEach((f, i) => tone(f, i * .1, .2)),
};
// 배경 음악: 짧은 화음 진행 위에 오르골 소리를 얹는다
const TUNE = {
  home: { bpm: 84, chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], tune: [12, 0, 16, 19, 0, 16, 14, 0, 12, 0, 9, 12, 0, 16, 0, 14, 12, 0, 9, 7, 0, 9, 12, 0, 14, 0, 16, 14, 0, 11, 0, 0], key: 60 },
  tale: { bpm: 66, chords: [[0, 7, 12, 16], [9, 12, 16, 21], [2, 9, 14, 17], [7, 11, 14, 19]], tune: [19, 0, 0, 16, 0, 0, 12, 0, 14, 0, 0, 16, 0, 0, 0, 0, 17, 0, 0, 14, 0, 0, 9, 0, 11, 0, 0, 14, 0, 0, 0, 0], key: 58 },
  field: { bpm: 104, chords: [[0, 4, 7, 12], [5, 9, 12, 17], [2, 5, 9, 14], [7, 11, 14, 17]], tune: [12, 0, 14, 16, 0, 19, 0, 16, 17, 0, 16, 14, 0, 12, 0, 0, 9, 0, 12, 14, 0, 17, 0, 14, 16, 0, 14, 11, 0, 7, 0, 0], key: 62 },
  party: { bpm: 122, chords: [[0, 4, 7, 12], [9, 12, 16, 21], [5, 9, 12, 17], [7, 11, 14, 19]], tune: [12, 0, 12, 16, 0, 19, 0, 0, 21, 0, 19, 16, 0, 12, 0, 0, 17, 0, 17, 21, 0, 24, 0, 21, 19, 0, 0, 23, 21, 0, 19, 0], key: 60 },
  boss: { bpm: 138, chords: [[0, 3, 7, 12], [8, 12, 15, 20], [5, 8, 12, 17], [7, 11, 14, 19]], tune: [12, 12, 0, 15, 14, 0, 12, 0, 8, 0, 12, 0, 15, 14, 12, 0, 17, 0, 15, 14, 0, 12, 14, 0, 11, 0, 14, 0, 19, 0, 14, 0], key: 57 },
};
let song = '', timer = 0, at = 0, beat = 0, out = null;
export function music(name = '') {
  if (name === song && (timer || !name)) return; song = name; clearInterval(timer); timer = 0; if (out) { const o = out; try { o.gain.setTargetAtTime(0, ctx.currentTime, .25); } catch { /* 이미 멈춤 */ } setTimeout(() => o.disconnect(), 1500); out = null; }
  if (!name || sound.mute) return; try { ctx ??= new AudioContext(); } catch { return; }
  const q = TUNE[name], len = 30 / q.bpm; out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); beat = 0; at = 0;
  const note = (n, t, d, vol, type) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((n - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (type === 'sine' ? .08 : .008)); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); };
  timer = setInterval(() => { if (ctx.state !== 'running' || document.hidden) { at = 0; return; } if (at < ctx.currentTime) at = ctx.currentTime + .06;
    while (at < ctx.currentTime + .35) { const i = beat % 32, c = q.chords[Math.floor(i / 8)]; if (i % 8 === 0) c.forEach(n => note(q.key + n - 12, at, len * 8.5, .035, 'sine')); if (i % 4 === 0) note(q.key + c[0] - 24, at, len * 3.5, .1, 'triangle'); if (i % 2) note(q.key + c[(i >> 1) % 4], at, len * 2, .022, 'triangle'); const m = q.tune[i]; if (m && (beat % 128 < 96 || i % 3)) { note(q.key + m + 12, at, len * 4, .06, 'triangle'); note(q.key + m + 24, at, len * 2, .018, 'sine'); } at += len; beat++; } }, 90);
}
export const wake = () => { if (ctx?.state === 'suspended' && !sound.mute) ctx.resume(); };
export function play(name, k = 0) {
  if (sound.mute) return;
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); PLAY[name](k); } catch { /* 소리가 안 나도 게임은 계속 */ }
}
