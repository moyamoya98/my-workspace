// 저장과 성장. 저장 데이터는 이 기기 안에만 남는다.
const KEY = 'mochi-save';
export const fresh = () => ({ v: 1, xp: 0, coins: 0, wins: {}, best: {}, current: null });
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
    return d && typeof d === 'object' ? { ...fresh(), ...d } : fresh();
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
