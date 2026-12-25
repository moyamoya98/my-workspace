// 카트와 길가 그림. 파일 없이 그때그때 이미지로 만든다.
import { HATS } from './mochi.js';
import { FRIENDS } from './art.js';
export const image = (w, h, body) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`); return i; };
// 뒤에서 본 카트. look: -1 왼쪽, 0 정면, 1 오른쪽으로 고개를 돌린 모습
const cart = color => `<g fill="#3b3446"><rect x="22" y="150" width="30" height="42" rx="11"/><rect x="148" y="150" width="30" height="42" rx="11"/></g><path d="M36 176v-26q0-18 20-20h88q20 2 20 20v26q0 8-10 8H46q-10 0-10-8z" fill="${color}" stroke="#0003" stroke-width="3"/><rect x="62" y="150" width="76" height="20" rx="9" fill="#fff" opacity=".85"/><g fill="#ffe07a"><circle cx="48" cy="160" r="7"/><circle cx="152" cy="160" r="7"/></g>`;
const head = (hat, look) => `<path d="M100 38c36 0 56 30 56 60c0 30-24 42-56 42s-56-12-56-42c0-30 20-60 56-60z" fill="#fff6f2" stroke="#f0cfd0" stroke-width="3"/><path d="M100 40q-4-18 10-22q2 12-10 22" fill="#8fcf8a"/><path d="M100 40q-14-2-18-14q14-2 18 14" fill="#a8dea0"/>${look ? `<g transform="translate(${look * 36} 0)"><circle cx="${100 + look * 8}" cy="92" r="6" fill="#5b4256"/><ellipse cx="${100 - look * 4}" cy="107" rx="9" ry="6" fill="#ffb7c0"/></g>` : ''}${hat && hat !== 'glasses' ? HATS[hat][2] : ''}`;
export const mochiKart = hat => [-1, 0, 1].map(l => image(200, 200, head(hat, l) + cart('#ef6f8b')));
// 도착 세레모니: 앞을 보고 만세하는 모찌
export const cheerKart = hat => image(200, 200, `<g stroke="#f0cfd0" stroke-width="3" fill="#fff6f2"><ellipse cx="38" cy="66" rx="12" ry="22" transform="rotate(-28 38 66)"/><ellipse cx="162" cy="66" rx="12" ry="22" transform="rotate(28 162 66)"/></g>${head(hat, 0)}<g fill="#ffb7c0"><ellipse cx="64" cy="106" rx="10" ry="6"/><ellipse cx="136" cy="106" rx="10" ry="6"/></g><g fill="none" stroke="#5b4256" stroke-width="5" stroke-linecap="round"><path d="M70 94q8-12 16 0M114 94q8-12 16 0"/></g><path d="M88 102q12 20 24 0z" fill="#e8788a" stroke="#5b4256" stroke-width="3.5" stroke-linejoin="round"/>${hat === 'glasses' ? HATS.glasses[2] : ''}${cart('#ef6f8b')}`);
export const friendKart = (k, color) => [image(200, 200, `<svg x="46" y="34" width="108" height="108" viewBox="0 0 64 64">${FRIENDS[k - 1][1]}</svg>${cart(color)}`)];
export const cookie = image(100, 100, '<circle cx="50" cy="50" r="49" fill="#fff"/><circle cx="50" cy="50" r="41" fill="#d98a3a" stroke="#7a431c" stroke-width="7"/><g fill="#4a2710"><circle cx="36" cy="36" r="7"/><circle cx="62" cy="34" r="6"/><circle cx="50" cy="56" r="7"/><circle cx="70" cy="62" r="6"/><circle cx="32" cy="66" r="6"/></g>');
export const THEMES = {
  candy: {
    sky: ['#ffc4dc', '#fff0d8'], hill: ['#f7a3c4', '#ffd0e0'], grass: ['#bfeacb', '#aee0bd'], road: ['#fff0f4', '#fbe3ea'], edge: ['#ffffff', '#ff6f91'], line: '#ffb3c8',
    side: [
      image(100, 200, '<rect x="45" y="80" width="10" height="120" fill="#fff"/><circle cx="50" cy="52" r="46" fill="#ff7b9c"/><path d="M50 52m-30 0a30 30 0 0 1 60 0a22 22 0 0 1-44 0a14 14 0 0 1 28 0" fill="none" stroke="#fff" stroke-width="8"/>'),
      image(160, 140, '<path d="M10 70h140v70H10z" fill="#d99a5b"/><path d="M0 74L80 6l80 68q-16 16-32 0-16 16-32 0-16 16-32 0-16 16-32 0-16 16-32 0z" fill="#fff"/><rect x="62" y="90" width="36" height="50" rx="18" fill="#8a5232"/><circle cx="34" cy="100" r="9" fill="#ff7b9c"/><circle cx="126" cy="100" r="9" fill="#7fd0c0"/>'),
      image(120, 120, '<circle cx="60" cy="62" r="56" fill="#d99a5b"/><circle cx="60" cy="58" r="52" fill="#a98bee"/><circle cx="60" cy="60" r="18" fill="#bfeacb"/><g stroke-width="6" stroke-linecap="round"><path d="M28 40l8 6" stroke="#ffe07a"/><path d="M82 28l-4 9" stroke="#fff"/><path d="M92 74l-9-3" stroke="#ff9dbb"/><path d="M40 90l6-8" stroke="#fff"/></g>'),
      image(120, 150, '<path d="M24 80h72l-10 70H34z" fill="#ff9f68"/><circle cx="60" cy="62" r="40" fill="#fff6f2"/><circle cx="60" cy="34" r="28" fill="#ffd6e6"/><circle cx="60" cy="10" r="10" fill="#f2506b"/>'),
    ],
  },
  sea: {
    sky: ['#6fc7f5', '#e6fbff'], hill: ['#3fa3dd', '#7cc8ee'], grass: ['#ffe9b5', '#fbdf9f'], road: ['#a9b7c9', '#9fadc0'], edge: ['#ffffff', '#3f8fe0'], line: '#ffffff',
    side: [
      image(140, 200, '<path d="M70 200q-8-70 6-130l12 4q-12 60-4 126z" fill="#a8743f"/><g fill="#4caf6a"><path d="M80 72Q40 30 4 70q40-14 76 2z"/><path d="M80 72Q120 30 138 78q-26-18-58-6z"/><path d="M80 72Q60 10 24 12q40 20 56 60z"/><path d="M80 72Q100 6 130 18q-34 14-50 54z"/></g>'),
      image(150, 150, '<rect x="71" y="40" width="8" height="110" fill="#fff"/><path d="M5 70Q20 6 75 6t70 64q-18-14-35 0-17-14-35 0-17-14-35 0-17-14-35 0z" fill="#ff6f7f"/><path d="M40 70Q48 20 75 6q27 14 35 64-17-14-35 0-17-14-35 0z" fill="#fff"/>'),
      image(150, 110, '<path d="M10 110V50h16V36h16v14h20V20h26v30h20V36h16v14h16v60z" fill="#e9c27a" stroke="#c99a4b" stroke-width="4"/><path d="M75 20V0l18 7-18 7" fill="#f2506b"/><rect x="62" y="74" width="26" height="36" rx="13" fill="#b98338"/>'),
      image(100, 100, '<circle cx="50" cy="54" r="44" fill="#fff"/><path d="M50 54L50 10A44 44 0 0 1 88 32z" fill="#ff6f7f"/><path d="M50 54L88 76A44 44 0 0 1 50 98z" fill="#ffd65c"/><path d="M50 54L12 76A44 44 0 0 1 12 32z" fill="#5cb3ec"/><circle cx="50" cy="54" r="8" fill="#5cb3ec"/>'),
    ],
  },
  forest: {
    sky: ['#ffc98a', '#fff1d6'], hill: ['#d9804a', '#eeb07a'], grass: ['#d9b065', '#cfa457'], road: ['#efe6da', '#e6dbcd'], edge: ['#ffffff', '#c0553a'], line: '#d3b896',
    side: [
      image(140, 200, '<rect x="60" y="110" width="20" height="90" fill="#7a5232"/><g fill="#e8693a"><circle cx="70" cy="60" r="52"/><circle cx="34" cy="92" r="32"/><circle cx="106" cy="92" r="32"/></g><g fill="#f5974d"><circle cx="54" cy="44" r="18"/><circle cx="96" cy="76" r="14"/></g>'),
      image(140, 200, '<rect x="60" y="110" width="20" height="90" fill="#7a5232"/><g fill="#f0b63a"><circle cx="70" cy="58" r="50"/><circle cx="36" cy="90" r="30"/><circle cx="104" cy="90" r="30"/></g>'),
      image(120, 110, '<g fill="#f08a2c" stroke="#c9641a" stroke-width="3"><ellipse cx="34" cy="66" rx="28" ry="40"/><ellipse cx="86" cy="66" rx="28" ry="40"/><ellipse cx="60" cy="66" rx="30" ry="43"/></g><path d="M56 26q0-16 12-20l4 8q-6 4-6 12z" fill="#4f8a3a"/><path d="M40 60l10-12 8 12zM64 60l8-12 10 12zM38 78q22 20 44 0-6 22-22 22T38 78z" fill="#5b3415"/>'),
      image(110, 120, '<path d="M38 60h34l6 60H32z" fill="#ffeeda"/><path d="M4 66Q8 8 55 8t51 58q-50 14-102 0z" fill="#c0553a"/><g fill="#ffe6c9"><circle cx="34" cy="38" r="9"/><circle cx="68" cy="28" r="8"/><circle cx="84" cy="52" r="8"/></g>'),
    ],
  },
  snow: {
    sky: ['#a9cdf2', '#f3f9ff'], hill: ['#bcd6ee', '#dcebf9'], grass: ['#ffffff', '#eef5fc'], road: ['#b9d9ef', '#aed0e9'], edge: ['#ffffff', '#6fa8dc'], line: '#ffffff',
    side: [
      image(140, 200, '<rect x="62" y="160" width="16" height="40" fill="#7a5232"/><g fill="#3f8f6b"><path d="M70 8l36 60H34z"/><path d="M70 50l50 70H20z"/><path d="M70 100l62 70H8z"/></g><g fill="#fff"><path d="M70 8l18 30q-18 8-36 0z"/><path d="M36 98l34-48 34 48q-34 12-68 0z" opacity=".75"/></g>'),
      image(110, 160, '<circle cx="55" cy="112" r="46" fill="#fff" stroke="#c9dbec" stroke-width="4"/><circle cx="55" cy="48" r="32" fill="#fff" stroke="#c9dbec" stroke-width="4"/><g fill="#4b3548"><circle cx="44" cy="44" r="4"/><circle cx="66" cy="44" r="4"/></g><path d="M55 50l22 6-22 5z" fill="#ff8126"/><path d="M28 72q27 14 54 0v12q-27 14-54 0z" fill="#f2506b"/>'),
      image(160, 100, '<path d="M6 100Q6 12 80 12t74 88z" fill="#eaf5fd" stroke="#9cc3e4" stroke-width="5"/><path d="M12 66h136M30 38h100M60 14v24M100 14v24M44 38v28M80 38v28M116 38v28" stroke="#9cc3e4" stroke-width="4"/><path d="M54 100V84q0-26 26-26t26 26v16z" fill="#4d6f92"/>'),
      image(70, 190, '<rect x="30" y="70" width="10" height="120" fill="#5b6b85"/><path d="M14 26h42l-6 50H20z" fill="#ffe28a" stroke="#5b6b85" stroke-width="6"/><path d="M8 28L35 4l27 24z" fill="#5b6b85"/>'),
    ],
  },
  night: {
    sky: ['#232a5c', '#7a5fb0'], hill: ['#3b3f86', '#565aa8'], grass: ['#4a4d92', '#434689'], road: ['#6d66b8', '#635cab'], edge: ['#ffe07a', '#ff8fd0'], line: '#c9f2ff', stars: true,
    side: [
      image(120, 180, '<rect x="55" y="90" width="10" height="90" fill="#cfc7ff"/><path d="M60 4l17 36 39 5-29 27 7 39-34-19-34 19 7-39L4 45l39-5z" fill="#ffe07a"/>'),
      image(120, 140, '<g stroke="#fff" stroke-width="3"><path d="M40 140L20 70 44 20l22 50-6 70z" fill="#8fe3ff"/><path d="M66 140l4-56 20-34 20 40-14 50z" fill="#ff9fe0"/></g>'),
      image(170, 130, '<circle cx="85" cy="64" r="44" fill="#ffab76"/><path d="M50 44q34 14 70-4" stroke="#ffd0a8" stroke-width="9" fill="none"/><ellipse cx="85" cy="68" rx="80" ry="16" fill="none" stroke="#c9f2ff" stroke-width="8" transform="rotate(-12 85 68)"/>'),
      image(110, 120, '<path d="M40 60h30l6 60H34z" fill="#d9ccff"/><path d="M4 66Q8 8 55 8t51 58q-50 14-102 0z" fill="#46d6c0"/><g fill="#eafffb"><circle cx="34" cy="38" r="9"/><circle cx="68" cy="28" r="8"/><circle cx="84" cy="52" r="8"/></g>'),
    ],
  },
};
export const gift = image(100, 100, '<rect x="10" y="32" width="80" height="62" rx="8" fill="#a98bee" stroke="#fff" stroke-width="5"/><path d="M42 32h16v62H42z" fill="#ffe07a"/><path d="M50 32Q20 26 26 10t24 22q18-38 26-20T50 32z" fill="#ffe07a" stroke="#fff" stroke-width="3"/>');
const icon = {
  rocket: '<path d="M50 6q24 20 24 52l-10 12H36L26 58Q26 26 50 6z" fill="#fff" stroke="#d9496a" stroke-width="5"/><circle cx="50" cy="40" r="10" fill="#5cb3ec"/><path d="M26 58L10 78l20-4zM74 58l16 20-20-4z" fill="#d9496a"/><path d="M38 72q12 40 24 0z" fill="#ffb02e"/>',
  jelly: '<path d="M10 80Q14 24 50 24t40 56q-10 12-20 2-10 12-20 0-10 12-20 0-10 10-20-2z" fill="#8ed682" stroke="#4f9d4a" stroke-width="4"/><circle cx="38" cy="54" r="5" fill="#2f5b2c"/><circle cx="62" cy="54" r="5" fill="#2f5b2c"/><path d="M42 66q8 8 16 0" fill="none" stroke="#2f5b2c" stroke-width="4"/>',
  bubble: '<circle cx="50" cy="50" r="40" fill="#8fe3ff" fill-opacity=".6" stroke="#fff" stroke-width="6"/><path d="M28 42q6-16 22-18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>',
  shield: '<path d="M50 8l36 12v28q0 30-36 46Q14 78 14 48V20z" fill="#ffd65c" stroke="#fff" stroke-width="6"/><path d="M50 28l7 14 15 2-11 11 3 15-14-8-14 8 3-15-11-11 15-2z" fill="#fff"/>',
};
export const itemSvg = id => `<svg viewBox="0 0 100 100" aria-hidden="true">${icon[id]}</svg>`;
export const itemArt = Object.fromEntries(Object.entries(icon).map(([k, v]) => [k, image(100, 100, v)]));
export const RIVAL_COLOR = { 3: '#f2b705', 5: '#8d6be0', 1: '#58b9a5', 4: '#ff9a4d', 9: '#4f9be8' };
