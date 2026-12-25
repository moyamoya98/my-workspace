// 저장과 성장. 저장 데이터는 이 기기 안에만 남는다.
const KEY = 'mochi-save';
export const fresh = () => ({ v: 2, xp: 0, coins: 0, stars: {}, clear: { ice: {}, jars: {} }, saves: { ice: null, jars: null }, kart: {}, kartPro: false, ghosts: {}, parts: { engine: 0, turbo: 0, handle: 0 }, daily: null, stamps: 0, badges: [], owned: [], wear: '', mute: false, flat: false, seen: false, story: null, current: null });
// 레벨 n에서 다음 레벨까지 필요한 경험치
export const need = n => 60 + (n - 1) * 25;
export function levelOf(xp) {
  let level = 1;
  while (xp >= need(level)) { xp -= need(level); level++; }
  return { level, into: xp, need: need(level) };
}
export function load(store = localStorage) {
  try {
    const d = JSON.parse(store.getItem(KEY));
    if (!d || typeof d !== 'object') return fresh();
    const s = { ...fresh(), ...d };
    // 1판의 숫자 스도쿠 진행 판은 새 게임과 맞지 않아 비우고, 레벨과 코인은 이어받는다
    if (d.v !== 2) { s.v = 2; s.current = null; delete s.wins; delete s.best; }
    return s;
  } catch { return fresh(); }
}
export function save(s, store = localStorage) {
  try { store.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
export function reward(s, xp, coins) {
  const before = levelOf(s.xp).level;
  s.xp += xp; s.coins += coins;
  return levelOf(s.xp).level - before;
}
