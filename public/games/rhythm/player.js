// 리듬게임 「폭탄 돌리기」 — 참가자 휴대폰
// 할 일은 「넘겨!」 하나다. 왼쪽에서 오는 공이 동그라미에 닿을 때 누른다. 소리는 TV에서만 난다.
//
// 누른 결과는 답을 기다리지 않고 바로 보여 준다(서버와 같은 규칙, rule.js). 점수는 서버가 정한 값으로 곧 맞춰진다.
import { 요소, 비우기 } from '/js/components.js';
import { 서버시각, 시계맞추기 } from '/js/clock.js';
import { 폭, 상, 연습, 복불복, 곡찾기, 곱찾기, 폭탄자리, 폭탄값, 산, 맛보기, 밀림따라가기, 얻기 } from './rule.js';
import {
  그림준비, 덜움직임, 끼움, 섞, 난, 툭, 흰, 흐, 금, 금밝, 살, 붉, 성, 먹, 선색,
  글, 큰글, 금면, 판면, 판, 줄테, 달굼, 동물, 숫자폭탄, 시계폭탄, 선물상자, 폭발, 공, 쏟음, 지난박, 북자리, 뜨거움
} from './draw.js';

const 너비 = 270, 속 = 128, 날 = .32;          // 속 = 공이 1초에 오는 거리, 날 = 얻은 점수가 점수판까지 날아가는 시간
let 무대 = null;                               // { 열쇠, 틀, 받기 }
시계맞추기();

export function 그리기(el, { view, playId }, 보내기) {
  const 하는중 = view.phase === '연주' && view.자리 >= 0;
  if (하는중 && 무대?.열쇠 === playId && el.contains(무대.틀)) { 무대.받기(view); return; }
  무대 = null;
  비우기(el);
  if (하는중) { 무대 = { 열쇠: playId, ...연주(el, view, 보내기) }; return; }
  if (view.phase === '대기') 시계맞추기();
  if (view.phase === '끝' && view.나 && !view.연습) {
    el.appendChild(요소('div', { class: 'rh-내점', text: `${view.나.위}등!` }));
    el.appendChild(요소('div', { class: 'rt-내기록' }, [
      요소('span', { class: 'rt-내칸', text: `${view.나.점}점` }),
      요소('span', { class: 'rt-내칸', text: `딱 ${view.나.딱수}번` }),
      요소('span', { class: 'rt-내칸' + (view.나.펑수 ? ' 나쁨' : ''), text: `터짐 ${view.나.펑수}번` })
    ]));
  }
  el.appendChild(요소('div', {
    class: 'wait',
    text: view.phase === '대기' ? '곧 노래가 나옵니다. 휴대폰을 두 손으로 들어 주세요'
      : view.phase === '연주' ? '다음 곡부터 함께합니다. TV를 봐주세요'
        : view.연습 ? '다 해봤어요! 이제 진짜로 시작해요' : '게임이 끝났습니다. TV를 봐주세요'
  }));
}

function 연주(el, 첫뷰, 보내기) {
  let v = 첫뷰, 곡, 곱, 나, 줄 = 0, 앞 = performance.now(), 준비됨 = false, 보낸때 = 0;
  const 화면 = 요소('canvas', { class: 'rh-폰그림' }), c = 화면.getContext('2d');
  // 어디를 눌러도 된다 — 박자에 맞춰 누르다 보면 손가락이 단추에서 조금씩 벗어난다
  const 틀 = 요소('button', { class: 'rh-폰', 'aria-label': '넘겨!' }, [화면]);
  el.appendChild(틀);
  틀.addEventListener('pointerdown', (e) => { e.preventDefault(); 누름(); });
  틀.addEventListener('contextmenu', (e) => e.preventDefault());                // 길게 눌러도 메뉴가 안 뜨게
  그림준비.then(() => { 준비됨 = true; });

  const 지금 = () => (서버시각() - v.startAt) / 1000;
  const 내폭탄 = (k) => v.폭탄.find(b => k >= b.i0 && (b.끝 == null || k <= b.끝) && !(나.펑j != null && 나.펑b === b.i0 && k > 나.펑j) && 폭탄자리(b, k, v.N) === v.자리);

  function 새곡() {
    곡 = 곡찾기(v); 곱 = 곱찾기(v.연습, v.round);
    const r = v.나;
    // 점, 연은 내가 누른 것까지 미리 셈한 값. 못받음은 서버가 받았다고 아직 알려 주지 않은 누름
    나 = { 점: r.점, 연: r.연, 밀: r.밀, 결: [], 때: [], 못받음: [], 득들: [], 맛: null, 맛t: -9, 이른: false, 침: -9, 막: -9, 펑: -9, 시펑: -9, 펑j: null, 펑b: null, 펑값: 0 };
    // 곡 중간에 들어왔으면 지난 박은 건너뛴다
    const t = 지금(); 곡.탭.forEach((x, k) => { if (x.t < t - .1) { 나.결[k] = '자'; 나.때[k] = -9; } });
  }
  function 받기(새) {
    const 바뀜 = 새.round !== v.round || 새.startAt !== v.startAt, 터짐 = 새.시계?.끝 != null && v.시계?.끝 == null, 열림 = 새.상자?.물 && !v.상자?.물;
    v = 새;
    if (바뀜) { 새곡(); return; }
    const 당함 = 터짐 && v.시계.당한.find(x => x.자리 === v.자리);
    if (당함) {
      나.시펑 = 지금(); 나.점 = Math.max(0, 나.점 - 당함.잃);
      나.득들.push({ v: -당함.잃, 종: '펑', t: 나.시펑 });
      navigator.vibrate?.([220, 60, 220]);
    }
    // 상자가 열렸다. 바뀐 점수는 TV에서 날아가 닿는 때에 맞춰 보여 준다
    const 바뀐 = 열림 ? v.상자.후 - v.상자.전 : 0;
    if (바뀐) 나.득들.push({ v: 바뀐, 종: 바뀐 > 0 ? '폭' : '펑', t: 곡.끝 + 복불복.닿기 });
    나.못받음 = 나.못받음.filter(([j]) => j > v.나.막j);
    if (!나.못받음.length) { 나.점 = v.나.점; 나.밀 = v.나.밀; }
  }
  새곡();

  function 내기() {
    보낸때 = performance.now();
    보내기({ act: '침', 판: v.round, 침들: 나.못받음 });
  }
  function 누름() {
    const t = 지금();
    나.침 = t;
    if (v.연습 && 지난박(곡, t + .3) < 연습.넘기기) return;                      // 아직 구경하는 중
    let j = null, 가까움 = 폭.빗;
    for (let k = Math.max(0, 지난박(곡, t) - 2); k < 곡.탭.length && 곡.탭[k].t < t + 1; k++) {
      const d = Math.abs(t - 나.밀 - 곡.탭[k].t);
      if (!나.결[k] && d <= 가까움) { 가까움 = d; j = k; }
    }
    if (j == null) return;
    const 차 = t - 곡.탭[j].t, 맛 = 맛보기(차 - 나.밀);
    if (!맛) return;
    나.이른 = 차 < 나.밀;
    나.밀 = 밀림따라가기(나.밀, 차);
    나.결[j] = 맛; 나.때[j] = t; 나.맛 = 맛; 나.맛t = t;
    나.못받음.push([j, Math.round(차 * 1000)]);
    내기();
    if (!산(맛)) { 나.연 = 0; return; }
    const b = 내폭탄(j), 득 = 얻기(나, 맛, 곱, b ? 폭탄값(b, j, 곱) : 0);
    for (const g of 득) 나.득들.push({ ...g, t });
    나.득들 = 나.득들.slice(-12);
    if (b) 나.막 = t;
    navigator.vibrate?.(b ? [30, 30, 60] : 맛 === '딱' ? 18 : 8);
  }
  // 누르지 않고 지나간 박. 폭탄이었으면 서버의 답을 기다리지 않고 바로 터뜨린다
  function 지나감(t) {
    for (let k = 0; k < 곡.탭.length && 곡.탭[k].t + 폭.좋 + Math.max(0, 나.밀) + .02 < t; k++) {
      if (나.결[k] && !(나.결[k] === '빗' && !나.본빗?.[k])) continue;
      const 구경 = v.연습 && k < 연습.넘기기 && !(k === 연습.구경끝 - 2 && 내폭탄(k));
      if (나.결[k] === '빗') (나.본빗 ||= {})[k] = true;
      else { 나.결[k] = 구경 ? '자' : '놓'; 나.때[k] = 구경 ? 곡.탭[k].t : t; if (구경) continue; 나.연 = 0; 나.맛 = '놓'; 나.맛t = t; }
      const b = 내폭탄(k);
      if (!b) continue;
      나.펑 = t; 나.펑j = k; 나.펑b = b.i0; 나.펑값 = 폭탄값(b, k, 곱);
      나.득들.push({ v: -나.펑값, 종: '펑', t });
      navigator.vibrate?.(220);
    }
  }
  // 서버가 아직 빼지 않은 폭탄 값은 여기서 먼저 뺀다
  const 보일점 = () => {
    const 아직 = 나.펑j != null && v.폭탄.some(b => b.i0 === 나.펑b && b.끝 == null && 폭탄자리(b, 나.펑j, v.N) === v.자리);
    return Math.max(0, 나.점 - (아직 ? 나.펑값 : 0));
  };

  const 한장 = (때) => {
    if (!화면.isConnected) return;
    requestAnimationFrame(한장);
    const w = Math.round(화면.clientWidth * devicePixelRatio), h = Math.round(화면.clientHeight * devicePixelRatio);
    if (!w || !h) return;
    if (화면.width !== w || 화면.height !== h) { 화면.width = w; 화면.height = h; }
    const dt = Math.min(.05, (때 - 앞) / 1000), t = 지금();
    앞 = 때;
    지나감(t);
    if (나.못받음.length && 때 - 보낸때 > 1000) 내기();                          // 와이파이가 끊겨 못 갔을 수 있다
    c.setTransform(w / 너비, 0, 0, w / 너비, 0, 0);
    if (준비됨) 그림(t, dt, h / w * 너비);
  };
  requestAnimationFrame(한장);

  function 그림(t, dt, 세로) {
    const { 칸, q } = 북자리(곡, t), j = 지난박(곡, t), L = 곡.탭.length, 끝남 = t > 곡.끝, 가운데 = 너비 / 2;
    const 쿵 = 끝남 || t < 0 ? 0 : Math.max(0, 1 - q * 2.3), 뜨 = 뜨거움(v.연습, v.round, 칸.절 || 0);
    const 친 = t - 나.침, 맛e = t - 나.맛t, 시f = t - 나.시펑, f = Math.min(t - 나.펑, 시f), 막e = t - 나.막, 구경 = v.연습 && j < 연습.넘기기 - 2;
    // 휴대폰마다 세로 길이가 다르다. 단추는 아래에, 나머지는 남는 만큼 나눠 놓는다
    const 단추h = Math.min(112, 세로 * .25), 단추y = 세로 - 단추h - 12, 손 = { x: 가운데, y: 섞(152, 186, 끼움((세로 - 380) / 100)) };
    const 발 = 단추y - 14, 키 = Math.min(110, 발 - 손.y - 58);

    let 온 = null, 온값 = 0;
    if (!끝남) for (let k = Math.max(0, j); k < Math.min(L, j + 7); k++) {
      const b = !나.결[k] && 내폭탄(k);
      if (b) { 온 = 곡.탭[k].t - t; 온값 = 폭탄값(b, k, 곱); break; }
    }
    if (온 > 1.9) 온 = null;
    const 위험 = 온 != null, 급 = 위험 ? 끼움(1.15 - 온 / 1.9) : 0;

    // 시한폭탄이 나한테서 몇 자리 떨어졌나. 0은 내 손, 1은 바로 옆
    const 시 = v.시계, 시멀 = !끝남 && 시 && 시.끝 == null && j >= 시.i0 ? (폭탄자리(시, j, v.N) - v.자리 + v.N) % v.N : null;
    const 위태 = 시멀 != null && Math.min(시멀, v.N - 시멀) < 2;

    판(c, 0, 0, 너비, 세로, 0, 'rgb(8,10,26)', null);
    달굼(c, 0, 0, 너비, 세로, 0, 위험 ? 1.6 + 급 * 1.4 : 뜨 * .6, 쿵);
    if (f < .6) { c.fillStyle = '#A82F14'; c.globalAlpha = 1 - f / .6; c.fillRect(0, 0, 너비, 세로); c.globalAlpha = 1; }
    if (위험) { 줄 += dt * (24 + 급 * 60); 줄테(c, 0, 0, 너비, 세로, 0, 온 < .8 ? 붉 : 살, 8, 줄); }
    else if (위태) 판(c, 3, 3, 너비 - 6, 세로 - 6, 10, 'rgba(0,0,0,0)', 붉, 6);
    c.save();
    if (f < .4 && !덜움직임) c.translate((난(Math.floor(t * 30)) - .5) * 22 * (1 - f / .4), (난(Math.floor(t * 30) + 5) - .5) * 22 * (1 - f / .4));

    글(c, v.연습 ? '한번 해보기' : `${v.round} / ${v.총라운드}곡`, 16, 30, 12, 금, 'left');
    const 함 = v.상자, 함e = 함 && 끝남 ? t - 곡.끝 : -1, 몰래 = 함?.물 && 함e < 복불복.닿기;      // 결과는 TV가 먼저 보여 준다
    const 함차 = 함?.물 && !몰래 ? 함.후 - 함.전 : 0, 내함 = 함 && (함.물 ? 함.든 : j >= 함.i0 ? 폭탄자리(함, Math.min(j, L - 1), v.N) : null) === v.자리;
    if (!v.연습 && !몰래) 글(c, `${v.나.위}등`, 너비 - 16, 30, 15, v.나.위 === 1 ? 금 : 흰, 'right');
    // 점수판: 날아온 점수가 닿을 때마다 쌓이고 튄다
    let 보임 = 보일점(), 닿 = 9;
    for (const g of 나.득들) if (g.v > 0) { const e = t - g.t - 날; if (e < 0) 보임 -= g.v; else 닿 = Math.min(닿, e); } else if (t < g.t) 보임 -= g.v;
    const 튐 = Math.max(0, 1 - 닿 * 6);
    판(c, 가운데 - 62, 36, 124, 46, 12, 판면(c, 36, 46), 튐 > .1 ? 금밝 : 선색, 1.2 + 튐 * 2);
    큰글(c, String(Math.max(0, 보임)), 가운데, 71, 32 + 튐 * 8, f < .8 ? 살 : 금);

    // 한 줄 안내
    const 글y = 손.y - 77 + 4, 예 = 칸.예 != null && t >= 0;
    const [말, 크기, 색] = 시f < 1.2 ? ['시간 끝!', 26, 살] : 위험 && !구경 ? [온 < .3 ? '지금 넘겨!' : '폭탄이 온다!', 22, 살]
      : f < 1.6 ? ['터졌다…', 18, 살]
        : 함e >= 0 ? (!함.물 ? [내함 ? '내가 상자를 열어요!' : 'TV를 보세요!', 22, 금] : 몰래 ? ['TV를 보세요!', 22, 금] : 함차 > 0 ? [`${함차}점 얻었다!`, 22, 성] : 함차 < 0 ? [`${-함차}점 잃었다…`, 22, 살] : ['점수는 그대로예요', 18, 흰])
        : 끝남 ? ['잘했어요!', 20, 금]
          : t < 0 ? ['준비', 24, 금]
            : 예 ? [String(4 - 칸.예), 30, 금]
              : 구경 ? ['먼저 TV를 구경하세요', 18, 흰]
                : 위태 ? [시멀 === 0 ? '시한폭탄이 내 손에!' : '바로 옆에 시한폭탄!', 20, 살]
                : 내함 ? ['복불복 상자가 내 손에!', 20, 금]
                : 막e < 1.2 ? ['살았다!', 22, 성]
                  : 나.연 >= 5 ? [`${나.연}번 연속!`, 18, 금] : ['박자에 맞춰 넘겨요', 18, 흰];
    if (막e >= .42 || 막e < 0) 큰글(c, 말, 가운데, 글y + (예 ? 6 : 0), 크기, 색);

    // 공이 오는 길
    판(c, -8, 손.y - 32, 너비 + 16, 64, 0, 위험 ? 'rgba(74,18,10,.92)' : 'rgba(12,16,35,.88)', 위험 ? 붉 : '#2A3358');
    const R = 24 + 쿵 * 3 + 급 * 5;
    c.beginPath(); c.arc(손.x, 손.y, R, 0, 7); c.lineWidth = 4 + 급 * 2; c.strokeStyle = 위험 ? 살 : 맛e < .16 && 산(나.맛) ? 성 : 금밝; c.stroke();
    for (let k = 0; k < 10; k++) {                              // 열 개를 다 채우면 보너스
      const 찬 = k < (나.연 % 10 || (나.연 && 맛e < .3 ? 10 : 0));
      c.beginPath(); c.arc(가운데 - 63 + k * 14, 손.y + 45, 찬 ? 4.6 : 3.4, 0, 7); c.fillStyle = 찬 ? 금 : '#2A3358'; c.fill();
    }
    if (!끝남) for (let k = Math.min(L - 1, Math.max(0, j) + 8); k >= Math.max(0, j - 1); k--) {
      const 맛 = 나.결[k], b = 내폭탄(k), e = t - 나.때[k];
      let x = 손.x - (곡.탭[k].t - t) * 속, y = 손.y, 진 = 1;
      if (산(맛) || 맛 === '자') { if (e > .4) continue; x = 손.x + e * (b ? 800 : 420); y = 손.y - Math.sin(e / .4 * Math.PI) * 46; }
      else if (맛) { if (e > .45 || b) continue; y = 손.y + e * e * 500; 진 = 1 - e / .45; }
      if (x < -46 || x > 너비 + 46) continue;
      if (b) 숫자폭탄(c, x, y, 폭탄값(b, k, 1), 곱, t, { 쿵, 배: 1.05, 각: -1.1 }); else 공(c, x, y, 11, 진);
    }
    if (맛e < .22 && 산(나.맛)) {
      const 센 = 막e < .3;
      c.beginPath(); c.arc(손.x, 손.y, R + 맛e * (센 ? 420 : 150), 0, 7); c.lineWidth = (센 ? 11 : 5) * (1 - 맛e / .22); c.strokeStyle = 나.맛 === '딱' ? 금밝 : 성; c.stroke();
    }

    // TV에서 나를 찾을 수 있게, 내 자리의 동물을 보여 준다
    if (키 > 36) {
      let 뛰 = 0, 각 = 0, sy = 1 - 쿵 * .06;
      if (f < .8) { 뛰 = Math.sin(f / .8 * Math.PI) * 60; 각 = f / .8 * 6.2832; }
      else if (막e < .5) 뛰 = Math.sin(막e / .5 * Math.PI) * 30;
      else if (친 < .18) { const u = 친 / .18; 뛰 = Math.sin(u * Math.PI) * 10; 각 = .12 * (1 - u); }
      const 떨 = 위험 && f > 1 && !덜움직임 ? (난(Math.floor(t * 26)) - .5) * 급 * 7 : 0;
      동물(c, v.나.그림, 가운데 + 떨, 발 - 뛰, 키, { 자: f < 2.2 ? '탄' : 위험 || 함차 < 0 ? '들기' : '평소', 각, sy, sx: 2 - sy });
    }
    if (내함 && 키 > 36 && (함e < 0 || !함.물)) 선물상자(c, 가운데 + 78, 발 - 키 * .5, 28, { 각: Math.sin(t * 9) * .1 });
    if (시멀 === 0 && 키 > 36) 시계폭탄(c, 가운데 + 78, 발 - 키 * .5, 30, t, 쿵);
    폭발(c, 손.x, 손.y + 30, 130, f);
    if (f < 1.1) 쏟음(c, 가운데, 62, f, 16, (나.펑j || 0) * 9);

    if (맛e < .4 && 막e >= .4 && 나.맛 !== '자') {
      const [m, 색2, 크] = { 딱: ['딱!', 금밝, 26], 좋: ['좋아', 성, 21], 빗: [나.이른 ? '빨라요' : '늦어요', 흐, 19], 놓: ['놓쳤다', 흐, 19] }[나.맛];
      큰글(c, m, 손.x + 72, 손.y - 40 - 맛e * 8, 크 * 툭(맛e + .04, .12), 색2);
    }
    얻은점수(t, 손, 가운데);
    if (나.연 && 나.연 % 10 === 0 && 맛e < .7 && f > 1) 큰글(c, `${나.연}번 연속 +${상.연 * 곱}`, 가운데, 손.y + 66, 18 * 툭(맛e, .14), 성);

    const 눌 = 친 < .11, Y = 단추y + (눌 ? 6 : 0);
    if (구경 || 함e >= 0) c.globalAlpha = .35;
    if (!눌) { c.fillStyle = 위험 ? '#7a2412' : '#8A6D0E'; c.beginPath(); c.roundRect(18, 단추y + 8, 너비 - 36, 단추h, 26); c.fill(); }
    let 면 = 금면(c, Y, 단추h);
    if (위험) { 면 = c.createLinearGradient(0, Y, 0, Y + 단추h); 면.addColorStop(0, '#FFA186'); 면.addColorStop(1, 붉); }
    판(c, 18, Y, 너비 - 36, 단추h, 26, 면, null);
    글(c, '넘겨!', 가운데, Y + 단추h * (위험 ? .55 : .65), 44 + 쿵 * 3 + 급 * 4, 먹);
    if (위험) 글(c, `넘기면 +${온값}   터지면 -${온값}`, 가운데, Y + 단추h * .82, 15, 먹);
    c.globalAlpha = 1;
    c.restore();
  }

  // 얻은 점수가 동그라미에서 점수판으로 날아간다. 폭탄 값은 크게, 금화와 함께
  function 얻은점수(t, 손, 가운데) {
    for (const g of 나.득들) {
      const e = t - g.t, 폭임 = g.종 === '폭', 길 = 날 + (폭임 ? .2 : 0);
      if (g.v < 0) { if (e < 1.1 && e > .1) 큰글(c, String(g.v), 가운데 + 92, 68 + e * 14, 28 * 툭(e - .1, .14), 살); continue; }
      if (e < 0 || e > 길) continue;
      const u = e / 길, k = u * u * (3 - 2 * u);
      if (폭임 || g.종 === '연') for (let n = 0; n < (폭임 ? 9 : 5); n++) {
        const w = 끼움(u * 1.25 - n * .03), a = n * 2.4 + g.t, 휨 = Math.sin(w * Math.PI);
        공(c, 섞(손.x + Math.cos(a) * 58 * 휨, 가운데, w * w), 섞(손.y + Math.sin(a) * 40 * 휨, 62, w * w), 6);
      }
      큰글(c, `+${g.v}`, 섞(손.x, 폭임 ? 가운데 : 88, k) - (폭임 ? 0 : 88) * Math.sin(u * Math.PI), 섞(손.y - (폭임 ? 44 : 18) + (g.종 === '연' ? 24 : 0), 폭임 ? 78 : 66, k),
        (폭임 ? 40 : g.종 === '연' ? 28 : g.종 === '딱' ? 22 : 18) * 툭(e + .05, .12), g.종 === '연' ? 성 : 금밝);
    }
  }
  return { 틀, 받기 };
}
