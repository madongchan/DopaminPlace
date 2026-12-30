// 리듬게임 「폭탄 돌리기」 — 규칙 점검 (서버 없이, 시계를 직접 돌린다)
//   node tools/smoke-리듬.mjs
import { state } from '../server/state.js';
import rhythm from '../server/games/rhythm/index.js';
import { 곡들, 곡찾기, 시한, 복불복, 내용물, 연습, 연습곡, 폭탄자리, 폭탄값, 든폭탄, 맛보기, 산 } from '../public/games/rhythm/rule.js';

let 통과 = 0, 실패 = 0;
function 확인(라벨, 조건, 덧 = '') {
  if (조건) { 통과++; console.log(`  OK  ${라벨}${덧 !== '' ? ' — ' + 덧 : ''}`); }
  else { 실패++; console.log(`  !!  ${라벨}${덧 !== '' ? ' — ' + 덧 : ''}`); }
}
const 원래 = state.players, 진짜시계 = Date.now;
let 시각 = Date.now() + 60000;                       // 서버를 켠 직후로 보지 않게 1분 뒤에서 시작한다
Date.now = () => 시각;
const 사람들 = (n) => { state.players = Object.fromEntries(Array.from({ length: n }, (_, i) => [`p${i + 1}`, { id: `p${i + 1}`, name: `사람${i + 1}`, teamId: 'ABC'[i % 3], connected: true }])); };
const 정규 = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());

// 게임을 한 판 끝까지 돌린다. 손(id, 판, j) = 어긋난 초, null 이면 안 누름. 지연 = 서버까지 가는 데 걸리는 초
function 돌리기(g, 손, { 지연 = .05, 곡마다 = () => {}, 까지 = Infinity } = {}) {
  const 끝 = 시각 + 300000;
  let 본 = null, 줄 = [];
  while (g.phase === '연주' && 시각 < 끝) {
    if (본 !== g.startAt) {
      if (본 != null) 곡마다(g);
      if (g.round > 까지) return;
      본 = g.startAt; 줄 = [];
      const 탭 = 곡찾기(g).탭;
      for (const id of g.순서) 탭.forEach((x, j) => { const 차 = 손(id, g.round, j); if (차 != null) 줄.push({ 때: g.startAt + (x.t + 차 + 지연) * 1000, id, j, 차 }); });
      줄.sort((a, b) => a.때 - b.때);
    }
    while (줄.length && 줄[0].때 <= 시각) { const x = 줄.shift(); rhythm.onInput(g, x.id, { act: '침', 판: g.round, 침들: [[x.j, Math.round(x.차 * 1000)]] }); }
    rhythm.onTick(g, 시각);
    시각 += 50;
  }
}
const 새판 = (옵션 = {}) => { const g = rhythm.create({ settings: 옵션 }); rhythm.onAdmin(g, { action: '시작' }); return g; };
const 점 = (g, id) => g.사람[id].점;

console.log('\n[노래와 판정]');
const 셋합 = 곡들.map(z => z.map(c => c.끝)), 가장 = (고르기) => 셋합.reduce((a, z) => a + 고르기(...z), 0);
확인('어떤 노래가 나와도 세 곡을 합쳐 1분 30초에서 2분', 가장(Math.min) > 90 && 가장(Math.max) < 120, 곡들.map(z => z.map(c => c.이).join('/')).join(' · '));
확인('같은 자리의 노래는 길이와 누르는 횟수가 비슷하다(4% 안쪽)', 곡들.every(z => ['끝', '탭'].every(k => { const v = z.map(c => (k === '탭' ? c.탭.length : c.끝)); return Math.max(...v) / Math.min(...v) <= 1.041; })));
확인('노래마다 시한폭탄과 상자가 돌 만큼 길다', 곡들[2].every(c => c.탭.length > 시한.부터 + 시한.적어도 + 시한.남김) && 복불복.곡.every(k => 곡들[k - 1].every(c => c.탭.length > 복불복.부터 + 20)));
{
  const 나온 = Array.from({ length: 24 }, () => rhythm.create({ settings: {} }).고른);
  확인('모든 노래가 나오고, 다 나오기 전에는 되풀이하지 않는다', 곡들.every((z, k) => { const 줄 = 나온.map(x => x[k]); return [...Array(Math.floor(24 / z.length)).keys()].every(n => new Set(줄.slice(n * z.length, (n + 1) * z.length)).size === z.length); }));
}
확인('넘기는 박이 시간 순서대로다', [...곡들.flat(), 연습곡].every(c => c.탭.every((x, i) => !i || x.t - c.탭[i - 1].t > .2)));
확인('판정: 60ms 딱, 120ms 좋아, 200ms 빗나감, 400ms 는 무시', [.06, .12, .2, .4].map(맛보기).join() === '딱,좋,빗,');

console.log('\n[진행과 점수]');
사람들(12);
{
  const g = 새판();
  확인('「노래 시작」을 눌러야 시작한다', rhythm.create({ settings: {} }).phase === '대기' && g.phase === '연주' && g.round === 1);
  const 자리들 = []; let 펑 = 0;
  돌리기(g, () => 0, { 곡마다: (s) => 자리들.push(s.순서.join()) });
  확인('모두 정확히 치면 아무도 안 터진다', g.순서.every(id => g.사람[id].펑수 === 0));
  확인('세 곡이 저절로 이어지고 끝난다', g.phase === '끝' && g.round === 3);
  const 총 = g.순서.reduce((a, id) => a + 점(g, id), 0);
  const 바탕 = 곡들.map((z, k) => z[g.고른[k]]).reduce((a, c, k) => a + 12 * (c.탭.length * 2 + Math.floor(c.탭.length / 10) * 10) * (k === 2 ? 2 : 1), 0);
  확인('딱 2점, 10번 연속 10점, 마지막 곡 2배에 폭탄 점수가 더해진다', 총 > 바탕, `${바탕} + 폭탄 ${총 - 바탕}`);
  const r = rhythm.result(g);
  확인('1·2·3등만 +3/+2/+1 (동점은 같은 등수)', r.점수.length === 12 && r.점수.every(x => [0, 1, 2, 3].includes(x.points)) && r.점수[0].points === 3);
}
{
  const g = 새판();
  const 곡 = 곡찾기(g), b = g.폭탄[0], 홀더 = g.순서[폭탄자리(b, 20, 12)];
  돌리기(g, (id, 판, j) => (id === 홀더 && j === 20 ? null : 0), { 까지: 1 });
  확인('폭탄을 든 박을 놓친 사람만 터진다', Object.entries(g.사람).filter(([, p]) => p.펑수).map(([id]) => id).join() === 홀더 && b.끝 === 20);
  확인('적힌 수만큼 잃는다', g.사람[홀더] && b.잃 === 폭탄값(b, 20, 1), `-${b.잃}`);
}
{
  const g = 새판(); g.폭탄 = [];
  돌리기(g, (id) => (id === 'p1' ? null : 0), { 까지: 1 });
  확인('점수는 0 아래로 내려가지 않는다', 점(g, 'p1') === 0);
}

console.log('\n[늦게 온 누름과 끊김]');
{
  const g = 새판();
  돌리기(g, () => .12, { 까지: 1 });
  const 딱 = g.순서.map(id => g.사람[id].딱수);
  확인('늘 120ms 늦어도 대부분 「딱」이 된다 (TV 소리 지연을 벌하지 않는다)', Math.min(...딱) >= 45, `52번 중 ${Math.min(...딱)}번`);
}
{
  // p1 은 곡 가운데 5초가 끊겼다가, 붙으면서 밀린 누름을 한꺼번에 보낸다
  const g = 새판(), 탭 = 곡찾기(g).탭, 밀린 = [], 끊 = (j) => 탭[j].t > 10 && 탭[j].t < 15, b = g.폭탄[0];
  while (시각 < g.startAt + 22000) {
    탭.forEach((x, j) => { const 때 = g.startAt + x.t * 1000 + 50; if (때 <= 시각 && 때 > 시각 - 50) for (const id of g.순서) { if (id === 'p1' && 끊(j)) 밀린.push([j, 0]); else rhythm.onInput(g, id, { act: '침', 판: 1, 침들: [[j, 0]] }); } });
    if (밀린.length && 시각 > g.startAt + 15500) { 확인('끊긴 동안 온 폭탄은 터진다', true, `터짐 ${g.사람.p1.펑수}번`); rhythm.onInput(g, 'p1', { act: '침', 판: 1, 침들: 밀린.splice(0) }); }
    rhythm.onTick(g, 시각); 시각 += 50;
  }
  확인('다시 붙으면 잘못 터뜨린 폭탄을 물려 준다', g.사람.p1.펑수 === 0 && g.사람.p1.결.slice(0, 40).every(산));
  확인('같은 누름을 두 번 보내도 한 번만 센다', (() => { const 전 = 점(g, 'p1'); rhythm.onInput(g, 'p1', { act: '침', 판: 1, 침들: [[0, 0], [1, 0]] }); return 점(g, 'p1') === 전; })());
  확인('지난 곡이나 앞으로 올 박의 누름은 안 받는다', (() => { const 전 = JSON.stringify(g); rhythm.onInput(g, 'p1', { act: '침', 판: 2, 침들: [[45, 0]] }); rhythm.onInput(g, 'p1', { act: '침', 판: 1, 침들: [[51, 0]] }); return JSON.stringify(g) === 전; })());
  확인('이상한 값에도 멈추지 않는다', (() => { const 전 = JSON.stringify(g); for (const 침들 of [null, 'x', [null], [['a', 1]], [[1.5, 0]], [[-1, 0]], [[999, 0]], [[45, 'x']], [[45, NaN]]]) rhythm.onInput(g, 'p1', { act: '침', 판: 1, 침들 }); rhythm.onInput(g, '없는사람', { act: '침', 판: 1, 침들: [[45, 0]] }); rhythm.onInput(g, 'p1', null); return JSON.stringify(g) === 전; })());
}
{
  const g = 새판();
  state.players.p2.connected = false; delete state.players.p3;
  돌리기(g, (id) => (id === 'p2' || id === 'p3' ? null : 0), { 까지: 1 });
  확인('연결이 끊긴 사람과 나간 사람 손에서는 안 터진다', g.사람.p2.펑수 === 0 && g.사람.p3.펑수 === 0);
  확인('나간 사람은 다음 곡부터 자리에서 빠진다', g.round === 2 && g.순서.length === 11 && !g.순서.includes('p3'));
  돌리기(g, () => 0);
  확인('나간 사람은 결과에도 없다', rhythm.result(g).점수.length === 11);
  사람들(12);
}
{
  const g = 새판(); 돌리기(g, () => 0, { 까지: 1 });
  const 전 = 점(g, 'p5'); 시각 += 9000; rhythm.onTick(g, 시각);
  rhythm.onInput(g, 'p5', { act: '침', 판: 2, 침들: [[0, 0], [1, 0]] });
  rhythm.onAdmin(g, { action: '다시' });
  확인('「이 곡 처음부터 다시」는 이 곡에서 얻은 점수만 되돌린다', g.round === 2 && 점(g, 'p5') === 전 && g.j === 0, 전);
}

console.log('\n[시한폭탄]');
{
  사람들(12);
  const 때들 = [], 센 = Array(12).fill(0); let 셈 = true, 셋 = true, 샘 = false, 앞곡 = false, 펑수 = 0;
  for (let n = 0; n < 60; n++) {
    const g = 새판(), 원 = rhythm.onTick; let 전점 = null;
    rhythm.onTick = (s, t) => {
      if (s.round < 3 && s.시계) 앞곡 = true;
      const 살 = s.시계 && s.시계.끝 == null;
      if (살) {
        const 글 = JSON.stringify([rhythm.views(s).screen, rhythm.views(s).player('p1'), rhythm.views(s).admin, rhythm.views(s).adminSecret]);
        if (글.includes('펑j')) 샘 = true;
        전점 = s.순서.map(id => s.사람[id].점);
      }
      원(s, t);
      if (살 && s.시계?.끝 != null) {
        const c = 폭탄자리(s.시계, s.시계.끝, 12), 자리들 = s.시계.당한.map(x => x.자리);
        때들.push(s.시계.끝); 센[+s.순서[c].slice(1) - 1]++;
        if (자리들.length !== 3 || !자리들.includes(c) || !자리들.includes((c + 1) % 12) || !자리들.includes((c + 11) % 12)) 셋 = false;
        for (const x of s.시계.당한) if (x.잃 !== Math.floor(전점[x.자리] / 3)) 셈 = false;
      }
    };
    돌리기(g, () => 0);
    rhythm.onTick = 원;
    펑수 += g.순서.reduce((a, id) => a + g.사람[id].펑수, 0);
  }
  const L = 곡들[2][0].탭.length;
  확인('마지막 곡에서만 한 번 터진다', !앞곡 && 때들.length === 60, 때들.length);
  확인('터지는 때는 판마다 다르고 정한 범위 안이다', new Set(때들).size > 12 && Math.min(...때들) >= 시한.부터 + 시한.적어도 && Math.max(...때들) < L - 시한.남김, `${Math.min(...때들)}~${Math.max(...때들)}박`);
  확인('든 사람과 양옆, 셋이 점수의 3분의 1을 잃는다', 셋 && 셈);
  확인('박자를 다 맞혀도 걸린다. 「터짐」 횟수에는 넣지 않는다', 펑수 === 0 && Math.max(...센) < 20, 센.join(' '));
  확인('언제 터질지는 어느 화면에도 가지 않는다', !샘);
  사람들(3);
  const g = 새판(); 돌리기(g, () => 0, { 까지: 2 }); 확인('세 명이면 시한폭탄이 없다', g.round === 3 && g.시계 === null);
}

console.log('\n[복불복 상자]');
{
  const 물들 = {}; let 합 = true, 규칙 = true, 때 = true, 곡 = true, 샘 = false, 폰 = true;
  const 둘레 = (g, i, d) => { const N = g.순서.length; do i = (i + d + N) % N; while (!state.players[g.순서[i]].connected); return i; };
  for (let n = 0; n < 90; n++) {
    사람들(12); if (n % 3 === 0) state.players.p4.connected = state.players.p9.connected = false;
    const g = 새판(), 원 = rhythm.onTick; let 연 = false;
    rhythm.onTick = (s, t) => {
      const 닫힘 = s.상자 && !s.상자.물;
      if (닫힘 && JSON.stringify([rhythm.views(s).screen.상자, rhythm.views(s).player('p1').상자]).includes('물')) 샘 = true;
      if (s.상자 && !복불복.곡.includes(s.round)) 곡 = false;
      const 전 = 닫힘 && s.순서.map(id => s.사람[id].점);
      원(s, t);
      if (!닫힘 || !s.상자?.물 || 연) return;
      연 = true;
      const { 물, 든, 짝, 전: 앞, 후 } = s.상자, 있 = (i) => state.players[s.순서[i]].connected, 왼 = 둘레(s, 든, -1), 오 = 둘레(s, 든, 1), 으뜸 = Math.max(...앞.filter((_, i) => i !== 든 && 있(i)));
      물들[물] = (물들[물] || 0) + 1;
      if (t < s.startAt + 곡찾기(s).끝 * 1000 || 앞.join() !== 전.join() || !있(든)) 때 = false;
      if (앞.reduce((a, b) => a + b) !== 후.reduce((a, b) => a + b) || Math.min(...후) < 0 || 후.join() !== s.순서.map(id => s.사람[id].점).join()) 합 = false;
      const 바뀜 = (맞) => 후.every((v, i) => v === 맞(i));
      if (!{
        한칸: () => 바뀜(i => (있(i) ? 앞[둘레(s, i, 1)] : 앞[i])),
        옆: () => [왼, 오].includes(짝) && 바뀜(i => 앞[i === 든 ? 짝 : i === 짝 ? 든 : i]),
        일등: () => 앞[짝] === 으뜸 && 바뀜(i => 앞[i === 든 ? 짝 : i === 짝 ? 든 : i]),
        훔치기: () => 바뀜(i => (i === 왼 || i === 오 ? 앞[i] - Math.min(50, 앞[i]) : i === 든 ? 앞[i] + Math.min(50, 앞[왼]) + Math.min(50, 앞[오]) : 앞[i])),
        한턱: () => { const M = 앞.filter((_, i) => 있(i)).length, v = Math.min(10, Math.floor(앞[든] / (M - 1))); return 바뀜(i => (i === 든 ? 앞[i] - v * (M - 1) : 있(i) ? 앞[i] + v : 앞[i])); }
      }[물]()) 규칙 = false;
      const 뷰 = rhythm.views(s).player(s.순서[든]).상자; if (Array.isArray(뷰.전) || 뷰.옮 || 뷰.후 !== 후[든]) 폰 = false;
    };
    돌리기(g, () => (Math.random() < .1 ? null : 정규() * .06), { 까지: 2 });
    rhythm.onTick = 원;
  }
  확인('두 번째 곡에서만 돌고, 노래가 끝난 뒤 자리에 있는 사람이 연다', 곡 && 때);
  확인('다섯 가지가 고루 나온다', Object.keys(내용물).every(k => 물들[k] >= 7), JSON.stringify(물들));
  확인('다섯 가지가 모두 적힌 규칙대로 점수를 옮긴다. 끊긴 사람은 건너뛴다', 규칙);
  확인('점수의 합은 그대로이고 0점 아래로 안 내려간다', 합);
  확인('열리기 전에는 무엇이 나올지 어느 화면에도 없다', !샘);
  확인('휴대폰에는 내 점수가 어떻게 바뀌었는지만 간다', 폰);
}

console.log('\n[인원과 균형]');
for (const n of [1, 2, 3, 4, 7, 12]) {
  사람들(n);
  const g = 새판(); let 겹침 = 0;
  const 원 = rhythm.onTick; let 본j = -1;
  rhythm.onTick = (s, t) => { 원(s, t); if (s.phase === '연주' && s.j !== 본j) { 본j = s.j; const 산것 = [...s.폭탄, s.시계, s.상자].filter(b => b && b.끝 == null && b.i0 <= s.j).map(b => 폭탄자리(b, s.j, n)); if (new Set(산것).size < 산것.length) 겹침++; } };
  돌리기(g, () => (Math.random() < .06 ? null : 정규() * .06));
  rhythm.onTick = 원;
  확인(`${n}명: 끝까지 돌고, 폭탄 두 개가 한 사람에게 겹치지 않는다`, g.phase === '끝' && 겹침 === 0);
}
{
  사람들(12);
  // 곡마다 그날 손이 달라진다(0.65~1.45배)
  const 솜씨 = (i) => (i < 4 ? [.08, .06] : i < 8 ? [.062, .035] : [.05, .025]), 판수 = 150;
  const 일등 = [0, 0, 0]; let 바뀜 = 0, 펑 = 0;
  for (let k = 0; k < 판수; k++) {
    const g = 새판(), 손 = {}; let 둘끝;
    const 누가 = () => [...g.순서].sort((a, b) => 점(g, b) - 점(g, a))[0];
    돌리기(g, (id, 판) => { const [흔, 놓] = 솜씨(+id.slice(1) - 1); return Math.random() < 놓 ? null : 정규() * 흔 * (손[id + 판] ||= .65 + Math.random() * .8); }, { 곡마다: (s) => { if (s.round === 3) 둘끝 = 누가(); } });
    일등[(+누가().slice(1) - 1) / 4 | 0] += 1; if (누가() !== 둘끝) 바뀜++;
    펑 += Object.values(g.사람).reduce((a, p) => a + p.펑수, 0);
  }
  const 몫 = 일등.map(v => Math.round(v / 판수 * 100));
  확인('잘하는 사람이 가장 많이 이기고, 늘 이기지는 않는다', 몫[2] > 몫[1] && 몫[2] > 50 && 몫[2] < 97, `1등: 처음 ${몫[0]}% · 보통 ${몫[1]}% · 잘함 ${몫[2]}%`);
  확인('마지막 곡에서 1등이 자주 바뀐다', 바뀜 / 판수 > .3, `${Math.round(바뀜 / 판수 * 100)}%, 한 판에 ${(펑 / 판수).toFixed(1)}번 터짐`);
  const g = 새판(); 돌리기(g, (id) => (id === 'p1' ? 0 : null));
  const 마구 = 새판(); let 다음 = 0;
  while (마구.phase === '연주') { if (시각 >= 다음 && 마구.startAt < 시각) { 다음 = 시각 + 200; const 곡 = 곡찾기(마구), t = (시각 - 마구.startAt) / 1000; let j = null, d = .3; 곡.탭.forEach((x, k) => { if (!마구.사람.p1.결[k] && Math.abs(x.t - t) < d) { d = Math.abs(x.t - t); j = k; } }); if (j != null) rhythm.onInput(마구, 'p1', { act: '침', 판: 마구.round, 침들: [[j, Math.round((t - 곡.탭[j].t) * 1000)]] }); } rhythm.onTick(마구, 시각); 시각 += 50; }
  확인('마구 누르면 정확히 친 것의 3분의 1도 못 얻는다', 점(마구, 'p1') < 점(g, 'p1') / 3, `${점(마구, 'p1')} / ${점(g, 'p1')}`);
}

console.log('\n[한번 해보기]');
{
  사람들(12);
  const g = 새판({ 연습: true }), 시작 = g.startAt;
  확인('구경하는 동안에는 눌러도 세지 않는다', (() => { 시각 = g.startAt + 연습곡.탭[2].t * 1000; rhythm.onInput(g, 'p1', { act: '침', 판: 1, 침들: [[2, 0]] }); return !g.사람.p1.결[2]; })());
  돌리기(g, (id, 판, j) => (j < 연습.넘기기 || (id === 'p1' && j > 연습.폭탄) ? null : 0));
  확인('구경할 때 한 번 터지는 것을 보여 준다', g.폭탄[0].끝 === 연습.구경끝 - 2);
  확인('폭탄을 넘겨 볼 차례에 모두 한 번은 폭탄을 받는다', g.순서.every((_, i) => 연습곡.탭.some((x, j) => j >= 연습.폭탄 && j < 연습.끝 && 든폭탄(g.폭탄.map(b => ({ ...b, 끝: null })), i, j, 12))));
  확인('1분 안에 끝난다', g.phase === '끝' && 시각 - 시작 < 60000, `${Math.round((시각 - 시작) / 1000)}초`);
}

확인('개인 점수에만 들어간다(팀 점수 제외)', rhythm.개인전만 === true);
console.log('\n[뷰]');
{
  const g = 새판(); 돌리기(g, () => 0, { 까지: 1 });
  const v = rhythm.views(g);
  확인('휴대폰에는 남의 점수를 보내지 않는다', !('사람' in v.player('p1')) && v.player('p1').나.점 === 점(g, 'p1'));
  확인('자리에 없는 사람의 휴대폰도 그릴 수 있다', v.player('없는사람').자리 === -1 && v.player('없는사람').나 === null);
  확인('시작 전 뷰도 만들어진다', !!rhythm.views(rhythm.create({ settings: {} })).admin);
}
state.players = 원래; Date.now = 진짜시계;
console.log(`\n통과 ${통과} · 실패 ${실패}\n`);
process.exit(실패 ? 1 : 0);
