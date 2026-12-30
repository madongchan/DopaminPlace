// 「폭탄 돌리기」 음악 — TV에서만 난다. 다 아는 가락에 춤곡 드럼과 베이스를 깔고, 브라우저가 직접 만든다(파일 없음).
import { 폭탄값 } from './rule.js';

const 높이 = (m) => 440 * 2 ** ((m - 69) / 12);

// 곡 하나를 맡는다. 영 = 곡이 시작하는 오디오 시계 시각
export function 악단({ ctx, 모음 }, 곡, 판번호, 연습판, 영) {
  const 눌림 = ctx.createDynamicsCompressor(), 노래 = ctx.createGain(), 효과 = ctx.createGain(), 끝단 = ctx.createGain();
  눌림.threshold.value = -14; 눌림.ratio.value = 5; 노래.gain.value = .75; 효과.gain.value = .85;
  노래.connect(눌림).connect(끝단); 효과.connect(끝단); 끝단.connect(모음);
  const 잡음 = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate), d = 잡음.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  let 주 = 노래;

  const 울림 = (t, f, 길, v, 꼴 = 'sine', f2) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 꼴; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + 길 * .5);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + 길);
    o.connect(g).connect(주); o.start(t); o.stop(t + 길 + .02);
  };
  const 치직 = (t, 길, v, 꼴, f) => {
    const n = ctx.createBufferSource(), g = ctx.createGain(), h = ctx.createBiquadFilter();
    h.type = 꼴; h.frequency.value = f; n.buffer = 잡음; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + 길);
    n.connect(h).connect(g).connect(주); n.start(t); n.stop(t + 길);
  };
  const 톱 = (t, f, 길, v, 자 = 2600) => {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), h = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f * 1.006;
    h.type = 'lowpass'; h.frequency.setValueAtTime(자 * 1.6, t); h.frequency.exponentialRampToValueAtTime(자 * .5, t + 길);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + 길 * .6); g.gain.exponentialRampToValueAtTime(.0004, t + 길);
    o.connect(h); o2.connect(h); h.connect(g).connect(주); o.start(t); o2.start(t); o.stop(t + 길 + .02); o2.stop(t + 길 + .02);
  };
  const 쿵 = (t, v = .75) => { 울림(t, 150, .2, v, 'sine', 46); 치직(t, .012, .14, 'highpass', 2500); };
  const 짝 = (t, v = .3) => { 치직(t, .13, v, 'bandpass', 1700); 치직(t + .012, .1, v * .7, 'bandpass', 2300); };
  const 칙 = (t, 길 = .035, v = .09) => 치직(t, 길, v, 'highpass', 8500);

  const 마지막 = 판번호 === 3 && !연습판;
  const 살금살금 = (절) => 마지막 && 절 < 1;                                   // 마지막 곡은 조용히 시작한다
  let 멜i = 0, 북i = 0, 틱i = 0;

  function 가락(m, t) {
    const 살금 = 살금살금(m.절);
    톱(t, 높이(m.m + (살금 ? -12 : 0)), Math.max(.09, m.d * .9), 살금 ? .13 : .12, 살금 ? 1100 : 2400 + m.절 * 500);
    if (판번호 >= 2 && m.절 >= 2) 톱(t, 높이(m.m + 12), Math.max(.08, m.d * .7), .045, 4200);
    if (m.절 >= 3) 톱(t, 높이(m.m - 12), Math.max(.08, m.d * .8), .06, 1800);
  }
  // 폭탄이 손을 옮길 때마다 심지가 타는 소리. 숫자가 클수록 높고 세다
  function 심지(k, t, 폭탄들) {
    for (const b of 폭탄들) {
      if (b.끝 != null || k < b.i0) continue;
      const v = 폭탄값(b, k, 1);
      치직(t, .09, Math.min(.3, .07 + v * .003), 'bandpass', 1400 + v * 70);
      울림(t, 260 * 2 ** (Math.min(v, 48) / 24), .07, .07, 'square');
    }
  }
  function 장단(b, t, 신남) {
    if (b.예 != null) { 짝(t, .2); 울림(t, b.예 === 3 ? 1320 : 880, .09, .2, 'triangle'); return; }     // 넷 셋 둘 하나
    const g = b.g, 저 = 높이(36 + b.베 % 12);
    if (살금살금(b.절)) { 쿵(t, .4); 톱(t, 저, g * .3, .2, 500); if (b.홀) 칙(t + g / 2); }
    else {
      쿵(t); if (b.홀) 짝(t); 칙(t + g / 2, .08, .11);
      톱(t, 저, g * .32, .2, 700); 톱(t + g / 2, 저 * 2, g * .36, .2, 900);
      for (const v of [0, 7, 12]) 톱(t + g / 2, 높이(60 + b.베 % 12 + v), g * .26, .028, 2800);
      if (신남 || b.절 >= 2) { 칙(t + g / 4, .03, .05); 칙(t + g * .75, .03, .06); }
    }
    if (b.b === 0 && b.절 > 0) 치직(t, .28, .26, 'highpass', 5000);
    if (연습판) return;
    // 절이 끝나기 두 박 전부터 북이 몰아치고 바람 소리가 올라간다
    if (b.남 <= 2) for (let k = 0; k < 4; k++) 치직(t + g * k / 4, .07, .1 + .035 * k + (b.남 === 1 ? .07 : 0), 'bandpass', 1500 + k * 250);
    if (b.남 === 4) {
      const n = ctx.createBufferSource(), h = ctx.createBiquadFilter(), G = ctx.createGain();
      n.buffer = 잡음; n.loop = true; h.type = 'bandpass'; h.Q.value = 2; h.frequency.setValueAtTime(500, t); h.frequency.exponentialRampToValueAtTime(7000, t + g * 4);
      G.gain.setValueAtTime(.001, t); G.gain.exponentialRampToValueAtTime(.16, t + g * 4);
      n.connect(h).connect(G).connect(노래); n.start(t); n.stop(t + g * 4);
    }
    if (b.남 === 1 && b.끝절) {
      const e = t + g;
      쿵(e, .9); 치직(e, .29, .3, 'highpass', 4500);
      for (const v of [0, 7, 12, 16]) 톱(e, 높이(48 + 곡.으뜸 + (v === 16 && 곡.단조 ? 15 : v)), .9, .09, 2600);
    }
  }
  const 따로 = (f) => { 주 = 효과; try { f(ctx.currentTime); } finally { 주 = 노래; } };

  return {
    // 조금 앞까지만 예약한다. 폭탄이 어디 있는지에 따라 소리가 달라지기 때문이다. 이미 지난 음은 버린다
    흐르기({ 폭탄, 다연 }) {
      const 지금 = ctx.currentTime, 앞 = 지금 + .16;
      const 차례 = (줄, i, 내기) => { while (i < 줄.length && 영 + 줄[i].t < 앞) { const x = 줄[i++], t = 영 + x.t; if (t > 지금 - .03) 내기(x, Math.max(t, 지금), i - 1); } return i; };
      멜i = 차례(곡.멜, 멜i, 가락);
      틱i = 차례(곡.탭, 틱i, (x, t, k) => 심지(k, t, 폭탄));
      북i = 차례(곡.북, 북i, (b, t) => 장단(b, t, 다연 > 1));
    },
    // 터지면 노래가 잠깐 숨을 죽인다
    펑() {
      const t0 = ctx.currentTime;
      노래.gain.cancelScheduledValues(t0); 노래.gain.setValueAtTime(.06, t0); 노래.gain.setValueAtTime(.06, t0 + .42); 노래.gain.linearRampToValueAtTime(.75, t0 + .8);
      따로((t) => {
        울림(t, 140, .75, .75, 'sine', 28); 울림(t, 70, .5, .35, 'triangle', 24); 치직(t, .29, .55, 'lowpass', 1500); 치직(t, .14, .3, 'highpass', 2500);
        for (let k = 0; k < 6; k++) 울림(t + .3 + k * .06, 1900 - k * 170, .09, .05, 'triangle');
      });
    },
    // 상자가 열리는 「짜잔」
    열림() { 따로((t) => { 울림(t, 392, .16, .2, 'triangle'); for (const f of [523, 659, 784]) 울림(t + .14, f, .7, .14, 'triangle'); }); },
    끄기() { 끝단.disconnect(); }
  };
}
