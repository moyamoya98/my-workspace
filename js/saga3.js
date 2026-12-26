// 모찌 이야기 3편 「이름을 먹는 바다」. 설계와 복선은 SAGA.md, 쓰는 법은 saga1.js, saga2.js 와 같고 셋이 더 있다
// party: ['geumeum', 'cat'] 늘 곁에서 걷는 일행. 화에 적고, 할 일에 적으면 그때부터 바뀐다. 그믐은 함께 싸운다
// asides: { 자리: ['cat|…'] } 그 자리에 처음 들어설 때 걸음을 멈추지 않고 듣는 말
// 열다섯 화가 다 될 때까지는 OPEN 이 false 이고 게임 어디에도 보이지 않는다
import './land3.js';
export const OPEN = false;
const LIST = [];
const test = globalThis.SAGA3; // 시험할 때만: true 면 쓰는 중인 화, 배열이면 그 화들
export const EPISODES3 = Array.isArray(test) ? test : test || OPEN ? LIST : [];
export const BARKS3 = {
  anchor: ['못 나간다! 나가면 아무도 못 돌아와!', '어디였지… 내가, 어디로 가려고 했더라…'],
  octo: ['가만히 계세요. 아픈 쪽만 지우겠습니다.', '왜… 왜 다들 아픈 쪽을 붙들고 있는 겁니까…'],
  vault: ['비켜 주십시오. 셈이 거의 끝났습니다.', '반만 더… 반만 더 모으면, 그 애가…'],
  queen: ['쉿. 다들 자고 있잖니.', '일어나면… 다시 아플 텐데…'],
  hollow: ['형은 언제 와?', '나, 안 졸려. 안 잘 거야. 기다릴 거야…'],
};
export const NAMES3 = { anchor: '닻 선장', octo: '문어 사서', vault: '또르', queen: '해파리 여왕', hollow: '빈 모찌', clerk: '가면 쓴 점원', nabi: '나비', seal: '포구의 아이', coat: '빈 외투', worm: '책벌레', pale: '하얀 사람', plate: '문패 없는 집' };
export const ITEMS3 = {}; // 이야기 물건: [이름, 값, 설명]
