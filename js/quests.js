// 매일 도전과 업적. 화면 없이 계산만 한다.
import { rng } from './puzzle.js';
import { levelOf } from './state.js';
export const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const allStars = s => ({ friends: s.stars, ...s.clear });
const clears = s => Object.values(allStars(s)).reduce((a, m) => a + Object.keys(m).length, 0);
const stars = s => Object.values(allStars(s)).reduce((a, m) => a + Object.values(m).reduce((x, y) => x + y, 0), 0);
// 날짜마다 같은 도전 셋: 정해진 두 게임과 아무 게임
export function daily(date, games) {
  const rnd = rng(date), ids = Object.keys(games), a = Math.floor(rnd() * ids.length), b = (a + 1 + Math.floor(rnd() * (ids.length - 1))) % ids.length;
  return { date, paid: false, tasks: [{ game: ids[a], goal: 1, have: 0 }, { game: ids[b], goal: 2, have: 0 }, rnd() < .5 ? { goal: 4, have: 0 } : { three: true, goal: 2, have: 0 }] };
}
export const taskText = (t, games) => t.game ? `${games[t.game].name} ${t.goal}판 깨기` : t.three ? `별 3개로 ${t.goal}판 깨기` : `아무 게임이나 ${t.goal}판 깨기`;
export const DAILY_COINS = 80;
// 판을 깼을 때. 세 도전을 막 끝냈으면 true
export function advance(s, id, st) {
  const d = s.daily; if (!d) return false;
  for (const t of d.tasks) if ((!t.game || t.game === id) && (!t.three || st === 3)) t.have = Math.min(t.goal, t.have + 1);
  if (d.paid || d.tasks.some(t => t.have < t.goal)) return false;
  d.paid = true; s.stamps++; s.coins += DAILY_COINS; return true;
}
const ladder = (id, name, unit, have, goals) => goals.map(([goal, coins], i) => ({ id: `${id}${i}`, name: `${name} ${i + 1}`, text: `${unit} ${goal}`, goal, coins, have }));
export const BADGES = [
  ...ladder('clear', '구름섬 탐험가', '깬 스테이지', clears, [[5, 20], [30, 50], [100, 100], [300, 200], [700, 350], [1200, 600]]),
  ...ladder('star', '별 수집가', '모은 별', stars, [[15, 20], [90, 60], [300, 120], [900, 250], [2400, 500]]),
  ...ladder('level', '쑥쑥 모찌', '레벨', s => levelOf(s.xp).level, [[5, 30], [10, 60], [20, 120], [35, 250], [50, 500]]),
  ...ladder('stamp', '매일 만나요', '매일 도전 도장', s => s.stamps, [[1, 30], [7, 150], [30, 500]]),
  ...ladder('hat', '멋쟁이 모찌', '모은 의상', s => s.owned.length, [[1, 20], [3, 60], [6, 200]]),
  ...ladder('cup', '컵 사냥꾼', '우승한 컵', s => Object.values(s.clear.cup ?? {}).filter(x => x === 3).length, [[1, 60], [5, 200], [15, 600]]),
  ...ladder('garage', '멋진 정비사', '카트 강화 단계 합계', s => Object.values(s.parts).reduce((a, b) => a + b, 0), [[1, 20], [7, 150], [15, 400]]),
  { id: 'all', name: '모두 친구', text: '깨 본 게임 종류', goal: 10, coins: 100, have: s => Object.values(allStars(s)).filter(m => Object.keys(m).length).length },
];
// 새로 이룬 업적을 기록하고 코인을 준다
export function award(s) { const got = BADGES.filter(b => !s.badges.includes(b.id) && b.have(s) >= b.goal); for (const b of got) { s.badges.push(b.id); s.coins += b.coins; } return got; }
