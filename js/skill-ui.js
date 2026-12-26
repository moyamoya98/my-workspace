// 두 번째 이야기의 기술 단추와 물건 단추, 그 그림들
import { POWERS, POWER_MAX, SLOT_MAX, TOOLS, waitOf } from './power.js';
const svg = (s, c = '') => `<svg class="${c}" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const P = {
  fire: '<path d="M33 5q5 11 13 19 9 9 6 21-4 14-20 14T12 45q-2-10 7-19 1 7 6 8 0-17 8-29z" fill="#fff"/><path d="M32 30q9 9 8 17-1 8-8 8t-8-8q-1-8 8-17z" fill="#ff9a3c"/>',
  bolt: '<path d="M38 4L13 36h15l-6 24 29-35H35z" fill="#fff" stroke="#fff" stroke-width="3"/><path d="M35 14L21 33h13l-3 13 13-17H31z" fill="#ffc21f"/>',
  frost: '<g stroke="#fff" stroke-width="6"><path d="M32 7v50M10 19l44 26M54 19L10 45"/><path d="M25 11l7 7 7-7M25 53l7-7 7 7M10 28l10-2-3-10M54 36l-10 2 3 10M54 28l-10-2 3-10M10 36l10 2-3 10" stroke-width="4"/></g>',
  wind: '<g stroke="#fff" stroke-width="6"><path d="M9 16h40q9 1 5-8"/><path d="M14 28h36"/><path d="M19 40h25"/><path d="M25 51h12q5 0 1 7"/></g>',
  moon: '<path d="M42 7a26 26 0 1 0 15 36A22 22 0 0 1 42 7z" fill="#fff"/><path d="M46 17l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffe27a"/>',
};
const O = {
  bomb: '<path d="M32 16v-5q0-5 6-5" stroke="#8a5a3a" stroke-width="4"/><path d="M42 2l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#ffb02e"/><ellipse cx="32" cy="38" rx="23" ry="21" fill="#ffb8cc" stroke="#e0708f" stroke-width="3"/><circle cx="25" cy="37" r="3" fill="#4a2f3d"/><circle cx="39" cy="37" r="3" fill="#4a2f3d"/><path d="M29 43q3 3 6 0" stroke="#4a2f3d" stroke-width="2.5"/>',
  nectar: '<path d="M24 8h16v9q11 6 11 21 0 19-19 19T13 38q0-15 11-21z" fill="#fff6df" stroke="#d99a2e" stroke-width="3"/><path d="M16 36h32q0 18-16 18T16 36z" fill="#ffb52e"/><path d="M22 6h20v6H22z" fill="#a86a3a"/>',
  guard: '<path d="M32 5q12 8 23 7 1 34-23 47Q8 46 9 12q11 1 23-7z" fill="#ff9fd0" stroke="#fff" stroke-width="4"/><path d="M32 18l4 9 10 1-8 6 3 10-9-5-9 5 3-10-8-6 10-1z" fill="#fff"/>',
  doze: '<path d="M14 24h36l6 28q-24 10-48 0z" fill="#9a8cf0" stroke="#6a5ac8" stroke-width="3"/><path d="M18 24q14-10 28 0" stroke="#6a5ac8" stroke-width="5"/><path d="M24 33h16L24 47h16" stroke="#fff" stroke-width="5"/>',
};
// 이야기 속 물건들
export const GOODS2 = {
  bell: '<path d="M12 46q6-5 6-18 0-14 14-14t14 14q0 13 6 18z" fill="#ffc62e" stroke="#c9850f" stroke-width="3"/><circle cx="32" cy="51" r="6" fill="#c9850f"/><path d="M32 13V6M22 7l10 6 10-6" stroke="#e0503a" stroke-width="5"/>',
  water: '<path d="M25 8h14v9q12 6 12 22 0 18-19 18T13 39q0-16 12-22z" fill="#e8f8ff" stroke="#4f9fd0" stroke-width="3"/><path d="M16 36q8-5 16 0t16 0q1 18-16 18T16 36z" fill="#4fb8f0"/><path d="M23 5h18v6H23z" fill="#a86a3a"/>',
  lantern: '<path d="M22 14q10-12 20 0" stroke="#6a5a9a" stroke-width="4"/><path d="M18 16h28v6H18zM18 50h28v7H18z" fill="#6a5a9a"/><path d="M20 22h24v28H20z" fill="#d8f4ff"/><path d="M32 25l8 11-8 11-8-11z" fill="#6fdcff" stroke="#fff" stroke-width="2"/>',
  spring: '<circle cx="20" cy="22" r="11" stroke="#f0b01f" stroke-width="7"/><circle cx="44" cy="22" r="11" stroke="#f0b01f" stroke-width="7"/><path d="M32 26v32M25 48h14" stroke="#d9920f" stroke-width="8"/>',
  sugar: '<path d="M20 14h24l8 38q-20 9-40 0z" fill="#efe4ff" stroke="#a98ae0" stroke-width="3"/><path d="M18 14q14-9 28 0" stroke="#a98ae0" stroke-width="5"/><path d="M36 24a11 11 0 1 0 6 16 10 10 0 0 1-6-16z" fill="#ffd84d"/>',
};
export const powerArt = (id, c = '') => svg(P[id], c), toolArt = (id, c = '') => svg(O[id], c);
export const face2 = id => `<i class="orb" style="--c:${POWERS[id].color}">${powerArt(id)}</i>`;
export const pad = () => `${[0, 1, 2].map(i => `<button class="skill s${i}" data-skill="${i + 1}" hidden></button>`).join('')}<button class="toolbtn" id="tool" hidden></button><button id="swap" aria-label="물건 바꾸기" hidden><svg viewBox="0 0 24 24" fill="none" stroke="#5b46a8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h13l-4-5M20 15H7l4 5"/></svg></button>`;
// 가진 물건 중 다음 것. 다 쓴 물건은 건너뛴다
export function nextTool(p) { const l = Object.keys(TOOLS), i = l.indexOf(p.tool); for (let k = 1; k <= l.length; k++) { const id = l[(i + k) % l.length]; if (p.pack[id] > 0) { p.tool = id; return id; } } return null; }
export function padDraw(r, put, box) {
  const { g } = r, { p, hero: h } = g, need = g.gate && Math.hypot(g.gate.x - h.x, g.gate.z - h.z) < 7 ? g.gate.power : '';
  for (let i = 0; i < 3; i++) { const id = p.slots[i], b = r.pad[i]; put(`s${i}`, id ?? '', x => { b.hidden = !x; if (!x) return; b.innerHTML = powerArt(x); b.style.setProperty('--c', POWERS[x].color); b.setAttribute('aria-label', POWERS[x].name); }); if (!id) continue; const cd = h.cd[id] || 0; put(`c${i}`, Math.ceil(cd / waitOf(g, id) * 60), x => { b.style.setProperty('--k', `${Math.min(360, x * 6)}deg`); b.classList.toggle('ready', !x); }); put(`n${i}`, need === id, x => { b.classList.toggle('call', x); }); }
  if (!(p.pack[p.tool] > 0)) nextTool(p); const n = p.pack[p.tool] || 0, kinds = Object.values(p.pack).filter(v => v > 0).length; put('tool', `${p.tool}${n}`, () => { const b = r.pad[3]; b.hidden = !n; if (n) { b.innerHTML = `${toolArt(p.tool)}<b>${n}</b>`; b.setAttribute('aria-label', `${TOOLS[p.tool][0]} 쓰기, ${n}개`); } }); put('swap', kinds > 1, x => { r.pad[4].hidden = !x; });
  put('orbs', canGrow(p), x => { document.getElementById('bag').classList.toggle('grow', x); }); put('nova', !p.slots.length, x => { $nova().hidden = x; }); put('form', h.form || '', x => { box.classList.toggle('formed', !!x); $nova().style.setProperty('--f', x ? POWERS[x].color : '#5b46a8'); }); if (h.form) put('formT', Math.ceil(h.formT * 10), x => $nova().style.setProperty('--k', `${x * 4.5}deg`));
}
export const canGrow = p => p.orbs > 0 && Object.values(p.pow).some(n => n < POWER_MAX);
// 능력 나무: 힘구슬로 키우고, 3단계에서 갈래를 고르고, 단추 칸에 넣는다. at은 지금 고른 칸
export function treeView(p, at = 0) {
  const ids = Object.keys(POWERS), open = ids.filter(id => p.pow[id]).length;
  return `<div class="slots">${[0, 1, 2].map(i => { const id = p.slots[i]; return `<button data-act="slot" data-i="${i}" class="${i === at ? 'picked' : ''}" ${id ? '' : 'disabled'} aria-label="${i + 1}번 칸${id ? `, ${POWERS[id].name}` : ''}">${id ? face2(id) : '<i class="orb empty"></i>'}<small>${id ? POWERS[id].name : '빈 칸'}</small></button>`; }).join('')}</div><p class="hint">${open > SLOT_MAX ? '칸을 고른 다음, 아래에서 넣을 힘을 고른다' : open ? '싸울 때 쓰는 기술 단추' : '삼켜 둔 말이 있는 곳에서, 첫 번째 힘이 깨어난다'}</p>
${ids.map((id, i) => { const w = POWERS[id], n = p.pow[id] || 0, slot = p.slots.indexOf(id); if (!n) return `<div class="power asleep"><i class="orb empty"></i><div><b>잠든 힘</b><small>${17 + i * 3}화에서 깨어난다</small></div></div>`; return `<div class="power" style="--c:${w.color}">${face2(id)}<div><b>${w.name}</b><small>${w.form} · ${w.text}</small><p class="pips" aria-label="${n}단계">${Array.from({ length: POWER_MAX }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}<span>${n > 1 ? `세기 +${(n - 1) * 16}% · ${Math.round((1 - .95 ** (n - 1)) * 100)}% 빨리 다시 쓰기` : '1단계'}</span></p></div>
<div class="acts"><button data-act="grow" data-id="${id}" ${p.orbs > 0 && n < POWER_MAX ? '' : 'disabled'}>${n >= POWER_MAX ? '다 자랐다' : '키우기 · 구슬 1'}</button>${slot < 0 ? `<button data-act="equip" data-id="${id}" class="put">${at + 1}번 칸에 넣기</button>` : `<span>${slot + 1}번 칸</span>`}</div>
<div class="ways">${n >= 3 ? ['a', 'b'].map(k => `<button data-act="way" data-id="${id}" data-w="${k}" class="${p.way[id] === k ? 'picked' : ''}"><b>${w[k][0]}</b><small>${w[k][1]}</small></button>`).join('') : `<small>3단계가 되면 새로운 갈래가 열린다</small>`}</div></div>`; }).join('')}${Object.values(p.pow).some(n => n > 1) ? '<button data-act="regrow" class="none">힘구슬 모두 돌려받기</button>' : ''}`;
}
const $nova = () => document.getElementById('nova');
