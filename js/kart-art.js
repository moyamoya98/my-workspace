// 카트와 길가 그림. 파일 없이 그때그때 이미지로 만든다.
import { HATS } from './mochi.js';
import { FRIENDS } from './art.js';
const image = (w, h, body) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`); return i; };
// 뒤에서 본 카트. look: -1 왼쪽, 0 정면, 1 오른쪽으로 고개를 돌린 모습
const cart = color => `<g fill="#3b3446"><rect x="22" y="150" width="30" height="42" rx="11"/><rect x="148" y="150" width="30" height="42" rx="11"/></g><path d="M36 176v-26q0-18 20-20h88q20 2 20 20v26q0 8-10 8H46q-10 0-10-8z" fill="${color}" stroke="#0003" stroke-width="3"/><rect x="62" y="150" width="76" height="20" rx="9" fill="#fff" opacity=".85"/><g fill="#ffe07a"><circle cx="48" cy="160" r="7"/><circle cx="152" cy="160" r="7"/></g>`;
const head = (hat, look) => `<path d="M100 38c36 0 56 30 56 60c0 30-24 42-56 42s-56-12-56-42c0-30 20-60 56-60z" fill="#fff6f2" stroke="#f0cfd0" stroke-width="3"/><path d="M100 40q-4-18 10-22q2 12-10 22" fill="#8fcf8a"/><path d="M100 40q-14-2-18-14q14-2 18 14" fill="#a8dea0"/>${look ? `<g transform="translate(${look * 36} 0)"><circle cx="${100 + look * 8}" cy="92" r="6" fill="#5b4256"/><ellipse cx="${100 - look * 4}" cy="107" rx="9" ry="6" fill="#ffb7c0"/></g>` : ''}${hat && hat !== 'glasses' ? HATS[hat][2] : ''}`;
export const mochiKart = hat => [-1, 0, 1].map(l => image(200, 200, head(hat, l) + cart('#ef6f8b')));
export const friendKart = (k, color) => [image(200, 200, `<svg x="46" y="34" width="108" height="108" viewBox="0 0 64 64">${FRIENDS[k - 1][1]}</svg>${cart(color)}`)];
export const cookie = image(100, 100, '<circle cx="50" cy="50" r="42" fill="#e0a25c" stroke="#a8683c" stroke-width="6"/><g fill="#6b3f22"><circle cx="36" cy="36" r="7"/><circle cx="62" cy="34" r="6"/><circle cx="50" cy="56" r="7"/><circle cx="70" cy="62" r="6"/><circle cx="32" cy="66" r="6"/></g>');
export const THEMES = {
  candy: {
    sky: ['#ffc4dc', '#fff0d8'], hill: ['#f7a3c4', '#ffd0e0'], grass: ['#bfeacb', '#aee0bd'], road: ['#c9936a', '#c08a61'], edge: ['#ffffff', '#ff6f91'], line: '#fff3dc',
    side: [
      image(100, 200, '<rect x="45" y="80" width="10" height="120" fill="#fff"/><circle cx="50" cy="52" r="46" fill="#ff7b9c"/><path d="M50 52m-30 0a30 30 0 0 1 60 0a22 22 0 0 1-44 0a14 14 0 0 1 28 0" fill="none" stroke="#fff" stroke-width="8"/>'),
      image(160, 140, '<path d="M10 70h140v70H10z" fill="#d99a5b"/><path d="M0 74L80 6l80 68q-16 16-32 0-16 16-32 0-16 16-32 0-16 16-32 0-16 16-32 0z" fill="#fff"/><rect x="62" y="90" width="36" height="50" rx="18" fill="#8a5232"/><circle cx="34" cy="100" r="9" fill="#ff7b9c"/><circle cx="126" cy="100" r="9" fill="#7fd0c0"/>'),
      image(120, 120, '<circle cx="60" cy="62" r="56" fill="#d99a5b"/><circle cx="60" cy="58" r="52" fill="#a98bee"/><circle cx="60" cy="60" r="18" fill="#bfeacb"/><g stroke-width="6" stroke-linecap="round"><path d="M28 40l8 6" stroke="#ffe07a"/><path d="M82 28l-4 9" stroke="#fff"/><path d="M92 74l-9-3" stroke="#ff9dbb"/><path d="M40 90l6-8" stroke="#fff"/></g>'),
      image(120, 150, '<path d="M24 80h72l-10 70H34z" fill="#ff9f68"/><circle cx="60" cy="62" r="40" fill="#fff6f2"/><circle cx="60" cy="34" r="28" fill="#ffd6e6"/><circle cx="60" cy="10" r="10" fill="#f2506b"/>'),
    ],
  },
};
