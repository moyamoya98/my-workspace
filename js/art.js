// 그림 친구 9종과 숨은 그림. 색과 윤곽이 모두 다르게 그린다.
import { mochiPic, HATS } from './mochi.js';
const face = (y = 34) => `<g fill="#4b3548"><circle cx="24" cy="${y}" r="3"/><circle cx="40" cy="${y}" r="3"/></g><path d="M29 ${y + 5}q3 4 6 0" fill="none" stroke="#4b3548" stroke-width="2.2" stroke-linecap="round"/>`;
export const FRIENDS = [
  ['딸기', `<path d="M32 60C14 50 8 34 12 24q20-12 40 0c4 10-2 26-20 36z" fill="#f2506b"/><path d="M14 22l10-8 8 6 8-6 10 8-18 8z" fill="#4fae5a"/>${face(38)}`],
  ['별', `<path d="M32 4l9 17 19 3-14 14 4 20-18-9-18 9 4-20L4 24l19-3z" fill="#ffc928" stroke="#e39b00" stroke-width="2" stroke-linejoin="round"/>${face(31)}`],
  ['개구리', `<g fill="#58b94c"><circle cx="17" cy="18" r="11"/><circle cx="47" cy="18" r="11"/><ellipse cx="32" cy="38" rx="28" ry="21"/></g><g fill="#fff"><circle cx="17" cy="17" r="7"/><circle cx="47" cy="17" r="7"/></g><g fill="#4b3548"><circle cx="18" cy="18" r="4"/><circle cx="46" cy="18" r="4"/></g><path d="M18 40q14 12 28 0" fill="none" stroke="#2f6e2a" stroke-width="3.5" stroke-linecap="round"/>`],
  ['고래', `<path d="M4 38c0-16 14-24 28-22 12 2 16 10 20 10l4-10 6 8-4 16c-4 12-18 16-30 16S4 50 4 38z" fill="#3f8fe0"/><path d="M8 46q16 12 38 4-8 6-20 6T8 46z" fill="#d6ecff"/><circle cx="18" cy="35" r="3.5" fill="#1f3350"/><path d="M26 12q0-8-7-8M26 12q0-8 7-8" fill="none" stroke="#3f8fe0" stroke-width="3.5" stroke-linecap="round"/>`],
  ['고양이', `<path d="M8 8l14 10h20L56 8v30c0 14-10 20-24 20S8 52 8 38z" fill="#6d6480"/><g fill="#fff"><circle cx="22" cy="34" r="6"/><circle cx="42" cy="34" r="6"/></g><circle cx="23" cy="34" r="3"/><circle cx="41" cy="34" r="3"/><path d="M29 43h6l-3 4z" fill="#ff9db0"/>`],
  ['꽃', `<g fill="#ff9ed2" stroke="#e0609f" stroke-width="2"><circle cx="32" cy="14" r="11"/><circle cx="50" cy="27" r="11"/><circle cx="43" cy="48" r="11"/><circle cx="21" cy="48" r="11"/><circle cx="14" cy="27" r="11"/></g><circle cx="32" cy="33" r="14" fill="#fff2a8"/>${face(31)}`],
  ['버섯', `<path d="M20 34h24l2 20q-14 8-28 0z" fill="#ffeeda" stroke="#d9b48c" stroke-width="2"/><path d="M4 36C4 16 16 6 32 6s28 10 28 30q-28 8-56 0z" fill="#b0683a"/><g fill="#ffe6c9"><circle cx="20" cy="22" r="5"/><circle cx="40" cy="16" r="5"/><circle cx="50" cy="29" r="4"/></g><g fill="#4b3548"><circle cx="27" cy="46" r="2.5"/><circle cx="37" cy="46" r="2.5"/></g>`],
  ['달', `<path d="M42 4C22 4 8 16 8 33s14 27 32 27c8 0 14-3 18-7-18 2-28-8-28-22S36 8 42 4z" fill="#8a6be0"/><circle cx="19" cy="33" r="3" fill="#fff"/><path d="M50 18l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z" fill="#c7b5ff"/>`],
  ['당근', `<path d="M14 24q18-10 36 0-4 26-18 37-14-11-18-37z" fill="#ff8126"/><g fill="none" stroke="#2f9e63" stroke-width="6" stroke-linecap="round"><path d="M32 20V5M27 20L17 8M37 20L47 8"/></g>${face(33)}`],
];
// 화면에는 3D 캐릭터를 찍은 그림(art/)을 쓴다. 위의 단순 그림은 3D를 끈 카트에서만 쓴다
export const pic = n => `<img class="friend" src="art/${n}.webp" alt="" draggable="false" decoding="sync">`;
export const friend = k => pic(`f${k}`);
export const load = n => { const i = new Image(); i.src = `art/${n}.webp`; return i; };
// 자주 쓰는 그림을 미리 읽어 두어 판을 다시 그릴 때 깜빡이지 않게 한다
const kept = []; export const preload = hat => { for (const n of [...FRIENDS.map((_, i) => `f${i + 1}`), 'm-cloud', ...['happy', 'think', 'cheer', 'oops'].map(m => mochiPic(m, hat).slice(4, -5))]) kept.push(load(n)); };
const at = (n, x, y, w, h = w) => `<image href="art/${n}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`, shade = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .22}" fill="#2a1840" opacity=".22"/>`;
const PLACES = [['들판', 'meadow'], ['바다', 'sea'], ['밤하늘', 'night'], ['과자 나라', 'candy'], ['눈마을', 'snow'], ['단풍 숲', 'autumn'], ['깊은 숲', 'forest'], ['노을 언덕', 'sunset']];
const group = (bg, name, a, b, mood, hat) => `<svg class="scene" viewBox="0 0 300 300" role="img" aria-label="${name}">${at(`bg-${bg}`, 0, 0, 300)}${shade(56, 262, 36)}${shade(246, 262, 36)}${shade(150, 268, 66)}${at(`f${a}`, 14, 182, 84)}${at(`f${b}`, 202, 182, 84)}<image href="${mochiPic(mood, hat)}" x="30" y="70" width="240" height="216"/></svg>`;
export function scene(n) {
  const p = PLACES[Math.floor((n - 1) / 5) % PLACES.length], hats = Object.keys(HATS), a = n % 9, b = (n * 4 + 2) % 9, hat = n % 10 === 0 ? 'crown' : n % 3 ? '' : hats[n % hats.length];
  return group(p[1], `${p[0]}에 간 모찌`, a + 1, (b === a ? (b + 1) % 9 : b) + 1, n % 2 ? 'cheer' : 'happy', hat);
}
// 구한 친구들이 모찌와 모인 그림
export function gather(n, kind = 0) {
  const a = (n * 2 + kind) % 9 + 1, b = (n * 5 + kind * 3) % 9 + 1;
  return group(PLACES[(n + kind * 3) % PLACES.length][1], '모찌와 친구들', a, b === a ? b % 9 + 1 : b, 'cheer', '');
}
