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
  good: () => tone(520, 0, .13, 'sine', .15, 880),
  bad: () => tone(240, 0, .22, 'triangle', .16, 150),
  crack: () => { crunch(); tone(1300, 0, .09, 'sine', .08, 900); },
  smash: () => { crunch(); [660, 880, 1100].forEach((f, i) => tone(f, .05 + i * .07, .16)); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .22, 'triangle', .15)),
  buy: () => [784, 1175].forEach((f, i) => tone(f, i * .1, .2)),
};
export function play(name) {
  if (sound.mute) return;
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); PLAY[name](); } catch { /* 소리가 안 나도 게임은 계속 */ }
}
