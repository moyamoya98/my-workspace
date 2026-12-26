// 모찌 이야기 4편 「첫 번째 달」. 설계와 복선은 SAGA.md, 쓰는 법은 saga1.js, saga3.js 와 같다
// party 에 'star' 를 더하면 셋이 함께 걷는다. OPEN 이 false 이면 게임 어디에도 보이지 않는다
import './land4.js';
export const OPEN = false;
const LIST = [];
const test = globalThis.SAGA4; // 만드는 동안 시험에서만 켠다
export const EPISODES4 = Array.isArray(test) ? test : test || OPEN ? LIST : [];
export const BARKS4 = {
  fakestar: ['나 기억나지? 나야. 별이야.', '별 모양이면… 불러 주는 거 아니었어…?'],
  stoneowl: ['말하지 마라. 말하지 않기로 했다.', '말하면… 그 밤이… 다시 온다…'],
  tidal: ['더 가까이. 조금만 더 가까이.', '놓으면… 저 애는 또 혼자 떠 있어…'],
  lonestar: ['비켜 줘. 부탁이야. 이번 한 번만.', '나 안 졸려… 하나도 안 졸려…'],
  firstmoon: ['이 이름도 아니야. 이것도. 이것도 아니야.', '오늘은… 내일이야?'],
};
export const NAMES4 = { shard: '별 부스러기', copy: '흉내쟁이', fakestar: '흉내 별', stoneowl: '돌부엉이', tidal: '큰 밀물', lonestar: '별이', firstmoon: '첫 번째 달', moonkid: '아이', owlet: '어린 부엉이' };
export const ITEMS4 = {};
