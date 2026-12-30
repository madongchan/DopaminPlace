// 효과음 — 큰 화면(TV)에서만 쓴다 (SPEC 9장). 휴대폰·진행자 화면에서 import 하지 않는다.
//
// 음원 파일 없이 브라우저가 소리를 만든다(WebAudio). 그래서 권리 문제가 없다.
// 화면을 그리는 함수에서 부르지 않는다 — 입력마다 다시 그려져 소리가 겹친다.
// 새 뷰가 올 때 직전 값과 비교해 '바뀐 순간'에만 낸다(소리듣기).
//
// 진행에 꼭 필요한 소리만 둔다: 휴대폰 볼 차례, 리듬게임 반주(rhythm/screen.js).
// 승리·정답·처형 같은 연출음은 사람들 반응과 말소리를 가려서 뺐다.
let ctx = null, 모음 = null, 끔 = false;

// 브라우저는 클릭 전에는 소리를 막는다. 클릭·키 입력 때 한 번 불러 연다.
export function 소리열기() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    모음 = ctx.createGain();
    모음.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
// 지금 소리를 낼 수 있으면 { ctx, 모음 }. 멈춘 시계에 예약하면 클릭하는 순간 한꺼번에 울린다.
export function 소리틀() { return ctx?.state === 'running' ? { ctx, 모음 } : null; }
export function 효과음끄고켜기() { 끔 = !끔; if (모음) 모음.gain.value = 끔 ? 0 : 1; }

// 음 하나. 때 = AudioContext 시각(초), 길이·어택 = ms
export function 음(때, 파형, f0, f1, 길이, 어택, 크기, 나갈곳 = 모음) {
  const o = ctx.createOscillator(), g = ctx.createGain(), 끝 = 때 + 길이 / 1000;
  o.type = 파형;
  o.frequency.setValueAtTime(f0, 때);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, 끝);
  g.gain.setValueAtTime(0.0001, 때);
  g.gain.linearRampToValueAtTime(크기, 때 + 어택 / 1000);
  g.gain.exponentialRampToValueAtTime(0.001, 끝);
  o.connect(g).connect(나갈곳);
  o.start(때);
  o.stop(끝 + 0.02);
}
// 소리마다 [파형, 처음Hz, 끝Hz, 시작ms, 길이ms, 어택ms, 크기] — 사운드 디렉터가 정한 값
const 소리표 = {
  차례:     [['sine', 660, 660, 0, 120, 5, .25], ['sine', 990, 990, 130, 220, 5, .25]]
};

function 내기(이름) {
  if (끔 || !소리틀()) return;
  const t = ctx.currentTime + 0.01;
  for (const [파형, f0, f1, 시작, 길이, 어택, 크기] of 소리표[이름]) 음(t + 시작 / 1000, 파형, f0, f1, 길이, 어택, 크기);
}

// 이 단계로 들어가면 '휴대폰을 볼 차례'를 알린다
const 차례단계 = {
  liar: ['확인', '투표', '맞히기'], chosung: ['input'], telepathy: ['input'],
  mafia: ['지목투표', '찬반투표'], nunchi: ['진행']
};

let 앞 = null;                 // 직전 뷰에서 기억할 것만
export function 소리듣기(c) {
  const v = c?.phase === 'playing' ? c.view : null;
  const 지금 = v && { 판: c.playId, phase: v.phase, 라운드: v.round ?? v.판 ?? v.day, 재투표: !!v.재투표 };
  const 전 = 앞;
  앞 = 지금;
  // 처음 받은 뷰(새로고침·재접속)와 새 판의 첫 뷰에서는 기억만 한다
  if (!지금 || 전?.판 !== 지금.판) return;
  const 바뀜 = 지금.phase !== 전.phase || 지금.라운드 !== 전.라운드 || 지금.재투표 !== 전.재투표;
  if (바뀜 && 차례단계[c.gameId]?.includes(v.phase)) 내기('차례');
}
