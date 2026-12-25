// 모찌 그림. mood: happy | think | cheer | oops
export const HATS = {
  ribbon: ['분홍 리본', 60, '<path d="M100 42l-28-14v28zM100 42l28-14v28z" fill="#ff7fa5" stroke="#d9496a" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="42" r="8" fill="#d9496a"/>'],
  glasses: ['동글 안경', 100, '<g fill="#fff" fill-opacity=".3" stroke="#3f5fb0" stroke-width="4"><circle cx="78" cy="92" r="15"/><circle cx="122" cy="92" r="15"/><path d="M93 92h14"/></g>'],
  scarf: ['포근 목도리', 140, '<path d="M50 118q50 26 100 0l4 14q-54 28-108 0z" fill="#5cb8a5"/><path d="M122 134l18-6 8 30-18 4z" fill="#3f9c89"/>'],
  berry: ['딸기 모자', 200, '<path d="M58 62q4-46 42-46t42 46q-42-16-84 0z" fill="#f2506b"/><path d="M78 20l22-14 22 14-22 12z" fill="#4fae5a"/><g fill="#ffe08a"><circle cx="80" cy="42" r="3"/><circle cx="100" cy="46" r="3"/><circle cx="120" cy="42" r="3"/></g>'],
  wizard: ['마법사 모자', 350, '<path d="M66 54L106 0l28 54z" fill="#6a56c8"/><ellipse cx="100" cy="54" rx="50" ry="9" fill="#4f3fa6"/><circle cx="104" cy="32" r="6" fill="#ffd84d"/>'],
  crown: ['황금 왕관', 600, '<path d="M66 54l-6-38 22 16 18-26 18 26 22-16-6 38z" fill="#ffc928" stroke="#d99400" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="42" r="6" fill="#f2506b"/>'],
};
// 3D 모찌를 미리 찍어 둔 그림(art/m-*.webp). 다시 찍기: node tools/bake.mjs
export const mochiPic = (mood, hat = '') => `art/m-${mood}${HATS[hat] ? `-${hat}` : ''}.webp`;
export function mochi(mood = 'happy', size = 160, hat = '') {
  return `<svg class="mochi ${mood}" width="${size}" height="${size * .9}" viewBox="0 0 200 180" role="img" aria-label="모찌"><image href="art/m-cloud.webp" y="4" width="200" height="180"/><g class="body"><image href="${mochiPic(mood, hat)}" x="-12" y="-16" width="224" height="201.6"/></g></svg>`;
}
