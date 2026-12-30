// 리듬게임 「폭탄 돌리기」 — 진행자
import { 요소, 비우기 } from '/js/components.js';

export function 그리기(el, current, 조작) {
  const view = current.view;
  비우기(el);
  const 상태 = { 대기: '시작 전', 연주: '노래가 나오는 중', 끝: view.연습 ? '한번 해보기 끝' : '게임 끝' };
  el.appendChild(요소('div', { class: 'a-g머리' }, [
    요소('span', { class: 'a-g라운드', text: `${view.round}/${view.총라운드}` }),
    요소('span', { class: 'a-g제시어', text: 상태[view.phase] })
  ]));

  const 순위 = view.순위 || [];
  if (순위.length && !view.연습) {
    const box = 요소('div', { class: 'a-rt순위' }, [요소('span', { class: 'a-라벨', text: '게임 점수 (끝나면 1·2·3등 +3/+2/+1)' })]);
    for (const x of 순위) box.appendChild(요소('div', { class: 'a-rt줄' }, [요소('span', { text: `${x.rank}위 ${x.name}` }), 요소('b', { text: `${x.점}점` })]));
    el.appendChild(box);
  }

  const 버튼들 = 요소('div', { class: 'rowbtns' });
  if (view.phase === '대기') 버튼들.appendChild(요소('button', { class: 'sm', text: view.연습 ? '한번 해보기 시작' : '노래 시작', onclick: () => 조작('시작') }));
  else if (view.phase === '연주') {
    버튼들.appendChild(요소('span', { class: 'a-도움', text: view.연습 ? '40초쯤 걸립니다.' : '세 곡이 저절로 이어집니다.' }));
    버튼들.appendChild(요소('button', { class: 'sm ghost', text: '이 곡 처음부터 다시', onclick: () => 조작('다시') }));
  } else 버튼들.appendChild(요소('span', { class: 'a-도움', text: view.연습 ? '연습을 끝내고 「시작」을 누르면 진짜로 합니다.' : '다 끝났습니다. 아래 「끝내고 점수 주기」를 누르세요.' }));
  el.appendChild(버튼들);
  el.appendChild(요소('p', { class: 'a-도움', text: 'TV에서 노래가 안 나오면 TV 화면을 한 번 클릭하세요. 앞부분을 놓쳤으면 「이 곡 처음부터 다시」를 누르면 됩니다.' }));
}
