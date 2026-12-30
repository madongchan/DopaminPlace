// 리듬게임 「폭탄 돌리기」 — 큰 화면(TV)
// 노래는 여기서만 난다. 연주하는 동안에는 새 뷰가 와도 화면을 다시 만들지 않고, 달라진 것만 받아 그림에 옮긴다.
import { 요소, 비우기 } from '/js/components.js';
import { 서버시각, 시계맞추기 } from '/js/clock.js';
import { 소리틀 } from '/js/sound.js';
import { 곡찾기, 곱찾기, 곡들, 연습, 복불복, 내용물, 폭탄자리, 폭탄값, 든폭탄, 산 } from './rule.js';
import { 악단 } from './music.js';
import {
  그림준비, 덜움직임, 끼움, 섞, 난, 툭, 흰, 흐, 금, 금밝, 살, 붉, 성, 먹, 선색, 게임색,
  글, 큰글, 금면, 판면, 판, 줄테, 달굼, 동물, 잔, 폭단, 폭크, 숫자폭탄, 시계폭탄, 선물상자, 폭발, 공, 쏟음, 지난박, 북자리, 뜨거움
} from './draw.js';

const 너비 = 606, 높이 = 288;                // 그림판의 안쪽 크기. 실제 화면에는 크게 늘려 그린다
let 무대 = null;                              // 지금 도는 그림판 { 열쇠, 틀, 받기, 끄기 }
시계맞추기();

export function 그리기(el, { view, name, playId }) {
  const 열쇠 = `${playId}-${view.phase}`;
  if (무대?.열쇠 === 열쇠 && el.contains(무대.틀)) { 무대.받기(view); return; }
  무대?.끄기();
  무대 = null;
  비우기(el);
  const 판글 = 요소('span', { class: 'g-라운드' });
  el.appendChild(요소('div', { class: 'g-머리' }, [요소('span', { class: 'g-이름', text: name }), 판글]));
  if (view.phase === '대기') {
    시계맞추기();
    판글.textContent = view.연습 ? '한번 해보기' : `${view.총라운드}곡`;
    el.appendChild(요소('div', { class: 'tp-안내', text: '공이 동그라미에 닿는 순간, 휴대폰의 「넘겨!」를 누르세요' }));
    if (!소리틀()) el.appendChild(요소('div', { class: 'tp-안내작게', text: '노래가 나오게 이 화면을 한 번 눌러 주세요' }));
    return;
  }
  무대 = { 열쇠, ...(view.phase === '연주' ? 연주(el, view, 판글) : 시상(el, view, 판글)) };
}

// 그림판 하나를 만들고 화면이 바뀔 때까지 되풀이해 그린다
function 그림판(el, 그림, 치우기 = () => {}) {
  const 판틀 = 요소('canvas', { class: 'rh-그림' }), c = 판틀.getContext('2d');
  el.appendChild(판틀);
  let 돌기 = 0, 앞 = performance.now(), 준비됨 = false;
  그림준비.then(() => { 준비됨 = true; });
  const 끄기 = () => { cancelAnimationFrame(돌기); 치우기(); };
  const 한장 = (지금) => {
    // 게임이 중단되거나 점수판을 띄우면 이 화면이 숨는다. 노래도 같이 끊고, 다시 보이면 처음부터 새로 만든다
    if (!판틀.isConnected || !판틀.offsetParent) { 끄기(); 무대 = null; return; }
    돌기 = requestAnimationFrame(한장);
    const w = Math.round(판틀.clientWidth * devicePixelRatio), h = Math.round(판틀.clientHeight * devicePixelRatio);
    if (판틀.width !== w || 판틀.height !== h) { 판틀.width = w; 판틀.height = h; }
    const k = Math.min(w / 너비, h / 높이), dt = Math.min(.05, (지금 - 앞) / 1000);
    앞 = 지금;
    c.setTransform(k, 0, 0, k, (w - 너비 * k) / 2, (h - 높이 * k) / 2);
    c.clearRect(-너비, -높이, 너비 * 3, 높이 * 3);
    if (준비됨) 그림(c, dt);
  };
  돌기 = requestAnimationFrame(한장);
  return { 틀: 판틀, 끄기 };
}

// ── 자리 ── 12명 자리를 손으로 놓은 고리. 사람이 적으면 고리를 같은 길이로 나눠 앉는다
const 터 = [[303, 261], [181, 257], [95, 241], [31, 177], [81, 119], [190, 108], [303, 105], [416, 108], [525, 119], [575, 177], [511, 241], [425, 257]];
const 토막 = 터.map(([x, y], i) => { const [X, Y] = 터[(i + 1) % 12]; return Math.hypot(X - x, Y - y); });
const 둘레 = 토막.reduce((a, b) => a + b);
function 자리(i, N) {
  let [x, y] = 터[i % 12];
  if (N !== 12) {
    let 남 = 둘레 * i / N, k = 0;
    while (남 > 토막[k]) 남 -= 토막[k++];
    const [X, Y] = 터[(k + 1) % 12];
    x = 섞(터[k][0], X, 남 / 토막[k]); y = 섞(터[k][1], Y, 남 / 토막[k]);
  }
  return { x, y, h: 51 + 17 * (y - 105) / 156 };
}
const 머리 = (i, N) => { const z = 자리(i, N); return { x: z.x, y: z.y - z.h * 1.02 - 12 }; };

// ── 연주 ─────────────────────────────────────────────────
function 연주(el, 첫뷰, 판글) {
  let v = 첫뷰, 곡 = null, 곱 = 1, 몸 = [], 큰 = null, 왕 = null, 왕t = -9, 소리 = null, 돌각 = 0, 열감 = 0, 줄 = 0;
  const 안내 = 요소('div', { class: 'rh-안내' });
  el.appendChild(안내);
  const 지금 = () => (서버시각() - v.startAt) / 1000;

  function 새곡() {
    곡 = 곡찾기(v); 곱 = 곱찾기(v.연습, v.round);
    소리?.끄기(); 소리 = null; 큰 = null; 왕t = -9;
    몸 = v.사람.map(() => ({ 결: [], 때: [], 침: -9, 맛: null, 맛t: -9, 펑: -9, 펑잃: 0, 아래: 0, 막: -9, 막값: 0, 득t: -9 }));
    판글.textContent = v.연습 ? '한번 해보기' : `${곡.이}   ${v.round} / ${v.총라운드}곡`;
    옮기기(null);
  }
  // 새로 온 결과를 몸짓으로 옮긴다. 화면을 막 켰을 때(전 = null)는 지난 일을 다시 보여 주지 않는다
  function 옮기기(전) {
    const t = 지금(), N = v.N;
    v.사람.forEach((p, i) => {
      const m = 몸[i];
      if (전 && p.점 > 전.사람[i]?.점) m.득t = t;
      p.결.forEach((맛, k) => {
        const j = v.부터 + k;
        if (!맛 || m.결[j] === 맛) return;
        const 처음 = !m.결[j];
        m.결[j] = 맛;
        if (!처음) return;
        m.때[j] = t;
        if (!전) return;
        m.맛 = 맛; m.맛t = t;
        if (맛 === '놓' || 맛 === '빗') return;
        m.침 = t;
        const b = 든폭탄(v.폭탄, i, j, N);
        if (b && 산(맛)) { m.막 = t; m.막값 = 폭탄값(b, j, 1); }
      });
    });
    if (!전) return;
    v.폭탄.forEach((b, k) => {
      if (b.끝 == null || 전.폭탄[k]?.끝 != null) return;
      const i = 폭탄자리(b, b.끝, N);
      몸[i].펑 = t; 몸[i].펑잃 = 폭탄값(b, b.끝, 곱); 몸[i].아래 = 0;
      큰 = { i, t, 값: 폭탄값(b, b.끝, 1) };
      소리?.펑();
    });
    if (v.시계?.당한.length && 전.시계?.끝 == null) {
      for (const { 자리: i, 잃 } of v.시계.당한) { 몸[i].펑 = t; 몸[i].펑잃 = 잃; 몸[i].아래 = 44; }   // 가운데 「시간 끝!」에 가리지 않게 내려 쓴다
      큰 = { i: v.시계.당한[0].자리, t, 값: 40, 시계: true };
      소리?.펑();
    }
    if (v.상자?.물 && !전.상자?.물) 소리?.열림();
    const 새왕 = v.사람.find(p => p.위 === 1)?.name;
    if (새왕 !== 왕) { if (왕 && v.j > 12 && !v.연습) 왕t = t; 왕 = 새왕; }
  }
  function 받기(새) {
    const 전 = v;
    v = 새;
    if (전.round !== 새.round || 전.startAt !== 새.startAt) 새곡(); else 옮기기(전);
  }
  새곡();

  function 그림(c, dt) {
    const t = 지금(), 틀 = 소리틀();
    if (틀 && !소리) 소리 = 악단(틀, 곡, v.round, v.연습, 틀.ctx.currentTime - t - (틀.ctx.outputLatency || 틀.ctx.baseLatency || 0));
    소리?.흐르기(v);
    const 말 = !틀 ? ['소리가 꺼져 있습니다', '이 화면을 한 번 눌러 주세요'] : v.연습 ? 해보기말(지난박(곡, t)) : null;
    안내.hidden = !말;
    if (말 && 안내.dataset.말 !== 말[0]) { 안내.dataset.말 = 말[0]; 비우기(안내).append(요소('b', { text: 말[0] }), 요소('span', { text: 말[1] })); }
    장면(c, t, dt);
  }

  // 손에서 손으로: 누른 순간 떠나 다음 박에 정확히 닿는다. 놓치면 떨어진다
  function 건넴(i, j, t) {
    const N = v.N, A = 머리(i, N), m = 몸[i], 맛 = m.결[j];
    if (j < 0 || !맛) return { ...A, 상: '손' };
    if (맛 === '놓' || 맛 === '빗') { const e = t - m.때[j]; return { x: A.x + e * 26, y: A.y - e * 70 + e * e * 420, 상: '놓', e }; }
    const B = 머리((i + N - 1) % N, N), T = 곡.탭[j].t, U = 곡.탭[j + 1]?.t ?? T + .6;
    const 떠 = Math.min(Math.max(T, m.때[j]), U - .08), u = 끼움((t - 떠) / (U - 떠)), L = Math.hypot(B.x - A.x, B.y - A.y);
    return { x: 섞(A.x, B.x, u), y: 섞(A.y, B.y, u) - Math.sin(u * Math.PI) * Math.min(30, 14 + L * .13), 상: '난', u };
  }

  function 시계자리(b, j, t) {
    const N = v.N, T = j >= 0 ? 곡.탭[j].t : 0, U = 곡.탭[j + 1]?.t ?? Infinity, u = 끼움((t - T) / (U - T)), B = 머리(폭탄자리(b, j + 1, N), N);
    if (j < b.i0) return { 든: null, x: B.x, y: 섞(B.y - 150, B.y, u * u) };
    const 든 = 폭탄자리(b, j, N), A = 머리(든, N), k = 끼움((u - .35) / .65);
    return { 든, x: 섞(A.x, B.x, k), y: 섞(A.y, B.y, k) - Math.sin(k * Math.PI) * 26 };
  }

  function 장면(c, t, dt) {
    const N = v.N, { 칸, q } = 북자리(곡, t), j = 지난박(곡, t), 끝남 = t > 곡.끝, 쿵 = 끝남 || t < 0 ? 0 : Math.max(0, 1 - q * 2.3);
    const 뜨 = 뜨거움(v.연습, v.round, 칸.절 || 0), 펑e = 큰 ? t - 큰.t : -1;
    열감 = 섞(열감, 끝남 ? 0 : 뜨, 1 - Math.exp(-dt * 3));
    판(c, 0, 0, 너비, 높이, 9, 'rgba(8,10,26,.86)', null);
    달굼(c, 0, 0, 너비, 높이, 9, 열감, 쿵);
    if (!N) return;

    c.save(); c.beginPath(); c.roundRect(1, 1, 너비 - 2, 높이 - 2, 8); c.clip();
    if (!덜움직임) {                                             // 박마다 색이 바뀌는 무대 조명
      돌각 += dt * (.12 + 뜨 * .22);
      const 힘 = .05 + .05 * 뜨 + 쿵 * (.06 + .03 * 뜨);
      for (let n = 0; n < 12; n++) {
        const a = 돌각 + n * .5236;
        c.globalAlpha = 끼움((n % 2 === (칸.홀 ? 1 : 0) ? 1 : .35) * 힘, 0, .34);
        c.fillStyle = n % 2 === 0 ? 금 : 뜨 > 2.2 ? 붉 : 뜨 > 1.2 ? 게임색 : '#5B7BE8';
        c.beginPath(); c.moveTo(303, 175); c.arc(303, 175, 420, a, a + .27); c.closePath(); c.fill();
      }
      c.globalAlpha = 1;
      const 흔 = 펑e < 0 || 펑e > .4 ? 0 : (1 - 펑e / .4) ** 2 * (9 + Math.min(9, 큰.값 * .25));
      c.translate((난(Math.floor(t * 30)) - .5) * 흔 * 2, (난(Math.floor(t * 30) + 9) - .5) * 흔 * 2);
    }

    // 폭탄들이 지금 어디 있나. 떨어지는 중이면 다음 박에 받을 사람 머리 위
    const 폭들 = 끝남 ? [] : v.폭탄.filter(b => b.끝 == null && j >= b.i0 - 1).map(b => {
      const 든 = j >= b.i0 ? 폭탄자리(b, j, N) : null, 곧 = 폭탄자리(b, j + 1, N);
      if (든 != null) { const g = 건넴(든, j, t); return { b, 든, 곧, ...g, 값: 폭탄값(b, g.상 === '난' && g.u > .5 ? j + 1 : j, 1) }; }
      const T0 = j >= 0 ? 곡.탭[j].t : 0, T1 = 곡.탭[j + 1]?.t ?? T0 + .6, u = 끼움((t - T0) / (T1 - T0)), A = 머리(곧, N);
      return { b, 든, 곧, x: A.x, y: 섞(A.y - 150, A.y, u * u), 상: '낙', 값: 폭탄값(b, j, 1) };
    }).filter(g => g.상 !== '놓');
    for (const g of 폭들) {                                       // 조명이 폭탄을 따라다닌다
      const x = 섞(303, g.x, .6), n = 폭단(g.값);
      c.globalAlpha = .1 + n * .05 + 쿵 * .06; c.fillStyle = n > 1 ? 살 : 금밝;
      c.beginPath(); c.moveTo(x - 8, -11); c.lineTo(x + 8, -11); c.lineTo(g.x + 46, g.y + 72); c.lineTo(g.x - 46, g.y + 72); c.fill();
      c.beginPath(); c.ellipse(g.x, g.y + 72, 46, 9, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    }
    // 시한폭탄은 누르지 않아도 박마다 저절로 옆으로 간다. 든 사람과 양옆 이름표가 붉다
    const 시 = !끝남 && v.시계 && v.시계.끝 == null && j >= v.시계.i0 - 1 ? 시계자리(v.시계, j, t) : null;
    // 복불복 상자도 저절로 돈다. 노래가 끝나면 든 사람 머리 위에 멈춰 열린다
    const 함 = v.상자, 함e = 함 && 끝남 ? t - 곡.끝 : -1, 닿음 = 함e >= 복불복.닿기 && !!함.물;
    const 함곳 = 함 && !끝남 && j >= 함.i0 - 1 ? 시계자리(함, j, t) : null, 여는 = 함e < 0 ? 함곳?.든 : 함.물 ? 함.든 : 폭탄자리(함, 곡.탭.length - 1, N);
    const 차이 = (i) => (닿음 ? 함.후[i] - 함.전[i] : 0), 고르는 = 함?.물 === '옆' && 함e >= 복불복.열기 && 함e < 복불복.날기 ? 고른옆(함e) : null;
    const 함테 = (i) => {
      if (차이(i)) return 차이(i) > 0 ? 성 : 살;
      if (i === 여는 || i === 고르는) return 금밝;
      return 함e >= 복불복.날기 && 함.물 && 함.옮.some(([a, b]) => a === i || b === i) ? 금밝 : null;
    };
    const 위태 = (i) => 시?.든 != null && [0, 1, N - 1].includes((i - 시.든 + N) % N);
    const 위험한 = (i) => 폭들.some(g => g.든 === i || g.곧 === i), 곧받을 = (i) => 폭들.some(g => g.곧 === i);
    const 순 = v.사람.map((p, i) => ({ p, i, m: 몸[i], z: 자리(i, N) })).sort((a, b) => a.z.y - b.z.y);

    for (const { p, i, m, z } of 순) 이름표(c, p, i, m, z, t, 곧받을(i), 위태(i) ? 붉 : 함테(i));
    for (const { p, i, m, z } of 순) {
      const f = t - m.펑, 탄 = f < 2.2, 위험 = 위험한(i) || 시?.든 === i || (함곳?.든 === i) || (차이(i) < 0 && 함e < 복불복.쉼 - 1), 친 = t - m.침, 맛e = t - m.맛t;
      let 뛰 = 0, sx = 1 + 쿵 * .05, sy = 1 - 쿵 * .07, 각 = 0, dx = 0;
      if (f < .05) continue;                                     // 터지는 순간에는 폭발만 보인다
      if (f < .8) { 뛰 = Math.sin(f / .8 * Math.PI) * 70; 각 = f / .8 * 6.2832 * (i % 2 ? 1 : -1); }
      else if (친 < .2) { const u = 친 / .2; 뛰 = Math.sin(u * Math.PI) * 8; 각 = -.13 * (1 - u) * (z.y > 184 ? 1 : -1); sy = 1 + .16 * (1 - u); sx = 1 / sy; }
      if (차이(i) > 0 && 함e < 복불복.쉼 - 1) 뛰 = Math.abs(Math.sin((함e - 복불복.닿기) * 8 + i)) * 13;
      if ((m.맛 === '놓' || m.맛 === '빗') && 맛e < .35 && !탄) dx = Math.sin(맛e * 60) * 3 * (1 - 맛e / .35);
      동물(c, p.그림, z.x + dx, z.y - 뛰, z.h * (위험 && !탄 ? 1.07 : 1), { 자: 탄 ? '탄' : 위험 ? '들기' : '평소', sx, sy, 각 });
    }
    // 공은 작게, 폭탄만 크게
    if (!끝남) for (let i = 0; i < N; i++) {
      if (폭들.some(g => g.든 === i) || 시?.든 === i || 함곳?.든 === i) continue;
      const g = 건넴(i, j, t);
      if (g.상 !== '놓') 공(c, g.x, g.y, 5.5, .95); else if (g.e < .5) 공(c, g.x, g.y, 5.5, 1 - g.e * 2);
    }
    for (const g of 폭들) 숫자폭탄(c, g.x, Math.max(5 + 폭크(g.값) * 1.5, g.y - 8), g.값, 곱, t, { 쿵 });
    if (시) 시계폭탄(c, 시.x, Math.max(40, 시.y - 12), 34, t, 쿵);
    if (함곳) 선물상자(c, 함곳.x, Math.max(34, 함곳.y - 8), 27, { 각: Math.sin(t * 9) * .1 });
    몸.forEach((m, i) => {
      const f = t - m.펑, h = 머리(i, N), e = t - m.막;
      if (f < 1.2) {
        폭발(c, h.x, h.y + 16, 84, f); 쏟음(c, h.x, h.y + 20, f, 14, i * 7);
        if (f > .3) 큰글(c, `-${m.펑잃}`, h.x, h.y - 12 + m.아래 - (f - .3) * 20, 26 * 툭(f - .3, .16), 살);
      }
      if (e < .8) {
        const 곁 = h.x > 머리((i + N - 1) % N, N).x ? 1 : -1;
        큰글(c, `+${m.막값 * 곱}`, 끼움(h.x + 곁 * 30, 29, 577), Math.max(31, h.y + 8 - e * 16), (14 + Math.min(12, m.막값 * .3)) * 툭(e + .03, .14), 금밝);
      }
    });
    if (함e >= 0) 상자열림(c, 함, 함e, 여는);
    else 가운데(c, t, 칸, q, 쿵, 펑e, 끝남);
    c.restore();
    if (펑e >= 0 && 펑e < .05 && !덜움직임) { c.fillStyle = '#FFF6D8'; c.globalAlpha = .7; c.fillRect(0, 0, 너비, 높이); c.globalAlpha = 1; }
    if (열감 > 1.5) { 줄 += dt * (15 + 열감 * 21); 줄테(c, 0, 0, 너비, 높이, 9, 열감 > 2.5 ? 붉 : 살, 5, 줄); }
  }

  // 옆 사람과 바꾸기: 불빛이 양옆을 오가다 정해진 사람에게 멈춘다
  function 고른옆(e) {
    const { 든, 짝 } = v.상자, N = v.N, 다른 = 짝 === (든 + 1) % N ? (든 + N - 1) % N : (든 + 1) % N, k = Math.floor((e - 복불복.열기) / .16);
    return k > 6 || k % 2 === 0 ? 짝 : 다른;
  }
  // 노래가 끝난 뒤: 든 사람이 연다 → 무엇인지 뜬다 → 점수가 날아간다 → 얼마나 바뀌었는지 보여 준다
  function 상자열림(c, 함, e, 든) {
    const N = v.N, { 열기, 날기, 닿기, 쉼 } = 복불복, h = 머리(든, N), 이 = (i) => v.사람[i]?.name ?? '', 열림 = !!함.물;
    const 밑 = h.y > 150 && Math.abs(h.x - 303) < 60;                        // 가운데 글자 바로 아래 자리면 상자를 옆에 든다
    if (e < 날기 + .4) 선물상자(c, h.x + (밑 ? 58 : 0), 밑 ? h.y + 26 : Math.max(36, h.y - 8), 열림 ? 32 : 28 * (1 + .1 * Math.abs(Math.sin(e * 14))), { 열림, 각: 열림 ? 0 : Math.sin(e * 40) * .1, 진: 1 - 끼움((e - 날기) / .4) });
    if (!열림) { 큰글(c, '노래 끝!', 303, 149, 32 * 툭(e, .16), 흰); 글(c, `${이(든)}의 복불복 상자를 엽니다`, 303, 167, 13, 금밝); return; }
    if (e < 날기) { 큰글(c, 함.물 === '한턱' ? `${이(든)} 한턱 쏜다!` : 내용물[함.물], 303, 152, 30 * 툭(e - 열기, .16), 금); return; }
    if (e < 닿기) {
      const 많 = 함.옮.length > 2, u = 끼움((e - 날기) / (닿기 - 날기)), k = u * u * (3 - 2 * u);
      for (const [준, 받은, 값] of 함.옮) {
        const A = 머리(준, N), B = 머리(받은, N), L = Math.hypot(B.x - A.x, B.y - A.y) || 1, 휨 = Math.sin(u * Math.PI) * (많 ? 14 : 26);
        큰글(c, String(값), 섞(A.x, B.x, k) - (B.y - A.y) / L * 휨, Math.max(24, 섞(A.y, B.y, k) + (B.x - A.x) / L * 휨 + 10), 많 ? 19 : 28, 금밝);
      }
      return;
    }
    if (e < 쉼 - 1) {
      함.후.forEach((후, i) => {
        const d = 후 - 함.전[i], g = 머리(i, N);
        if (d) 큰글(c, `${d > 0 ? '+' : '-'}${Math.abs(d)}`, 끼움(g.x, 28, 578), Math.max(26, g.y + 6 - 끼움((e - 닿기) * 2) * 6), 21 * 툭(e - 닿기, .16), d > 0 ? 성 : 살);
      });
      const 말 = { 한칸: '점수가 다 바뀌었다!', 옆: `${이(든)} ↔ ${이(함.짝)}`, 일등: `${이(든)} ↔ ${이(함.짝)}`, 훔치기: `${이(든)} +${함.후[든] - 함.전[든]}`, 한턱: `모두 +${함.옮[0][2]}` }[함.물];
      큰글(c, 말, 303, 150, 28 * 툭(e - 닿기, .16), 금);
      return;
    }
    큰글(c, `지금 1등 ${v.사람.find(p => p.위 === 1)?.name ?? ''}`, 303, 165, 30 * 툭(e - 쉼 + 1, .2), 금);
  }

  // 상자가 열려도 점수가 날아가 닿기 전까지는 앞의 점수를 보여 준다
  function 이름표(c, p, i, m, z, t, 곧, 테) {
    const 앞점 = v.상자?.물 && t < 곡.끝 + 복불복.닿기 ? v.상자.전 : null, 점 = 앞점 ? 앞점[i] : p.점, 으뜸 = 앞점 ? 점 === Math.max(...앞점) : p.위 === 1;
    const y = z.y + 2, 튐 = Math.max(0, 1 - (t - m.득t) * 5) * (v.상자?.물 ? 0 : 1), 비킴 = v.N === 12 ? (i === 8 ? -13 : i === 4 ? 13 : 0) : 0;
    const w = v.연습 ? 52 : (점 > 999 ? 70 : 62) + (p.name.length > 3 ? 7 : 0), x = 끼움(z.x + 비킴, w / 2 + 7, 너비 - 7 - w / 2);
    if (t - m.펑 < 2.2) 잔(c, 3, z.x, z.y - 1, 38, { sy: .5 });
    판(c, x - w / 2, y, w, 16, 5, 곧 ? 금면(c, y, 16) : 판면(c, y, 16), 곧 ? '#FFE98F' : 테 || 선색, 테 ? 2.4 : 1.1);
    const 이름 = p.name.length > 4 ? p.name.slice(0, 4) : p.name, s = 이름.length > 3 ? 9.5 : 11;
    if (v.연습) { 글(c, 이름, x, y + 12, 11.5, 곧 ? 먹 : 흰); return; }
    글(c, 이름, x - w / 2 + 5, y + 12, s, 곧 ? 먹 : 흰, 'left');
    글(c, 점, x + w / 2 - 4, y + 12 - 튐 * 1.5, 11.5 + 튐 * 2, 곧 ? 먹 : 금, 'right');
    if (v.j > 6 && 으뜸 && 점 > 0) 글(c, '1등', x + (x > 430 ? -1 : 1) * (w / 2 + 12), y + 12, 11, 금);
  }

  // 가운데 글자는 한 번에 하나
  function 가운데(c, t, 칸, q, 쿵, 펑e, 끝남) {
    const 마지막 = !v.연습 && v.round === 곡들.length;
    if (t < 0) 큰글(c, '준비', 303, 163, 34, 금);
    else if (칸.예 != null) {
      if (!v.연습) 큰글(c, 마지막 ? `마지막 곡! ${곡.이}` : 곡.이, 303, 153, 26, 마지막 ? 살 : 흰);
      const 덧 = 곱 > 1 ? '점수는 2배! 자리도 바뀌었어요' : v.round > 1 ? '자리가 바뀌었어요' : '';
      if (덧) 글(c, 덧, 303, 170, 13, 금밝);
      큰글(c, String(4 - 칸.예), 303, 덧 ? 203 : 191, 38 * 툭(q * .5, .14), 금);
    } else if (끝남) {
      if (v.연습) return;
      const 으뜸 = v.사람.find(p => p.위 === 1);
      큰글(c, `지금 1등 ${으뜸?.name ?? ''}`, 303, 157, 30 * 툭(t - 곡.끝, .2), 금);
      if (v.round < v.총라운드) 글(c, '다음 곡은 더 빨라요', 303, 177, 13, 흰);
    } else if (큰?.시계 && 펑e >= 0 && 펑e < 2) {
      큰글(c, '시간 끝!', 303, 157, 40 * 툭(펑e, .16), 살);
      글(c, '셋이 점수의 3분의 1을 잃었어요', 303, 178, 13, 흰);
    } else if (펑e >= 0 && 펑e < 1.2) 큰글(c, `${v.사람[큰.i]?.name} 펑!`, 303, 161, (32 + Math.min(14, 큰.값 * .35)) * 툭(펑e, .16), 살);
    else if (v.시계 && v.시계.끝 == null && 지난박(곡, t) >= v.시계.i0 - 2 && 지난박(곡, t) < v.시계.i0 + 7) {
      큰글(c, '시한폭탄!', 303, 157, 34, 살);
      글(c, '언제 터질지 아무도 몰라요. 양옆도 위험!', 303, 178, 13, 흰);
    } else if (v.상자 && 지난박(곡, t) >= v.상자.i0 - 2 && 지난박(곡, t) < v.상자.i0 + 7) {
      큰글(c, '복불복 상자!', 303, 157, 34, 금);
      글(c, '노래가 끝날 때 든 사람이 엽니다', 303, 178, 13, 흰);
    } else if (t - 왕t < 1.1) 큰글(c, `${왕} 1등!`, 303, 165, 27 * 툭(t - 왕t, .16), 금);
    else if (v.다연 >= 4) 큰글(c, `다 같이 ${v.다연}번!`, 303, 185, (22 + Math.min(10, v.다연 * .6)) * (1 + 쿵 * .1), 성);
  }

  return { ...그림판(el, 그림, () => 소리?.끄기()), 받기 };
}

// 한번 해보기에서 지금 할 일. 안내는 TV 맨 위 한 곳에만 뜬다
function 해보기말(j) {
  if (j < 4) return ['공이 오면 옆 사람에게 넘겨요', '노래 박자에 딱 맞춰서, 다 같이!'];
  if (j < 연습.구경끝 - 1) return ['앗, 폭탄이 섞였다!', '넘길 때마다 숫자가 커져요'];
  if (j < 연습.넘기기 - 2) return ['놓치면 손에서 펑!', '적힌 숫자만큼 점수를 잃어요'];
  if (j < 연습.폭탄 - 3) return ['이제 직접 넘겨 봐요', '공이 동그라미에 닿는 순간, 휴대폰의 「넘겨!」'];
  if (j < 연습.끝 - 2) return ['폭탄이 온다!', '넘기면 적힌 숫자만큼 점수를 얻어요'];
  return ['다 해봤어요!', '이제 진짜로 시작해요'];
}

// ── 끝 ───────────────────────────────────────────────────
function 시상(el, view, 판글) {
  판글.textContent = view.연습 ? '한번 해보기 끝' : '최종 순위';
  if (view.연습) {
    const 틀 = 요소('div', { class: 'tp-안내', text: '다 해봤어요! 이제 진짜로 시작해요' });
    el.appendChild(틀);
    return { 틀, 받기() {}, 끄기() {} };
  }
  let v = view;
  const 시작 = performance.now();
  const 그림 = (c) => {
    const e = (performance.now() - 시작) / 1000, 줄 = v.사람.filter(p => p.위).sort((a, b) => a.위 - b.위);
    const X = [303, 163, 443], H = [92, 70, 54], 면 = [['#FFE688', '#CCA51B'], ['#F3F6FC', '#98A8C3'], ['#FFD3A6', '#C77A49']];
    줄.slice(0, 3).forEach((p, n) => {                           // 3등부터 차례로 올라온다
      const u = e - (2 - n) * .4, k = 1 - (1 - 끼움(u / .3)) ** 3, h = H[n] * k;
      if (h < 6) return;
      const g = c.createLinearGradient(0, 188 - h, 0, 188);
      g.addColorStop(0, 면[n][0]); g.addColorStop(1, 면[n][1]);
      판(c, X[n] - 66, 188 - h, 132, h, 8, g, null);
      if (u > .22) 동물(c, p.그림, X[n], 190 - h - Math.max(0, Math.sin(e * 5 + n * 2)) * 4, (n ? 76 : 90) * 툭(u - .22, .26));
      if (k >= 1) { 글(c, `${p.name} ${p.점}점`, X[n], 210 - H[n], 15, '#17130E'); 글(c, `${p.위}등`, X[n], 228 - H[n], 14, '#17130E'); }
    });
    줄.slice(3).forEach((p, n) => {
      const x = 13 + (n % 5) * 117, y = 200 + (n / 5 | 0) * 28;
      판(c, x, y, 112, 24, 6, 판면(c, y, 24), '#2A3358');
      글(c, p.위, x + 13, y + 16.5, 11, '#8189A6'); 동물(c, p.그림, x + 32, y + 23, 21);
      글(c, p.name.slice(0, 4), x + 43, y + 16.5, p.name.length > 3 ? 9.5 : 11.5, 흰, 'left'); 글(c, p.점, x + 107, y + 16.5, 11.5, 금, 'right');
    });
    const 펑왕 = [...줄].sort((a, b) => b.펑수 - a.펑수 || a.점 - b.점)[0], 딱왕 = [...줄].sort((a, b) => b.딱수 - a.딱수)[0];
    if (펑왕?.펑수) 글(c, `가장 많이 터진 사람 ${펑왕.name} ${펑왕.펑수}번`, 170, 277, 12, 살);
    if (딱왕?.딱수) 글(c, `박자가 가장 정확한 사람 ${딱왕.name} ${딱왕.딱수}번`, 436, 277, 12, 흐);
  };
  return { ...그림판(el, 그림), 받기(새) { v = 새; } };
}
