// 저장과 성장. 저장 데이터는 이 기기 안에만 남는다.
const KEY = 'mochi-save', SPARE = 'mochi-save-2'; // 두 번째는 지난번 열었을 때의 예비 저장
export const fresh = () => ({ v: 2, xp: 0, coins: 0, stars: {}, clear: { ice: {}, jars: {} }, saves: { ice: null, jars: null }, kart: {}, kartPro: false, ghosts: {}, parts: { engine: 0, turbo: 0, handle: 0 }, daily: null, stamps: 0, badges: [], owned: [], wear: '', mute: false, flat: false, seen: false, story: null, current: null });
// 레벨 n에서 다음 레벨까지 필요한 경험치
export const need = n => 60 + (n - 1) * 25;
export function levelOf(xp) {
  let level = 1;
  while (xp >= need(level)) { xp -= need(level); level++; }
  return { level, into: xp, need: need(level) };
}
export function load(store = localStorage) {
  for (const key of [KEY, SPARE]) { const s = read(store, key); if (s) return s; } // 저장이 깨졌으면 예비 저장으로
  return fresh();
}
function read(store, key) {
  try {
    const d = JSON.parse(store.getItem(key));
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    const s = { ...fresh(), ...d };
    // 1판의 숫자 스도쿠 진행 판은 새 게임과 맞지 않아 비우고, 레벨과 코인은 이어받는다
    if (d.v !== 2) { s.v = 2; s.current = null; delete s.wins; delete s.best; }
    // 없거나 모양이 어긋난 칸은 기본값으로 채워, 저장 하나가 잘못돼도 앱이 열린다
    const base = fresh(); for (const k in base) if (base[k] !== null && (typeof s[k] !== typeof base[k] || s[k] === null || Array.isArray(s[k]) !== Array.isArray(base[k]))) s[k] = base[k];
    return s;
  } catch { return null; }
}
// 앱을 열 때, 잘 읽힌 저장을 예비로 한 벌 남긴다
export function spare(store = localStorage) {
  try { const s = read(store, KEY); if (s) store.setItem(SPARE, store.getItem(KEY)); return !!s; } catch { return false; }
}
// 다른 폰으로 옮길 때 쓰는 파일
export const pack = s => JSON.stringify({ app: 'mochi', save: s });
export function unpack(text) {
  try { const d = JSON.parse(text); return d?.app === 'mochi' && d.save?.v === 2 ? read({ getItem: () => JSON.stringify(d.save) }, KEY) : null; } catch { return null; }
}
export function save(s, store = localStorage) {
  try { store.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
export function reward(s, xp, coins) {
  const before = levelOf(s.xp).level;
  s.xp += xp; s.coins += coins;
  return levelOf(s.xp).level - before;
}
