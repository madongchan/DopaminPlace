// 리듬게임 「폭탄 돌리기」 (개인전, 5분) — SPEC 5-추가
//
// 노래에 맞춰 모두가 동시에 옆 사람에게 공을 넘긴다. 공 사이에 폭탄이 섞여 돈다.
// 폭탄은 넘길 때마다 숫자가 커진다. 넘기면 그만큼 얻고, 박자를 놓치면 터져서 그만큼 잃는다.
//
// 시계: 서버는 곡이 언제 시작하는지(startAt)만 정하고, TV와 휴대폰은 서버 시각에 맞춰(js/clock.js) 스스로 흐른다.
//       휴대폰은 누를 때마다 「몇 번째 박에서 얼마나 어긋났는지」를 보낸다. 판정과 점수는 여기서 정한다.
// 늦게 온 누름: 와이파이가 끊겼다 붙으면 밀린 누름이 한꺼번에 온다. 같은 곡이면 받아 주고, 잘못 터뜨린 폭탄은 물려 준다.
import { state } from '../../state.js';
import {
  폭, 쉼, 준비, 시한, 복불복, 내용물, 곡들, 연습, 몇곡, 곡찾기, 곱찾기,
  폭탄자리, 폭탄값, 든폭탄, 산, 맛보기, 밀림따라가기, 얻기, 상
} from '../../../public/games/rhythm/rule.js';

const 순위점수 = [3, 2, 1];
const 오는시간 = .16;                    // 누름이 휴대폰에서 서버까지 오는 데 주는 여유(초)
const 켠시각 = Date.now();               // 서버가 꺼져 있던 동안의 박은 아무도 벌하지 않는다

// 자리마다 아직 안 나온 노래. 다 나올 때까지 같은 노래가 다시 나오지 않는다
const 안나온 = 곡들.map(() => []);
function 노래뽑기() {
  return 안나온.map((줄, k) => {
    if (!줄.length) 줄.push(...곡들[k].keys());
    return 줄.splice(Math.floor(Math.random() * 줄.length), 1)[0];
  });
}

export default {
  id: 'rhythm',
  name: '폭탄 돌리기',
  type: 'solo',
  minPlayers: 2,
  maxPlayers: 12,
  minutes: 5,
  color: '#E04BF0',
  개인전만: true,                       // 개인 점수에만 들어간다(팀 점수 제외)
  틱간격: 100,                           // 박자를 놓친 폭탄이 바로 터지게 (다른 게임은 1초)
  배점: [{ 메달: 1, 점: 3 }, { 메달: 2, 점: 2 }, { 메달: 3, 점: 1 }],
  점수표: [
    ['박자에 딱 맞춤', '게임 점수 2'],
    ['조금 어긋남', '게임 점수 1'],
    ['10번 연속으로 맞춤', '게임 점수 10'],
    ['폭탄을 넘김 / 터짐', '적힌 수만큼 + / −'],
    ['복불복 상자', '서로 바뀜'],
    ['마지막 곡', '게임 점수 2배'],
    ['시한폭탄이 터짐', '셋이 1/3씩 잃음'],
    ['게임 점수 1 · 2 · 3등', '+3 / +2 / +1']
  ],
  rules: [
    '다 같이 — 노래 박자에 맞춰 모두가 동시에 옆 사람에게 공을 넘깁니다.',
    '휴대폰 — 공이 동그라미에 닿는 순간 「넘겨!」를 누르세요.',
    '폭탄 — 넘길 때마다 숫자가 커집니다. 넘기면 그만큼 얻고, 놓치면 터져서 그만큼 잃습니다.',
    `${곡들.length}곡 — 갈수록 빨라집니다. 마지막 곡은 폭탄이 두 개이고 점수가 2배입니다.`,
    '복불복 상자 — 두 번째 곡에서 함께 돕니다. 노래가 끝난 순간 든 사람이 열고, 점수가 서로 바뀝니다.',
    '시한폭탄 — 마지막 곡에 섞입니다. 잘 넘겨도 시간이 다 되면 든 사람과 양옆까지 셋이 점수의 3분의 1을 잃습니다.'
  ],

  create(ctx) {
    const 연습판 = !!ctx?.settings?.연습;
    return {
      연습: 연습판,
      round: 0,
      고른: 연습판 ? [] : 노래뽑기(),   // 이번 판의 노래들. 곡 = 지금 노래
      곡: 0,
      총라운드: 몇곡(연습판),
      phase: '대기',            // 대기 → 연주(곡이 저절로 이어진다) → 끝
      startAt: null,            // 이번 곡이 시작되는 서버 시각
      j: 0,                     // 몇 번째 박까지 결과를 정했나
      순서: [],                 // 자리 순서대로 playerId
      사람: {},                 // { playerId: { 그림, 점, 딱수, 펑수, 연, 밀, 막j, 결: [박마다의 맛], 전 } }
      폭탄: [],
      시계: null,               // 마지막 곡의 시한폭탄 { i0, a, 펑j, 끝, 당한: [{ 자리, 잃 }] }. 펑j(언제 터지나)는 어느 화면에도 보내지 않는다
      상자: null,               // 복불복 상자 { i0, a }. 열리면 { 물, 든, 짝, 옮: [[준 자리, 받은 자리, 점수]], 전, 후 }가 붙는다
      큰: null,                 // 가장 최근에 터진 것 { 자리, j, 값 }
      다연: 0                   // 모두가 함께 맞춘 연속 횟수
    };
  },

  // 휴대폰은 아직 받았다는 답이 없는 누름을 모두 다시 보낸다. 이미 받은 것은 여기서 거른다.
  onInput(s, playerId, input) {
    if (s.phase !== '연주' || input?.act !== '침' || Number(input.판) !== s.round) return;
    if (!s.사람[playerId] || !s.순서.includes(playerId) || !Array.isArray(input.침들)) return;
    for (const 침 of input.침들.slice(-100)) if (Array.isArray(침)) 치기(s, playerId, 침[0], Number(침[1]) / 1000);
  },

  onAdmin(s, { action } = {}) {
    if (action === '시작' && s.phase === '대기') 곡열기(s, Date.now() + 준비 * 1000);
    if (action === '다시' && s.phase === '연주') {                           // 소리가 안 났을 때 이 곡을 처음부터
      for (const p of Object.values(s.사람)) Object.assign(p, p.전);
      s.round -= 1;
      곡열기(s, Date.now() + 준비 * 1000);
    }
  },

  onTick(s, now) {
    if (s.phase !== '연주') return;
    시계보기(s, now);
    매듭(s, now);
    상자열기(s, now);
    if (now < s.startAt + (곡찾기(s).끝 + (s.연습 ? 0 : s.상자 ? 복불복.쉼 : 쉼)) * 1000) return;
    if (s.round >= s.총라운드) s.phase = '끝';
    else 곡열기(s, now + 300);
  },

  views(s) {
    const 순위 = 순위내기(s), 위 = Object.fromEntries(순위.map(x => [x.id, x.rank]));
    const 공개 = { 연습: s.연습, round: s.round, 곡: s.곡, 총라운드: s.총라운드, phase: s.phase, startAt: s.startAt, N: s.순서.length };
    const 폭탄 = s.폭탄.map(({ i0, a, 끝 }) => ({ i0, a, 끝 }));
    const 시계 = s.시계 && { i0: s.시계.i0, a: s.시계.a, 끝: s.시계.끝, 당한: s.시계.당한 };
    const 부터 = Math.max(0, s.j - 2);
    return {
      screen: {
        ...공개, j: s.j, 부터, 폭탄, 시계, 상자: s.상자, 큰: s.큰, 다연: s.다연,
        사람: s.순서.map(id => {
          const p = s.사람[id];
          return { name: 이름(id), 그림: p.그림, 점: p.점, 딱수: p.딱수, 펑수: p.펑수, 위: 위[id], 결: p.결.slice(부터) };
        })
      },
      player: (pid) => {
        const p = s.사람[pid], 자리 = s.순서.indexOf(pid), 함 = s.상자;
        return {
          ...공개, 자리, 폭탄, 시계,
          상자: 함 && { i0: 함.i0, a: 함.a, 물: 함.물, 든: 함.든, 전: 함.전?.[자리], 후: 함.후?.[자리] },
          나: p ? { 그림: p.그림, 점: p.점, 연: p.연, 밀: p.밀, 막j: p.막j, 딱수: p.딱수, 펑수: p.펑수, 위: 위[pid] } : null
        };
      },
      admin: { ...공개, 순위: 순위.map(({ rank, name, 점, 딱수, 펑수 }) => ({ rank, name, 점, 딱수, 펑수 })) },
      adminSecret: {}
    };
  },

  result(s) {
    const 순위 = 순위내기(s);
    return {
      점수: 순위.map(x => ({ playerId: x.id, points: x.점 > 0 ? 순위점수[x.rank - 1] || 0 : 0, reason: `폭탄 돌리기 ${x.rank}위 (${x.점}점)` })),
      요약: { 순위: 순위.map(x => ({ 이름: x.name, 기록: `${x.점}점` })) }
    };
  }
};

// ══════════════════════════════════════════════════════════
function 이름(id) { return state.players[id]?.name || '(나감)'; }
// 나갔거나 연결이 끊긴 사람은 저절로 넘긴다. 없는 사람 손에서 폭탄이 터지면 안 된다
function 없음(id) { return !state.players[id] || state.players[id].connected === false; }

// j번째 박을 차(초)만큼 어긋나게 눌렀다. 휴대폰이 보낸 값은 믿지 않고 여기서 다시 판정한다
function 치기(s, playerId, j, 차) {
  const p = s.사람[playerId], 자리 = s.순서.indexOf(playerId), 탭 = 곡찾기(s).탭;
  if (!Number.isInteger(j) || !탭[j] || !Number.isFinite(차)) return;
  if (s.연습 && j < 연습.넘기기) return;                                   // 아직 구경하는 중
  if (Date.now() < s.startAt + (탭[j].t + 차) * 1000 - 500) return;        // 아직 오지 않은 박
  const 전 = p.결[j], 늦음 = 전 === '놓' || 전 === '자';
  if (전 && !늦음) return;
  const 맛 = 맛보기(차 - p.밀);
  if (!맛) return;
  p.밀 = 밀림따라가기(p.밀, 차);
  p.막j = Math.max(p.막j, j);
  p.결[j] = 맛;
  if (!산(맛)) { if (!늦음) p.연 = 0; return; }
  if (맛 === '딱') p.딱수 += 1;
  const 곱 = 곱찾기(s.연습, s.round), N = s.순서.length;
  if (!늦음) {
    const b = 든폭탄(s.폭탄, 자리, j, N);
    얻기(p, 맛, 곱, b ? 폭탄값(b, j, 곱) : 0);
    return;
  }
  p.점 += 상[맛] * 곱;
  const 터진 = s.폭탄.find(b => b.끝 === j && 폭탄자리(b, j, N) === 자리);
  if (터진) { p.점 += 터진.잃 + 폭탄값(터진, j, 곱); p.펑수 -= 1; 터진.잃 = 0; }
}

function 곡열기(s, startAt) {
  s.round += 1;
  s.곡 = s.고른?.[s.round - 1] ?? 0;
  s.phase = '연주';
  s.startAt = startAt;
  s.j = 0;
  s.폭탄 = [];
  s.시계 = null;
  s.상자 = null;
  s.큰 = null;
  s.다연 = 0;
  // 곡마다 자리를 섞는다. 자주 터뜨리는 사람 바로 다음 자리는 큰 폭탄을 못 받아 손해라서, 한 자리에 묶어 두면 불공평하다
  s.순서 = Object.keys(state.players);
  for (let i = s.순서.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [s.순서[i], s.순서[k]] = [s.순서[k], s.순서[i]];
  }
  for (const id of s.순서) {
    const p = s.사람[id] ||= { 그림: Object.keys(s.사람).length, 점: 0, 딱수: 0, 펑수: 0, 밀: 0 };   // 그림 = 동물. 자리가 바뀌어도 그대로다
    Object.assign(p, { 연: 0, 막j: -1, 결: [], 전: { 점: p.점, 딱수: p.딱수, 펑수: p.펑수 } });
  }
  if (s.연습) 떨구기(s, 3);
  else for (let k = 0; k < 곡찾기(s).폭탄 && k * 2 < s.순서.length; k++) 떨구기(s, 4 + k * 2);
  if (!s.연습 && 복불복.곡.includes(s.round) && s.순서.length >= 복불복.인원) s.상자 = { i0: 복불복.부터, a: 빈자리(s, 복불복.부터) };
  if (!s.연습 && s.round === 곡들.length && s.순서.length >= 시한.인원) {
    const 처음 = 시한.부터 + 시한.적어도, 늦어도 = 곡찾기(s).탭.length - 시한.남김;
    s.시계 = { i0: 시한.부터, a: 빈자리(s, 시한.부터), 펑j: 처음 + Math.floor(Math.random() * (늦어도 - 처음)), 끝: null, 당한: [] };
  }
}

// 폭탄은 다른 폭탄과 세 자리 넘게 떨어진 곳에 떨어진다. 사람이 적으면 떨어질 수 있는 만큼만 띄운다
function 떨구기(s, i0) {
  if (s.순서.length) s.폭탄.push({ i0, a: 빈자리(s, i0) });
}
function 빈자리(s, i0) {
  const N = s.순서.length;
  const 쓴 = [...s.폭탄, s.시계, s.상자].filter(b => b && b.끝 == null).map(b => 폭탄자리(b, i0, N));
  const 틈 = (i) => Math.min(N, ...쓴.map(v => Math.min((i - v + N) % N, (v - i + N) % N)));
  const 자리들 = [...Array(N).keys()], 바람 = Math.min(3, Math.max(...자리들.map(틈)));
  const 후보 = 자리들.filter(i => 틈(i) >= 바람);
  return 후보[Math.floor(Math.random() * 후보.length)];
}

// 시한폭탄은 박자와 상관없이 저절로 넘어간다. 시간이 다 된 순간 든 사람과 양옆이 함께 터진다 — 순전히 운이다
function 시계보기(s, now) {
  const b = s.시계;
  if (!b || b.끝 != null) return;
  const 박때 = s.startAt + 곡찾기(s).탭[b.펑j].t * 1000, N = s.순서.length;
  if (now < 박때) return;
  b.끝 = b.펑j;
  if (박때 < 켠시각 + 2000) return;                                         // 서버가 꺼져 있던 동안의 일은 없던 것으로 한다
  const 자리 = 폭탄자리(b, b.끝, N);
  for (const i of [자리, (자리 + 1) % N, (자리 + N - 1) % N]) {
    const p = s.사람[s.순서[i]];
    if (없음(s.순서[i])) continue;
    const 잃 = Math.floor(p.점 / 3);
    p.점 -= 잃;
    b.당한.push({ 자리: i, 잃 });
  }
}

// 노래가 끝나면 상자를 든 사람이 연다. 무엇이 나올지는 이때 정하므로 미리 샐 수 없다
function 상자열기(s, now) {
  const b = s.상자, 곡 = 곡찾기(s), N = s.순서.length;
  if (!b || b.물) return;
  const 열때 = s.startAt + (곡.끝 + 복불복.열기) * 1000;
  if (now < 열때) return;
  const 있는 = s.순서.map((_, i) => i).filter(i => !없음(s.순서[i])), M = 있는.length;
  if (M < 2 || 열때 < 켠시각 + 2000) { s.상자 = null; return; }                // 서버가 꺼져 있던 동안의 일은 없던 것으로 한다
  let 든 = 폭탄자리(b, 곡.탭.length - 1, N);
  while (!있는.includes(든)) 든 = (든 + N - 1) % N;                           // 든 사람이 없으면 다음 사람이 연다
  const 점 = (i) => s.사람[s.순서[i]].점, 아무 = (이) => 이[Math.floor(Math.random() * 이.length)];
  const k = 있는.indexOf(든), 양옆 = [...new Set([있는[(k + 1) % M], 있는[(k + M - 1) % M]])];
  const 바꿈 = (i) => { b.짝 = i; return [[든, i, 점(든)], [i, 든, 점(i)]]; };
  b.물 = 아무(Object.keys(내용물));
  b.든 = 든;
  b.옮 = {
    한칸: () => 있는.map((i, n) => [i, 있는[(n + M - 1) % M], 점(i)]),
    옆: () => 바꿈(아무(양옆)),
    일등: () => 바꿈(있는.filter(i => i !== 든).reduce((a, i) => (점(i) > 점(a) ? i : a))),
    훔치기: () => 양옆.map(i => [i, 든, Math.min(50, 점(i))]),
    한턱: () => 있는.filter(i => i !== 든).map(i => [든, i, Math.min(10, Math.floor(점(든) / (M - 1)))])
  }[b.물]();
  b.전 = s.순서.map((_, i) => 점(i));
  b.후 = [...b.전];
  for (const [준, 받은, v] of b.옮) { b.후[준] -= v; b.후[받은] += v; }
  s.순서.forEach((id, i) => { s.사람[id].점 = b.후[i]; });
}

// 지나간 박의 결과를 정한다. 누르지 않은 사람은 놓친 것이고, 그 손에 폭탄이 있으면 터진다
function 매듭(s, now) {
  const 탭 = 곡찾기(s).탭, 곱 = 곱찾기(s.연습, s.round), N = s.순서.length;
  for (; s.j < 탭.length; s.j++) {
    const j = s.j, 박때 = s.startAt + 탭[j].t * 1000;
    const 든이 = s.순서.filter((_, i) => 든폭탄(s.폭탄, i, j, N));
    const 밀 = Math.max(0, ...든이.map(id => s.사람[id].밀));
    if (now < 박때 + (폭.좋 + 오는시간 + 밀) * 1000) return;

    const 구경 = s.연습 && j < 연습.넘기기, 봐줌 = 박때 < 켠시각 + 2000;
    let 모두 = !구경;
    s.순서.forEach((id, i) => {
      const p = s.사람[id];
      if (!p.결[j]) {
        const 저절로 = 봐줌 || 없음(id) || (구경 && !(j === 연습.구경끝 - 2 && 든폭탄(s.폭탄, i, j, N)));
        p.결[j] = 저절로 ? '자' : '놓';
        if (!저절로) p.연 = 0;
      }
      if (!산(p.결[j]) && p.결[j] !== '자') 모두 = false;
    });
    s.다연 = 모두 ? s.다연 + 1 : 0;

    for (const b of s.폭탄) {
      if (b.끝 != null || j < b.i0) continue;
      const 자리 = 폭탄자리(b, j, N), p = s.사람[s.순서[자리]];
      if (산(p.결[j]) || p.결[j] === '자') continue;
      const 값 = 폭탄값(b, j, 곱);
      b.끝 = j;
      b.잃 = Math.min(p.점, 값);
      p.점 -= b.잃;
      p.펑수 += 1;
      s.큰 = { 자리, j, 값 };
      if (s.연습 ? !구경 && j + 6 < 연습.끝 : j + 8 < 탭.length) 떨구기(s, j + (s.연습 ? 4 : 6));
    }
    // 연습에서 폭탄을 넘겨 볼 차례 — 모두 몇 번씩 받아 보게 여러 개를 돌린다
    if (s.연습 && j === 연습.폭탄 - 연습.사이) for (let k = 0; k < Math.max(1, Math.min(4, N / 3 | 0)); k++) 떨구기(s, 연습.폭탄);
  }
}

// 점수가 같으면 「딱」이 많은 사람이 위다. 그것도 같으면 같은 등수
function 순위내기(s) {
  const 줄 = s.순서.filter(id => state.players[id]).map(id => ({ id, name: 이름(id), ...s.사람[id] }));
  줄.sort((a, b) => b.점 - a.점 || b.딱수 - a.딱수);
  줄.forEach((x, i) => {
    const 앞 = 줄[i - 1];
    x.rank = 앞 && 앞.점 === x.점 && 앞.딱수 === x.딱수 ? 앞.rank : i + 1;
  });
  return 줄;
}
