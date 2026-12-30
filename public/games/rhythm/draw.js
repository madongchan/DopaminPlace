// 「폭탄 돌리기」 그림 — TV와 휴대폰이 같이 쓴다. 색과 판은 지금 서비스의 디자인(css/base.css)을 따른다.
const 불러 = (이름) => { const m = new Image(); m.src = `/images/rhythm/${이름}.webp`; return m; };
const 자세 = { 평소: 불러('p0'), 들기: 불러('p2'), 탄: 불러('p3') };     // 동물 12마리(4×3칸)
const 폭탄그림 = 불러('bomb'), 잔그림 = 불러('bits'), 폭발그림 = 불러('boom'), 시계그림 = 불러('clock'), 상자그림 = 불러('box');
export const 그림준비 = Promise.all([...Object.values(자세), 폭탄그림, 잔그림, 폭발그림, 시계그림, 상자그림].map(m => m.decode().catch(() => {})));
export const 덜움직임 = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const 끼움 = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const 섞 = (a, b, k) => a + (b - a) * k;
export const 난 = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };   // 번호마다 늘 같은 아무 수
export const 툭 = (e, 길 = .24) => (e < 0 ? 0 : e < 길 ? 1.18 * Math.sin(e / 길 * 1.75) / Math.sin(1.75) : 1);

export const 흰 = '#EEEEEE', 흐 = '#B4BAD0', 금 = '#E2BE27', 금밝 = '#F8E695', 살 = '#FD8A69', 붉 = '#FC5230', 성 = '#68DB9B',
  먹 = '#1A1404', 선색 = '#414D72', 게임색 = '#E04BF0';
const 두께 = { [금]: '#544315', [살]: '#692B1C', [붉]: '#5c1a0c', [성]: '#1d4a33', [금밝]: '#544315' };

let 글꼴이름 = '';
export const 글꼴 = (s, w = 900) => `${w} ${s}px ${글꼴이름 ||= getComputedStyle(document.body).fontFamily}`;
export function 글(c, t, x, y, s = 16, f = 흰, a = 'center', w = 900) {
  c.font = 글꼴(s, w); c.letterSpacing = -s * .035 + 'px'; c.textAlign = a; c.fillStyle = f;
  c.fillText(t, x, y); c.letterSpacing = '0px';
}
// 서비스의 큰 글자: 아래로 두께가 있고 뒤가 어둡다
export function 큰글(c, t, x, y, s, f = 금) {
  if (s <= 1) return;
  c.font = 글꼴(s); c.letterSpacing = -s * .04 + 'px'; c.textAlign = 'center';
  c.save();
  c.shadowColor = '#03040C'; c.shadowBlur = s * .5; c.shadowOffsetY = s * .12; c.fillStyle = 두께[f] || '#03040C';
  c.fillText(t, x, y + s * .045); c.fillText(t, x, y + s * .045);
  c.restore();
  c.fillStyle = f; c.fillText(t, x, y); c.letterSpacing = '0px';
}
export function 금면(c, y, h) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#F9E38A'); g.addColorStop(.42, '#EBCB46'); g.addColorStop(1, 금);
  return g;
}
export function 판면(c, y, h) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#141A30'); g.addColorStop(1, '#0C1021');
  return g;
}
export function 판(c, x, y, w, h, r, 채, 테 = 선색, 굵 = 1.2) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = 채; c.fill();
  if (테) { c.strokeStyle = 테; c.lineWidth = 굵; c.stroke(); }
}
// 게임 보드의 사선 줄무늬 테두리. 밀 = 얼마나 흘렀나
export function 줄테(c, x, y, w, h, r, 색, 굵, 밀) {
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, r);
  c.roundRect(x + 굵, y + 굵, w - 굵 * 2, h - 굵 * 2, Math.max(0, r - 굵)); c.clip('evenodd');
  c.fillStyle = '#0A0D1D'; c.fillRect(x, y, w, h); c.strokeStyle = 색; c.lineWidth = 4.2;
  for (let i = -h - 20 + (밀 % 12); i < w + 20; i += 12) { c.beginPath(); c.moveTo(x + i, y + h + 4); c.lineTo(x + i + h + 8, y - 4); c.stroke(); }
  c.restore();
}
// 뜨거움(0~3)만큼 아래에서 올라오는 색
export function 달굼(c, x, y, w, h, r, 열, 쿵) {
  if (열 <= .02) return;
  const a = 열 < 1 ? .16 * 열 : 열 < 2 ? 섞(.16, .3, 열 - 1) : 섞(.3, .55, 열 - 2) + 쿵 * .12, g = c.createLinearGradient(0, y + h, 0, y);
  g.addColorStop(0, 열 < 1.4 ? '#8a6a10' : '#C2330F'); g.addColorStop(1, 열 < 1.4 ? '#8a6a1022' : '#C2330F44');
  c.globalAlpha = 끼움(a * 1.5); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); c.globalAlpha = 1;
}

// 동물: x, 발끝 높이, 키
export function 동물(c, i, x, 발, h, { 자 = '평소', sx = 1, sy = 1, 각 = 0 } = {}) {
  const w = h * 288 / 264, n = ((i % 12) + 12) % 12;
  c.save(); c.translate(x, 발); c.rotate(각); c.scale(sx, sy);
  c.drawImage(자세[자], n % 4 * 288, (n / 4 | 0) * 264, 288, 264, -w / 2, -h * .985, w, h);
  c.restore();
}
// 잔그림 0·1 심지 불꽃, 3 그을린 바닥
export function 잔(c, n, x, y, r, { sx = 1, sy = 1 } = {}) {
  c.save(); c.translate(x, y); c.scale(sx, sy); c.drawImage(잔그림, n * 240, 0, 240, 240, -r, -r, r * 2, r * 2); c.restore();
}
const 폭탄몸 = { x: 163, y: 212, r: 90 }, 심지 = [[244, 62], [240, 60], [232, 58], [234, 42]];
function 폭탄(c, x, y, r, t, 단, 불, 각) {
  const k = r / 폭탄몸.r, fx = (심지[단][0] - 폭탄몸.x) * k, fy = (심지[단][1] - 폭탄몸.y) * k, f = Math.floor(t * 12), R = r * (.42 + 불 * .42);
  c.save(); c.translate(x, y); c.rotate(각);
  c.drawImage(폭탄그림, 단 * 320, 0, 320, 340, -폭탄몸.x * k, -폭탄몸.y * k, 320 * k, 340 * k);
  잔(c, Math.abs(f % 2), fx + (f % 3 - 1) * r * .03, fy - R * .72, R, { sx: f % 4 < 2 ? 1 : -1 });
  c.restore();
}
// 숫자가 클수록 크고 붉고 떨린다. v는 2배를 하기 전 크기, 적힌 수는 v × 곱
export const 폭단 = (v) => (v < 13 ? 0 : v < 23 ? 1 : v < 37 ? 2 : 3);
export const 폭크 = (v) => 16 + Math.min(15, v * .32);
export function 숫자폭탄(c, x, y, v, 곱, t, { 각 = 0, 쿵 = 0, 배 = 1 } = {}) {
  const n = 폭단(v), r = 폭크(v) * 배 * (1 + 쿵 * (.1 + n * .04));
  if (!덜움직임) x += (난(Math.floor(t * 30)) - .5) * n * 1.2 * 배;
  폭탄(c, x, y, r, t, n, .4 + n * .2, 각);
  c.save(); c.font = 글꼴(r * .95); c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = r * .3; c.strokeStyle = '#0B1026';
  c.strokeText(v * 곱, x, y + r * .34); c.fillStyle = '#FFF6D8'; c.fillText(v * 곱, x, y + r * .34); c.restore();
}
// 시한폭탄: 적힌 수가 없고, 박마다 부풀며 늘 떤다
export function 시계폭탄(c, x, y, r, t, 쿵 = 0) {
  const R = r * (1 + 쿵 * .16), 각 = 덜움직임 ? 0 : (난(Math.floor(t * 24)) - .5) * .22;
  c.save(); c.translate(x, y); c.rotate(각); c.drawImage(시계그림, -R, -R, R * 2, R * 2); c.restore();
}
// 복불복 상자. 열림 = 뚜껑이 열린 그림
export function 선물상자(c, x, y, r, { 열림 = false, 각 = 0, 진 = 1 } = {}) {
  c.save(); c.globalAlpha *= 진; c.translate(x, y); c.rotate(각); c.drawImage(상자그림, 열림 ? 200 : 0, 0, 200, 200, -r, -r, r * 2, r * 2); c.restore();
}
const 폭발장 = [.04, .1, .19, .31, .46, .63, .82, 1.05];
export function 폭발(c, x, y, r, e) {
  if (e < 0 || e >= 1.05) return;
  c.drawImage(폭발그림, 폭발장.findIndex(v => e < v) * 320, 0, 320, 320, x - r, y - r, r * 2, r * 2);
}
export function 공(c, x, y, r, 진 = 1) {
  c.save(); c.globalAlpha *= 진; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = 금; c.fill();
  c.lineWidth = r * .26; c.strokeStyle = 먹; c.stroke(); c.restore();
}
// 터진 사람에게서 쏟아지는 금화
export function 쏟음(c, x, y, e, 수, 씨) {
  for (let k = 0; k < 수; k++) {
    const a = -1.57 + (난(씨 + k) - .5) * 2.7, v = 110 + 난(씨 + k + 40) * 150;
    공(c, x + Math.cos(a) * v * e, y + Math.sin(a) * v * e + 330 * e * e, 4.5, 끼움((1.1 - e) * 3));
  }
}

// ── 노래의 어디쯤인가 ── t는 곡이 시작하고 지난 초
export function 지난박(곡, t) { let j = -1; while (j + 1 < 곡.탭.length && 곡.탭[j + 1].t <= t) j++; return j; }
export function 북자리(곡, t) {
  const b = 곡.북; let k = 0;
  while (k + 1 < b.length && b[k + 1].t <= t) k++;
  return { 칸: b[k], q: 끼움((t - b[k].t) / (b[k + 1] ? b[k + 1].t - b[k].t : .6)) };
}
// 곡이 갈수록, 절이 갈수록 뜨거워진다
export const 뜨거움 = (연습판, 판번호, 절) => (연습판 ? .4 : [.5, 1.3, 1.2][판번호 - 1] + 절 * (판번호 === 3 ? .42 : .25));
