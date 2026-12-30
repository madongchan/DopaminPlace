// 서버 시계 맞추기 — 리듬게임처럼 TV와 휴대폰이 같은 순간을 알아야 할 때 쓴다.
// 서버에 시각을 다섯 번 물어 왕복이 가장 짧았던 것으로 차이를 잡는다.
// performance.now() 를 기준으로 삼아, 도중에 기기 시계가 바뀌어도 흔들리지 않는다.
let 차이 = Date.now() - performance.now();        // 아직 못 맞췄으면 기기 시계를 그대로 믿는다

export function 서버시각() { return performance.now() + 차이; }

export async function 시계맞추기(번수 = 5) {
  let 최단 = Infinity;
  for (let i = 0; i < 번수; i++) {
    try {
      const 보냄 = performance.now();
      const 서버 = Number(await (await fetch('/time', { cache: 'no-store' })).text());
      const 받음 = performance.now();
      if (Number.isFinite(서버) && 받음 - 보냄 < 최단) { 최단 = 받음 - 보냄; 차이 = 서버 - (보냄 + 받음) / 2; }
    } catch { /* 한 번 실패해도 다음 것으로 맞춘다 */ }
  }
}
