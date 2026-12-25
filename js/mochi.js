// 모찌 그림. mood: happy | think | cheer | oops
export const HATS = {
  ribbon: ['분홍 리본', 60, '<path d="M100 42l-28-14v28zM100 42l28-14v28z" fill="#ff7fa5" stroke="#d9496a" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="42" r="8" fill="#d9496a"/>'],
  glasses: ['동글 안경', 100, '<g fill="#fff" fill-opacity=".3" stroke="#3f5fb0" stroke-width="4"><circle cx="78" cy="92" r="15"/><circle cx="122" cy="92" r="15"/><path d="M93 92h14"/></g>'],
  scarf: ['포근 목도리', 140, '<path d="M50 118q50 26 100 0l4 14q-54 28-108 0z" fill="#5cb8a5"/><path d="M122 134l18-6 8 30-18 4z" fill="#3f9c89"/>'],
  berry: ['딸기 모자', 200, '<path d="M58 62q4-46 42-46t42 46q-42-16-84 0z" fill="#f2506b"/><path d="M78 20l22-14 22 14-22 12z" fill="#4fae5a"/><g fill="#ffe08a"><circle cx="80" cy="42" r="3"/><circle cx="100" cy="46" r="3"/><circle cx="120" cy="42" r="3"/></g>'],
  wizard: ['마법사 모자', 350, '<path d="M66 54L106 0l28 54z" fill="#6a56c8"/><ellipse cx="100" cy="54" rx="50" ry="9" fill="#4f3fa6"/><circle cx="104" cy="32" r="6" fill="#ffd84d"/>'],
  crown: ['황금 왕관', 600, '<path d="M66 54l-6-38 22 16 18-26 18 26 22-16-6 38z" fill="#ffc928" stroke="#d99400" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="42" r="6" fill="#f2506b"/>'],
};
export function mochi(mood = 'happy', size = 160, hat = '') {
  const eye = {
    happy: '<circle cx="78" cy="92" r="6"/><circle cx="122" cy="92" r="6"/><g fill="#fff"><circle cx="80" cy="90" r="2"/><circle cx="124" cy="90" r="2"/></g>',
    think: '<circle cx="80" cy="88" r="6"/><circle cx="124" cy="88" r="6"/>',
    cheer: '<g fill="none" stroke="#5b4256" stroke-width="5" stroke-linecap="round"><path d="M70 94q8-12 16 0M114 94q8-12 16 0"/></g>',
    oops: '<g fill="none" stroke="#5b4256" stroke-width="5" stroke-linecap="round"><path d="M72 86l12 6-12 6M128 86l-12 6 12 6"/></g>',
  }[mood];
  const mouth = {
    happy: 'M92 103q4 7 8 0q4 7 8 0', think: 'M95 107h10', cheer: 'M90 102q10 18 20 0z', oops: 'M93 110q7-8 14 0',
  }[mood];
  return `<svg class="mochi ${mood}" width="${size}" height="${size * .9}" viewBox="0 0 200 180" role="img" aria-label="모찌">
<g fill="#fff" stroke="#cfe3f7" stroke-width="3"><path d="M38 164a22 22 0 0 1 4-43a30 30 0 0 1 48-10a32 32 0 0 1 50 6a24 24 0 0 1 24 47z"/></g>
<g class="body"><path d="M100 38c36 0 56 30 56 60c0 30-24 42-56 42s-56-12-56-42c0-30 20-60 56-60z" fill="#fff6f2" stroke="#f0cfd0" stroke-width="3"/>
<path d="M100 40q-4-18 10-22q2 12-10 22" fill="#8fcf8a"/><path d="M100 40q-14-2-18-14q14-2 18 14" fill="#a8dea0"/>
<g fill="#ffb7c0" opacity=".8"><ellipse cx="64" cy="106" rx="10" ry="6"/><ellipse cx="136" cy="106" rx="10" ry="6"/></g>
<g fill="#5b4256">${eye}</g><path d="${mouth}" fill="${mood === 'cheer' ? '#e8788a' : 'none'}" stroke="#5b4256" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>${HATS[hat]?.[2] ?? ''}</g></svg>`;
}
