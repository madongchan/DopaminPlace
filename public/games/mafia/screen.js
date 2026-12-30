// 마피아 — 큰 화면(TV)
// 밤에는 어둡게, 낮에는 밝게. 단계마다 할 일을 한 줄로 크게 알려준다.
// 산 사람의 역할은 게임이 끝나기 전까지 서버가 보내주지 않는다. 여기서 숨기는 게 아니다.
// 죽은 사람의 역할은 아침·처형 발표 때부터 온다.
import { 요소, 비우기, 타이머붙이기, 타이머띠, 팀사전, 팀글자색 } from '/js/components.js';

const 단계글 = {
  밤: '밤이 되었습니다',
  아침: '아침이 밝았습니다',
  토론: '토론 시간',
  지목투표: '지목 투표',
  최후변론: '최후 변론',
  찬반투표: '찬반 투표',
  처형: '처형 결과',
  끝: '게임 끝'
};
const 단계안내 = {
  밤: '모두 휴대폰에서 한 사람을 고르세요',
  아침: '지난밤에 무슨 일이 있었을까요',
  토론: '누가 마피아일지 이야기해보세요',
  지목투표: '휴대폰에서 한 명을 지목하거나 기권하세요',
  최후변론: '지목된 사람이 마지막으로 말합니다',
  찬반투표: '처형에 찬성인지 반대인지 고르세요'
};
const 단계길이 = { 밤: 60, 아침: 20, 토론: 120, 지목투표: 30, 최후변론: 30, 찬반투표: 15, 처형: 8 };
// 하루가 흘러가는 순서. 화면 위쪽에 늘 띄워 지금 어디인지, 다음이 무엇인지 보이게 한다.
const 흐름 = [['밤', '밤'], ['아침', '아침'], ['토론', '토론'], ['지목투표', '지목 투표'], ['최후변론', '최후 변론'], ['찬반투표', '찬반 투표'], ['처형', '처형']];

export function 그리기(el, { view, name }, 화면뷰) {
  비우기(el);
  const 팀 = 팀사전(화면뷰.teams);
  el.classList.toggle('밤중', view.phase === '밤');

  el.appendChild(요소('div', { class: 'g-머리' }, [
    요소('span', { class: 'g-이름', text: name }),
    요소('span', { class: 'g-라운드', text: `${view.day} / ${view.총일수} 일차` })
  ]));

  if (view.결과) { 끝화면(el, view, 팀); return; }

  // 하루의 흐름 — 지금 단계에 불이 들어온다
  el.appendChild(요소('div', { class: 'mf-흐름' }, 흐름.map(([id, 글]) =>
    요소('span', { class: 'mf-흐름칸' + (id === view.phase ? ' 지금' : ''), text: 글 }))));

  // 단계 이름 + 타이머
  el.appendChild(요소('div', { class: 'mf-단계' }, [
    요소('span', { class: 'mf-단계글', text: 단계글[view.phase] || view.phase }),
    view.일시정지 ? 요소('span', { class: 'mf-멈춤', text: '잠시 멈춤' }) : null
  ]));

  if (view.endsAt && !view.일시정지) {
    const 띠 = 요소('div', { class: 'tp-띠' });
    // 발표하는 단계는 서두를 일이 없으니 남은 시간은 띠로만 보이고, 그 자리를 이름표에 준다
    const 숫자 = ['아침', '처형'].includes(view.phase) ? null : 요소('div', { class: 'tp-초' });
    el.appendChild(요소('div', { class: 'tp-타이머' }, [숫자, 띠]));
    if (숫자) 타이머붙이기(숫자, view.endsAt);
    타이머띠(띠, view.endsAt, 단계길이[view.phase] || 60);
  }

  // 단계별 가운데 내용
  if (view.phase === '아침') 아침(el, view);
  else if (view.phase === '처형') 발표(el, view, 'day');
  else if (view.phase === '최후변론') 변론(el, view);
  else if (view.phase === '찬반투표') 찬반(el, view);
  else if (view.phase === '지목투표') 투표중(el, view);
  else el.appendChild(요소('div', { class: 'tp-안내', text: 단계안내[view.phase] || '' }));

  // 처형은 「처형」 단계에서 크게 발표한다. 과반이 안 된 경우만 다음 밤에 한 줄로 알린다
  if (view.phase === '밤' && view.처형소식 && !view.처형소식.처형) 살려줌(el, view);
  if (view.phase === '최후변론' && view.득표?.length) 득표판(el, view);

  el.appendChild(사람들칸(view, 팀));
}

// ── 아침 ────────────────────────────────────────────────────
function 아침(el, view) {
  const 소식 = view.아침소식 || {};
  if (소식.죽은사람) 발표(el, view, 'night');
  else {
    el.appendChild(요소('div', { class: 'mf-소식' }, [
      요소('span', { class: 'mf-무사', text: '아무 일도 없었습니다' })
    ]));
  }
  if (소식.의심받은사람) {
    el.appendChild(요소('div', { class: 'mf-의심' }, [
      요소('span', { class: 'mf-의심말', text: '가장 의심받은 사람' }),
      요소('span', { class: 'mf-의심이름', text: 소식.의심받은사람 })
    ]));
  }
}

// ── 사망 발표 — 이름을 먼저 보여주고, 1.6초 뒤에 역할을 쾅 띄운다 ──
// 화면은 누가 접속만 해도 다시 그려진다. 처음 본 시각을 기억해 두고 지난 만큼 앞당겨,
// 다시 그려도 연출이 처음부터 되풀이되지 않게 한다.
let 발표시작 = { 열쇠: null, 시각: 0 };
function 발표(el, view, 때) {
  const 밤에 = 때 === 'night';
  const { 역할, ...x } = 밤에 ? { name: view.아침소식.죽은사람, 역할: view.아침소식.역할 } : (view.처형소식 || {});
  const 열쇠 = `${view.day}-${때}-${x.name}`;
  if (발표시작.열쇠 !== 열쇠) 발표시작 = { 열쇠, 시각: performance.now() };
  const 지남 = `${Math.round(performance.now() - 발표시작.시각)}ms`;
  el.appendChild(요소('div', { class: `mf-발표 역할-${역할}` }, [
    요소('div', { class: 'mf-발표이름', text: 밤에 ? `지난밤, ${x.name} 님이 당했습니다` : `${x.name} 님이 처형되었습니다` }),
    요소('div', {
      class: 'mf-발표역할', text: `${역할}${역할 === '마피아' || 역할 === '의사' ? '가' : '이'} 죽었습니다`,
      style: { animationDelay: `calc(1600ms - ${지남})` }
    }),
    밤에 ? null : 요소('div', { class: 'mf-처형수', text: `찬성 ${x.찬성} · 반대 ${x.반대}` })
  ]));
}

// ── 최후 변론 ───────────────────────────────────────────────
function 변론(el, view) {
  el.appendChild(요소('div', { class: 'mf-변론' }, [
    요소('span', { class: 'mf-변론말', text: '최후 변론' }),
    요소('span', { class: 'mf-변론이름', text: view.최다득표 || '' })
  ]));
}

// ── 찬반 투표 ───────────────────────────────────────────────
function 찬반(el, view) {
  el.appendChild(요소('div', { class: 'mf-변론' }, [
    요소('span', { class: 'mf-변론말', text: '처형할까요?' }),
    요소('span', { class: 'mf-변론이름', text: view.최다득표 || '' })
  ]));
  const c = view.찬반현황 || { 낸사람: 0, 전체: 0 };
  el.appendChild(요소('div', { class: 'tp-안내', text: `${c.낸사람} / ${c.전체} 명이 냈습니다` }));
}

// ── 지목 투표 중 ────────────────────────────────────────────
function 투표중(el, view) {
  const c = view.투표현황 || { 낸사람: 0, 전체: 0 };
  el.appendChild(요소('div', { class: 'tp-안내', text: 단계안내.지목투표 }));
  el.appendChild(요소('div', { class: 'mf-센것' }, [
    요소('span', { class: 'mf-센수', text: `${c.낸사람}` }),
    요소('span', { class: 'mf-센말', text: `/ ${c.전체} 명이 냈습니다` })
  ]));
}

function 살려줌(el, view) {
  const p = view.처형소식;
  el.appendChild(요소('div', { class: 'mf-처형 무죄' }, [
    요소('span', { text: '처형하지 않았습니다' }),
    요소('span', { class: 'mf-처형수', text: `찬성 ${p.찬성} · 반대 ${p.반대}` })
  ]));
}

function 득표판(el, view) {
  const wrap = 요소('div', { class: 'mf-득표' });
  for (const x of view.득표) {
    wrap.appendChild(요소('div', { class: 'mf-득표칸' }, [
      요소('span', { class: 'mf-득표이름', text: x.name }),
      요소('span', { class: 'mf-득표수', text: `${x.표수}표` })
    ]));
  }
  el.appendChild(wrap);
}

// ── 생존자 카드 ─────────────────────────────────────────────
function 사람들칸(view, 팀) {
  const grid = 요소('div', { class: 'mf-사람들' });
  for (const p of view.사람들 || []) {
    grid.appendChild(요소('div', { class: 'mf-사람' + (p.살아있나 ? '' : ' 죽음') }, [
      요소('span', {
        class: 'mf-사람이름', text: p.name,
        style: p.살아있나 ? { color: 팀글자색((팀[p.teamId] || {}).colorId) } : {}
      }),
      p.살아있나 ? null : 요소('span', { class: `mf-사람딱지 역할-${p.역할}`, text: p.역할 || '탈락' })
    ]));
  }
  return grid;
}

// ── 끝 — 이때 비로소 역할이 공개된다 ────────────────────────
function 끝화면(el, view, 팀) {
  el.appendChild(요소('div', { class: 'mf-결과' + (view.결과 === '시민승' ? ' 시민' : ' 마피아') }, [
    요소('span', { text: view.결과 === '시민승' ? '시민 승리!' : '마피아 승리!' })
  ]));

  const 표 = 요소('div', { class: 'mf-역할표' });
  for (const x of view.역할공개 || []) {
    표.appendChild(요소('div', {
      class: 'mf-역할칸' + (x.역할 === '마피아' ? ' 마피아' : '') + (x.살아있나 ? '' : ' 죽음')
    }, [
      요소('span', { class: 'mf-역할이름', text: x.name }),
      요소('span', { class: 'mf-역할글', text: x.역할 })
    ]));
  }
  el.appendChild(표);
  el.appendChild(진행기록칸(view.진행기록));
  void 팀;
}

// ── 날짜별 진행기록 (끝난 뒤에만 서버가 보낸다) ──────────────
// 몰래 = 게임 중에는 아무도 몰랐던 밤의 일(마피아가 노린 사람, 의사·경찰의 행동). 색을 달리해 보여준다.
function 진행기록칸(날들 = []) {
  const wrap = 요소('div', { class: 'mf-진행기록' });
  for (const d of 날들 || []) {
    wrap.appendChild(요소('div', { class: 'mf-날' }, [
      요소('div', { class: 'mf-날제목', text: `${d.day}일차` }),
      ...d.줄들.map(x => 요소('div', { class: 'mf-날줄' + (x.몰래 ? ' 몰래' : ''), text: x.글 }))
    ]));
  }
  return wrap;
}
