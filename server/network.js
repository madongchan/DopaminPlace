// 노트북의 LAN IP를 찾고, 접속 주소와 QR을 만든다.
// 와이파이를 바꾸면 IP가 달라지므로 서버가 시작할 때마다 새로 찾는다.
import os from 'node:os';
import { isIP } from 'node:net';
import QRCode from 'qrcode';

export function 접속구분(socket) {
  const h = socket.handshake.headers;
  const 정리 = (값) => String(값 || '').trim().toLowerCase().replace(/^::ffff:/, '');
  const 원격 = 정리(socket.handshake.address);
  const 루프백 = 원격 === '::1' || /^127\./.test(원격);
  const 노트북 = 루프백 && !['cf-connecting-ip', 'x-forwarded-for', 'forwarded']
    .some(k => Object.hasOwn(h, k));
  const Railway = !!process.env.RAILWAY_PUBLIC_DOMAIN;

  let 주소 = 원격;
  if (루프백 && Object.hasOwn(h, 'cf-connecting-ip')) {
    주소 = 정리(h['cf-connecting-ip']);
  } else if (Railway && h['x-forwarded-for']) {
    주소 = 정리(String(h['x-forwarded-for']).split(',').at(-1));
  }
  if (!isIP(주소)) 주소 = 원격;
  // IPv6는 한 사람이 뒤 64비트를 마음대로 바꿀 수 있어 앞 64비트로 묶는다.
  if (isIP(주소) === 6) {
    const [앞, 뒤 = ''] = 주소.split('::');
    const 앞칸 = 앞 ? 앞.split(':') : [], 뒤칸 = 뒤 ? 뒤.split(':') : [];
    const 칸 = 주소.includes('::') ? [...앞칸, ...Array(Math.max(0, 8 - 앞칸.length - 뒤칸.length)).fill('0'), ...뒤칸] : 앞칸;
    주소 = 칸.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
  }

  const 내부망 = !Railway && !루프백 && isIP(원격) === 4 && 점수(원격) > 0;
  return { 주소, 노트북, 외부: !노트북 && !내부망 };
}

// 터널 주소(npm run tunnel). 진행자가 /admin에서 넣을 수도 있다. — 8단계
// Railway에 올리면 공개 도메인이 환경변수로 들어온다. 그때는 LAN IP 대신 그 주소를 쓴다.
let 터널주소 = process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : null;

export function 터널주소설정(url) {
  터널주소 = url && url.trim() ? url.trim() : null;
  return 터널주소;
}

export function LAN주소찾기() {
  const 후보 = [];
  for (const [이름, 목록] of Object.entries(os.networkInterfaces())) {
    for (const i of 목록 || []) {
      if (i.family !== 'IPv4' || i.internal) continue;
      // 가상 어댑터(VMware, VirtualBox, WSL, Hyper-V)는 휴대폰이 접속할 수 없다.
      if (/vmware|virtualbox|vethernet|wsl|loopback|hyper-v/i.test(이름)) continue;
      후보.push({ 이름, 주소: i.address });
    }
  }
  // 192.168.x.x 사설망을 가장 먼저 쓴다(집·행사장 공유기 대부분).
  후보.sort((a, b) => 점수(b.주소) - 점수(a.주소));
  return 후보;
}

function 점수(ip) {
  if (ip.startsWith('192.168.')) return 3;
  if (ip.startsWith('10.')) return 2;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return 1;
  return 0;
}

export function 접속주소(port) {
  if (터널주소) return 터널주소;
  const 목록 = LAN주소찾기();
  if (목록.length === 0) return `http://localhost:${port}`;
  return `http://${목록[0].주소}:${port}`;
}

// ── IP 변화 감시 ────────────────────────────────────────────
// 행사장에서 와이파이를 바꾸거나 자리를 옮기면 노트북 IP가 달라진다.
// 서버는 0.0.0.0에 붙어 있어 새 IP로도 계속 받지만, TV에 뜬 주소·QR이 옛것이면
// 참가자가 접속하지 못한다. 그래서 3초마다 확인해서 바뀌면 알려준다.
let 감시타이머 = null;
let 마지막주소 = null;

export function IP감시시작(port, 바뀌면) {
  마지막주소 = 접속주소(port);
  if (감시타이머) clearInterval(감시타이머);
  감시타이머 = setInterval(() => {
    const 지금 = 접속주소(port);
    if (지금 === 마지막주소) return;
    const 이전 = 마지막주소;
    마지막주소 = 지금;
    바뀌면(지금, 이전);
  }, 3000);
  감시타이머.unref?.();   // 이 타이머 때문에 Ctrl+C가 안 먹는 일이 없도록
}

export function 감시주소맞추기(port) {
  // 터널 주소를 켜고 끌 때처럼, 밖에서 주소를 바꿨으면 기준값도 같이 맞춘다.
  마지막주소 = 접속주소(port);
}

export async function QR만들기(url) {
  // 외부 CDN을 쓰지 않는다. 서버가 QR 이미지를 data URL로 만들어 보낸다.
  return QRCode.toDataURL(url, {
    width: 520,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#00103D', light: '#FFFFFF' }
  });
}
