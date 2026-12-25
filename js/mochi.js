// 모찌 그림. mood: happy | think | cheer | oops
export function mochi(mood = 'happy', size = 160) {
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
<g fill="#5b4256">${eye}</g><path d="${mouth}" fill="${mood === 'cheer' ? '#e8788a' : 'none'}" stroke="#5b4256" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
}
