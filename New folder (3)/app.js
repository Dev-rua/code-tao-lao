import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// =========================================================
// ÂM NHẠC SÁO TRÚC & ĐÀN TRANH TRUYỀN THỐNG DỊU ÊM
// =========================================================
class AudioSynth {
  constructor() {
    this.ctx = null; this.master = null; this.reverb = null; this.playing = false; this.muted = false; this.volume = 0.35;
    this.pentatonic = [293.66, 329.63, 392, 440, 493.88, 587.33, 659.25, 783.99, 880, 987.77];
    this.motif = [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 2, 5, 7, 6, 4, 2];
    this.step = 0; this.timers = [];
  }
  _init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(this.ctx.destination);
    this.reverb = this.ctx.createDelay(); this.reverb.delayTime.value = 0.3;
    const rfb = this.ctx.createGain(); rfb.gain.value = 0.4;
    const rf = this.ctx.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 2000;
    this.reverb.connect(rfb); rfb.connect(rf); rf.connect(this.reverb); this.reverb.connect(this.master);
  }
  start() {
    this._init(); if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.playing) return; this.playing = true;
    this._sched_zither(); this._sched_flute(); this._cricket();
  }
  stop() { this.playing = false; this.timers.forEach(clearTimeout); this.timers = []; }
  toggleMute() {
    if (!this.playing) return true;
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.linearRampToValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime + 0.2);
    }
    return this.muted;
  }
  _zither(freq, t, vel = 0.4) {
    if (!this.ctx || this.muted) return;
    const o1 = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    o1.type = 'triangle'; o1.frequency.value = freq; o2.type = 'sine'; o2.frequency.value = freq * 2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.25, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    f.type = 'lowpass'; f.frequency.setValueAtTime(freq * 4, t); f.frequency.exponentialRampToValueAtTime(freq * 1.2, t + 1);
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.master); g.connect(this.reverb);
    o1.start(t); o2.start(t); o1.stop(t + 2.3); o2.stop(t + 2.3);
  }
  _flute(freq, t, dur = 1.8) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain(); lfo.frequency.value = 5; lg.gain.value = freq * 0.015; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); g.connect(this.reverb);
    lfo.start(t); o.start(t); lfo.stop(t + dur); o.stop(t + dur);
  }
  playChime() {
    this._init(); if (!this.ctx) return; if (this.ctx.state === 'suspended') this.ctx.resume();
    const t = this.ctx.currentTime;
    [587.33, 880, 1174.66, 1760].forEach((f, i) => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + i * 0.05); g.gain.linearRampToValueAtTime(0.1 / (i + 1), t + i * 0.05 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.05 + 1.5);
      o.connect(g); g.connect(this.master); o.start(t + i * 0.05); o.stop(t + i * 0.05 + 2);
    });
  }
  _cricket() {
    if (!this.playing || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 4600 + Math.random() * 400;
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < 4; i++) { g.gain.linearRampToValueAtTime(0.012, t + i * 0.05 + 0.01); g.gain.linearRampToValueAtTime(0, t + i * 0.05 + 0.03); }
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.25);
    const id = setTimeout(() => this._cricket(), 2500 + Math.random() * 4500); this.timers.push(id);
  }
  _sched_zither() {
    if (!this.playing || !this.ctx) return;
    const t = this.ctx.currentTime;
    const ni = this.motif[this.step % this.motif.length];
    this._zither(this.pentatonic[ni % this.pentatonic.length], t, 0.4);
    if (Math.random() > 0.45) this._zither(this.pentatonic[(ni + 2) % this.pentatonic.length], t + 0.2, 0.28);
    this.step++;
    const id = setTimeout(() => this._sched_zither(), 1200 + Math.sin(this.step * 0.3) * 300); this.timers.push(id);
  }
  _sched_flute() {
    if (!this.playing || !this.ctx) return;
    const hi = [3, 4, 5, 6, 7, 8];
    this._flute(this.pentatonic[hi[Math.floor(Math.random() * hi.length)]], this.ctx.currentTime + 0.1, 2.0);
    const id = setTimeout(() => this._sched_flute(), 5500 + Math.random() * 4500); this.timers.push(id);
  }
}
const audioSynth = new AudioSynth();

// =========================================================
// TEXTURE GENERATOR CHO ẢNH & LIỄN TREO DƯỚI LỒNG ĐÈN
// (TÁI TẠO CHUẨN XÁC NGHỆ THUẬT ĐÈN TRỜI & CÔ GÁI NHƯ ẢNH MẪU)
// =========================================================
function makeRomanticImageTexture(item) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 680;
  const ctx = c.getContext('2d');

  // 1. Nền đêm huyền ảo tím đen ấm áp
  const bg = ctx.createLinearGradient(0, 0, 0, 680);
  bg.addColorStop(0, '#2d112d');
  bg.addColorStop(0.35, '#1e0c24');
  bg.addColorStop(0.7, '#14061a');
  bg.addColorStop(1, '#09030d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 680);

  // 2. Viền đôi mạ vàng hoàng gia sang trọng
  ctx.strokeStyle = '#d97706'; ctx.lineWidth = 12; ctx.strokeRect(10, 10, 492, 660);
  ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.5; ctx.strokeRect(18, 18, 476, 644);
  ctx.strokeStyle = 'rgba(251,191,36,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(26, 26, 460, 628);

  // 3. Tán hoa đào phía trên buông rủ (chuẩn ảnh mẫu)
  ctx.save();
  for (let b = 0; b < 6; b++) {
    const bx = 40 + b * 85, by = 35 + (b % 2) * 20;
    ctx.strokeStyle = 'rgba(65, 25, 35, 0.7)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx, 20); ctx.quadraticCurveTo(bx + 25, by + 30, bx + 50, by + 50); ctx.stroke();
    for (let f = 0; f < 12; f++) {
      const fx = bx + (Math.random() - 0.2) * 60, fy = by + Math.random() * 55;
      const fr = 3 + Math.random() * 5;
      ctx.fillStyle = f % 2 === 0 ? '#ff7597' : '#ffa8cb';
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // 4. Ngọn đèn trời toả ánh hào quang vàng rực rỡ ở phía trên (chuẩn xác như ảnh mẫu)
  const lx = 256, ly = 210;
  // Hào quang tỏa sáng rực rỡ
  const halo = ctx.createRadialGradient(lx, ly, 15, lx, ly, 180);
  halo.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
  halo.addColorStop(0.25, 'rgba(254, 240, 138, 0.75)');
  halo.addColorStop(0.55, 'rgba(251, 191, 36, 0.35)');
  halo.addColorStop(0.85, 'rgba(245, 158, 11, 0.1)');
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(lx, ly, 180, 0, Math.PI * 2); ctx.fill();

  // Hình dáng chiếc đèn trời (Sky Lantern) đang bay lên
  ctx.save();
  const lanternGrad = ctx.createLinearGradient(lx, ly - 70, lx, ly + 50);
  lanternGrad.addColorStop(0, '#fffdf0');
  lanternGrad.addColorStop(0.3, '#fef08a');
  lanternGrad.addColorStop(0.8, '#f59e0b');
  lanternGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = lanternGrad;
  ctx.shadowColor = '#fde047'; ctx.shadowBlur = 35;

  ctx.beginPath();
  ctx.moveTo(lx - 42, ly + 38);
  ctx.bezierCurveTo(lx - 58, ly - 10, lx - 48, ly - 65, lx, ly - 70);
  ctx.bezierCurveTo(lx + 48, ly - 65, lx + 58, ly - 10, lx + 42, ly + 38);
  ctx.closePath();
  ctx.fill();

  // Bấc lửa phát sáng chói lọi ở đáy đèn
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(lx, ly + 32, 14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Các đèn trời nhỏ bay xa xa phía sau
  const distantLanterns = [
    { x: 100, y: 140, r: 8 }, { x: 390, y: 120, r: 10 }, { x: 430, y: 220, r: 7 },
    { x: 80, y: 260, r: 6 }, { x: 350, y: 300, r: 5 }
  ];
  distantLanterns.forEach(dl => {
    const dg = ctx.createRadialGradient(dl.x, dl.y, 1, dl.x, dl.y, dl.r * 2.2);
    dg.addColorStop(0, '#fff'); dg.addColorStop(0.4, '#fde047'); dg.addColorStop(1, 'transparent');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(dl.x, dl.y, dl.r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.ellipse(dl.x, dl.y, dl.r * 0.8, dl.r * 1.2, 0, 0, Math.PI * 2); ctx.fill();
  });

  // 5. Hình bóng gò đất và cô gái dịu dàng giơ tay nâng đèn trời (chuẩn như ảnh người dùng gửi)
  ctx.save();
  // Gò đồi thoai thoải
  ctx.fillStyle = '#14081c';
  ctx.beginPath();
  ctx.ellipse(256, 550, 260, 90, 0, 0, Math.PI * 2);
  ctx.fill();

  // Thân hình cô gái (váy thướt tha, vóc dáng thanh tú)
  const gx = 252, gy = 360;
  ctx.fillStyle = '#d97706'; // Sắc nâu cam ánh lửa ấm áp rọi vào người
  // Váy dài buông rủ
  ctx.beginPath();
  ctx.moveTo(gx - 8, gy + 55);
  ctx.quadraticCurveTo(gx - 30, gy + 110, gx - 38, gy + 165);
  ctx.lineTo(gx + 42, gy + 165);
  ctx.quadraticCurveTo(gx + 26, gy + 110, gx + 12, gy + 55);
  ctx.closePath();
  ctx.fill();

  // Thân áo trên
  ctx.beginPath();
  ctx.moveTo(gx - 9, gy + 55);
  ctx.lineTo(gx - 13, gy + 12);
  ctx.lineTo(gx + 12, gy + 10);
  ctx.lineTo(gx + 10, gy + 55);
  ctx.closePath();
  ctx.fill();

  // Cổ và đầu nghiêng ngước nhìn lên đèn trời
  ctx.beginPath(); ctx.arc(gx - 1, gy - 2, 13, 0, Math.PI * 2); ctx.fill();
  // Mái tóc dài bay trong gió
  ctx.fillStyle = '#100516';
  ctx.beginPath();
  ctx.moveTo(gx - 8, gy - 12);
  ctx.quadraticCurveTo(gx - 28, gy + 8, gx - 24, gy + 50);
  ctx.lineTo(gx - 12, gy + 32);
  ctx.closePath();
  ctx.fill();

  // Đôi cánh tay thon giơ lên nâng đón ngọn đèn trời
  ctx.strokeStyle = '#d97706'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx - 6, gy + 16);
  ctx.quadraticCurveTo(gx - 14, gy - 28, lx - 18, ly + 40); // Tay trái
  ctx.moveTo(gx + 6, gy + 15);
  ctx.quadraticCurveTo(gx + 2, gy - 32, lx + 12, ly + 36);  // Tay phải
  ctx.stroke();

  // Bàn tay nhỏ bé đón ánh sáng
  ctx.fillStyle = '#fde68a';
  ctx.beginPath(); ctx.arc(lx - 18, ly + 38, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(lx + 12, ly + 35, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 6. Những đốm sao và bụi tiên lấp lánh bay quanh (fairy stardust)
  for (let s = 0; s < 55; s++) {
    const sx = 30 + Math.random() * 452;
    const sy = 80 + Math.random() * 520;
    const sr = 1 + Math.random() * 3.0;
    ctx.fillStyle = Math.random() > 0.4 ? '#fef08a' : '#f472b6';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }

  // Cánh hoa đào rơi rải rác dưới gốc đồi
  for (let p = 0; p < 25; p++) {
    const px = 40 + Math.random() * 432;
    const py = 480 + Math.random() * 160;
    ctx.fillStyle = '#ff7597';
    ctx.beginPath();
    ctx.ellipse(px, py, 3.5, 7, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}

// =========================================================
// TEXTURE GENERATOR CHO LIỄN ĐỎ LỜI CHÚC (CHUẨN XÁC NHƯ ẢNH MẪU)
// =========================================================
function makeScrollTexture(item) {
  const c = document.createElement('canvas'); c.width = 300; c.height = 900;
  const ctx = c.getContext('2d');

  // 1. Nền lụa đỏ tươi rực rỡ chuẩn phong cách liễn chúc Trung Thu (như ảnh 2)
  const bg = ctx.createLinearGradient(0, 0, 300, 0);
  bg.addColorStop(0, '#e52300');
  bg.addColorStop(0.2, '#ff3814');
  bg.addColorStop(0.5, '#ff4622');
  bg.addColorStop(0.8, '#ff3814');
  bg.addColorStop(1, '#d81e00');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 300, 900);

  // 2. Viền vàng kim tuyến xung quanh mép liễn
  ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 3.5;
  ctx.strokeRect(6, 6, 288, 888);

  // 3. Họa tiết trang trí vàng ở đỉnh và đáy liễn (như ảnh mẫu)
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 36px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Họa tiết đỉnh: (   •   •   )
  ctx.fillText('(', 42, 38);
  ctx.fillText(')', 258, 38);
  ctx.beginPath(); ctx.arc(105, 38, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(195, 38, 5.5, 0, Math.PI * 2); ctx.fill();

  // Họa tiết đáy: (   •   •   )
  ctx.fillText('(', 42, 862);
  ctx.fillText(')', 258, 862);
  ctx.beginPath(); ctx.arc(105, 862, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(195, 862, 5.5, 0, Math.PI * 2); ctx.fill();

  // 4. Lời chúc viết dọc theo dải liễn bằng chữ thư pháp vàng kim 3D uốn lượn (chuẩn xác theo ảnh mẫu)
  const lines = item.lines || [
    'Chúc', 'anh', 'trung', 'thu vui', 'vẻ, lúc', 'nào', 'cũng', 'bình', 'yên và', 'hạnh', 'phúc.'
  ];

  ctx.save();
  ctx.fillStyle = '#fff466';
  ctx.shadowColor = '#b32200';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2.5;
  ctx.shadowOffsetY = 3.5;
  ctx.font = 'italic bold 42px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const startY = 135;
  const endY = 785;
  const lineSpacing = (endY - startY) / (lines.length - 1);

  lines.forEach((line, i) => {
    ctx.fillText(line, 150, startY + i * lineSpacing);
  });
  ctx.restore();

  return c;
}

// =========================================================
// CẤU HÌNH NHẠC NỀN & 10 ẢNH KỶ NIỆM TREO DƯỚI LỒNG ĐÈN
// =========================================================
// 1. Nhạc nền: Đặt file nhạc vào thư mục dự án với tên nhac.mp3 hoặc music.mp3.
export const CUSTOM_BGM_URL = './nhac.mp3';

// 2. 10 Ảnh kỷ niệm: Bạn có thể gửi ảnh hoặc chép ảnh vào thư mục dự án
// và đặt tên tương ứng (photo1.jpg đến photo10.jpg hoặc .png)
export const CUSTOM_LANTERN_PHOTOS = {
  'img-1': './photos/photo1.jpg',
  'img-2': './photos/photo2.jpg',
  'img-3': './photos/photo3.jpg',
  'img-4': './photos/photo4.jpg',
  'img-5': './photos/photo5.jpg',
  'img-6': './photos/photo6.jpg',
  'img-7': './photos/photo7.jpg',
  'img-8': './photos/photo8.jpg',
  'img-9': './photos/photo9.jpg',
  'img-10': './photos/photo10.jpg'
};

// =========================================================
// DANH SÁCH LỒNG ĐÈN (10 ẢNH KỶ NIỆM & 8 LIỄN LỜI CHÚC)
// =========================================================
const LANTERNS = [
  // 10 LỒNG ĐÈN TREO ẢNH KỶ NIỆM (img-1 ĐẾN img-10)
  { id: 'img-1', type: 'image', title: 'Khoảnh khắc 1' },
  { id: 'img-2', type: 'image', title: 'Khoảnh khắc 2' },
  { id: 'img-3', type: 'image', title: 'Khoảnh khắc 3' },
  { id: 'img-4', type: 'image', title: 'Khoảnh khắc 4' },
  { id: 'img-5', type: 'image', title: 'Khoảnh khắc 5' },
  { id: 'img-6', type: 'image', title: 'Khoảnh khắc 6' },
  { id: 'img-7', type: 'image', title: 'Khoảnh khắc 7' },
  { id: 'img-8', type: 'image', title: 'Khoảnh khắc 8' },
  { id: 'img-9', type: 'image', title: 'Khoảnh khắc 9' },
  { id: 'img-10', type: 'image', title: 'Khoảnh khắc 10' },

  // 8 LỒNG ĐÈN TREO LIỄN ĐỎ LỜI CHÚC (CHUẨN THEO ẢNH MẪU)
  {
    id: 'scroll-1',
    type: 'scroll',
    lines: ['Chúc', 'anh', 'trung', 'thu vui', 'vẻ, lúc', 'nào', 'cũng', 'bình', 'yên và', 'hạnh', 'phúc.']
  },
  {
    id: 'scroll-2',
    type: 'scroll',
    lines: ['Chúc', 'em', 'trung', 'thu vui', 'vẻ, lúc', 'nào', 'cũng', 'bình', 'yên và', 'hạnh', 'phúc.']
  },
  {
    id: 'scroll-3',
    type: 'scroll',
    lines: ['Chúc', 'em', 'một đời', 'bình an,', 'vạn sự', 'như ý,', 'mãi mãi', 'mỉm cười', 'rạng rỡ.']
  },
  {
    id: 'scroll-4',
    type: 'scroll',
    lines: ['Trăng', 'tròn', 'viên mãn,', 'chúc', 'tình yêu', 'đôi ta', 'trăm năm', 'bền chặt', 'bên nhau.']
  },
  {
    id: 'scroll-5',
    type: 'scroll',
    lines: ['Nguyện', 'cho', 'người yêu', 'luôn luôn', 'bình an,', 'an nhiên', 'hạnh phúc', 'suốt đời.']
  },
  {
    id: 'scroll-6',
    type: 'scroll',
    lines: ['Nắm tay', 'cùng em', 'đi qua', 'muôn mùa', 'trăng rằm,', 'mãi mãi', 'yêu thương', 'không phai.']
  },
  {
    id: 'scroll-7',
    type: 'scroll',
    lines: ['Gặp', 'được em', 'là điều', 'may mắn', 'nhất đời,', 'chúc em', 'mãi luôn', 'rạng ngời.']
  },
  {
    id: 'scroll-8',
    type: 'scroll',
    lines: ['Tình', 'duyên', 'vĩnh kết,', 'đồng tâm', 'bền chặt,', 'trọn đời', 'bên em', 'yêu em.']
  }
];

// =========================================================
// THREE.JS SCENE BUILDER
// =========================================================
function buildScene(container, onSelect) {
  let destroyed = false;
  const W = () => container.clientWidth || window.innerWidth;
  const H = () => container.clientHeight || window.innerHeight;

  // 1. Renderer (Tối ưu hiệu năng 60 FPS mượt mà)
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', precision: 'mediump' });
  renderer.setSize(W(), H());
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  // 2. Camera & Scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.0008);
  renderer.setClearColor(0x000000, 1.0);

  function computeResponsiveCameraConfig(w, h) {
    const aspect = w / h;
    let fov, camY, camZ, targetY, maxDist;

    if (aspect >= 1.5) {
      // Desktop widescreen (16:9, 16:10, 21:9)
      // Camera starts further back for a majestic, spacious view
      fov = 46;
      camY = 8.0;
      camZ = 37.5;
      targetY = 6.5;
      maxDist = 85;
    } else if (aspect >= 1.0) {
      // Tablet landscape / square (1.0 <= aspect < 1.5)
      const t = (1.5 - aspect) / 0.5;
      fov = 48;
      camY = 8.0 + t * 0.8;
      camZ = 37.5 + t * 8.5; // 37.5 -> 46.0
      targetY = 6.5 + t * 0.5;
      maxDist = 95;
    } else {
      // Mobile portrait (phones of all sizes, aspect < 1.0)
      // As screen gets narrower (e.g. 9:16 ~ 0.56, 9:19.5 ~ 0.46),
      // camera dynamically steps back and centers so canopy, moon, rabbits, and island are perfectly balanced vertically and horizontally
      const t = Math.min(1.0, Math.max(0, (1.0 - aspect) / 0.55));
      fov = 50;
      camY = 9.0 + t * 1.5;        // 9.0 -> 10.5
      camZ = 46.0 + t * 16.0;      // 46.0 -> 62.0
      targetY = 7.5 + t * 1.8;     // 7.5 -> 9.3 (centers moon + canopy + island)
      maxDist = 120;
    }

    return {
      fov,
      pos: new THREE.Vector3(0, camY, camZ),
      target: new THREE.Vector3(0, targetY, 0),
      maxDist
    };
  }

  const initialCamCfg = computeResponsiveCameraConfig(W(), H());
  const camera = new THREE.PerspectiveCamera(initialCamCfg.fov, W() / H(), 0.1, 1500);
  const defaultCamPos = new THREE.Vector3().copy(initialCamCfg.pos);
  const defaultCamTarget = new THREE.Vector3().copy(initialCamCfg.target);
  camera.position.copy(defaultCamPos);

  // 3. OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.05;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = Math.PI / 2 + 0.08;
  controls.minDistance = 11; controls.maxDistance = initialCamCfg.maxDist;
  controls.target.copy(defaultCamTarget);

  // 4. Bloom Pass
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W(), H()), 0.38, 0.28, 0.56);
  composer.addPass(bloomPass);

  // 5. Lighting
  scene.add(new THREE.AmbientLight(0x282035, 0.85));
  const hemi = new THREE.HemisphereLight(0x6366f1, 0x05050a, 0.55);
  hemi.position.set(0, 40, 0); scene.add(hemi);

  // 6. Sky Dome
  const skyGeo = new THREE.SphereGeometry(620, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(0x000000) },
      mid: { value: new THREE.Color(0x010103) },
      bot: { value: new THREE.Color(0x030205) }
    },
    vertexShader: `varying vec3 vWP; void main(){vec4 wp=modelMatrix*vec4(position,1.); vWP=wp.xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 top,mid,bot; varying vec3 vWP; void main(){float h=normalize(vWP).y; vec3 c=h>0.12?mix(mid,top,(h-0.12)/0.88):mix(bot,mid,max(0.,(h+0.25)/0.37)); gl_FragColor=vec4(c,1.);}`,
    side: THREE.BackSide, depthWrite: false,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // 7. BẦU TRỜI SAO
  const starC = document.createElement('canvas'); starC.width = 64; starC.height = 64;
  const sCtx = starC.getContext('2d');
  const sg = sCtx.createRadialGradient(32, 32, 0, 32, 32, 30);
  sg.addColorStop(0, 'rgba(255, 255, 255, 1)');
  sg.addColorStop(0.22, 'rgba(254, 240, 138, 0.95)');
  sg.addColorStop(0.55, 'rgba(251, 191, 36, 0.45)');
  sg.addColorStop(0.85, 'rgba(245, 158, 11, 0.12)');
  sg.addColorStop(1, 'rgba(245, 158, 11, 0)');
  sCtx.fillStyle = sg; sCtx.fillRect(0, 0, 64, 64);
  sCtx.strokeStyle = 'rgba(255, 255, 255, 0.90)'; sCtx.lineWidth = 1.6;
  sCtx.beginPath();
  sCtx.moveTo(32, 3); sCtx.lineTo(32, 61);
  sCtx.moveTo(3, 32); sCtx.lineTo(61, 32);
  sCtx.stroke();
  sCtx.strokeStyle = 'rgba(254, 240, 138, 0.55)'; sCtx.lineWidth = 1.0;
  sCtx.beginPath();
  sCtx.moveTo(13, 13); sCtx.lineTo(51, 51);
  sCtx.moveTo(13, 51); sCtx.lineTo(51, 13);
  sCtx.stroke();
  const starTex = new THREE.CanvasTexture(starC);

  const SC = 2200;
  const starGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(SC * 3);
  const sCol = new Float32Array(SC * 3);
  const sPhase = new Float32Array(SC);
  const sSpeed = new Float32Array(SC);
  const sBaseSize = new Float32Array(SC);

  const goldenStarPalette = [
    new THREE.Color(0xfde047),
    new THREE.Color(0xfbbf24),
    new THREE.Color(0xfef08a),
    new THREE.Color(0xf59e0b),
    new THREE.Color(0xfffbeb),
  ];

  for (let i = 0; i < SC; i++) {
    const r = 480 + Math.random() * 120;
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(2 * Math.random() - 1);
    sPos[i * 3] = r * Math.sin(p) * Math.cos(t);
    sPos[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
    sPos[i * 3 + 2] = r * Math.cos(p);

    const c = goldenStarPalette[Math.floor(Math.random() * goldenStarPalette.length)];
    sCol[i * 3] = c.r; sCol[i * 3 + 1] = c.g; sCol[i * 3 + 2] = c.b;

    sPhase[i] = Math.random() * Math.PI * 2;
    sSpeed[i] = 1.2 + Math.random() * 3.8;
    sBaseSize[i] = 2.4 + Math.random() * 3.8;
  }

  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
  starGeo.setAttribute('aSpeed', new THREE.BufferAttribute(sSpeed, 1));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sBaseSize, 1));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTexture: { value: starTex },
    },
    vertexShader: `
      uniform float uTime;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aSize;
      attribute vec3 color;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        float wave = sin(uTime * aSpeed + aPhase);
        float tw = 0.5 + 0.5 * wave;
        float flare = pow(tw, 3.8) * 0.65;
        vAlpha = 0.35 + 0.65 * tw + flare;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (0.65 + 0.6 * tw + flare) * (460.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // 8. MẶT TRĂNG RẰM CHÂN THẬT (CHUẨN XÁC THEO ẢNH CHỤP TRĂNG RẰM NGƯỜI DÙNG GỬI)
  const textureLoader = new THREE.TextureLoader();
  const moonTex = textureLoader.load('./moon.png', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  });
  moonTex.colorSpace = THREE.SRGBColorSpace;
  moonTex.generateMipmaps = true;
  moonTex.minFilter = THREE.LinearMipmapLinearFilter;
  moonTex.magFilter = THREE.LinearFilter;

  // Sử dụng CircleGeometry(25.0, 64) để ôm khít tuyệt đối đĩa mặt trăng tròn, không bị biến dạng
  const moonGeo = new THREE.CircleGeometry(25.0, 64);
  const moonMat = new THREE.MeshBasicMaterial({
    map: moonTex,
    color: 0xffffff,
    side: THREE.FrontSide
  });

  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(4.0, 29.0, -92.0);
  scene.add(moonMesh);

  // HÀO QUANG VẦNG TRĂNG RẰM ĐA TẦNG LUNG LINH HUYỀN ẢO
  const haloC = document.createElement('canvas'); haloC.width = 512; haloC.height = 512;
  const haloCtx = haloC.getContext('2d');
  const haloG = haloCtx.createRadialGradient(256, 256, 120, 256, 256, 256);
  haloG.addColorStop(0.0, 'rgba(255, 248, 220, 0.75)');
  haloG.addColorStop(0.35, 'rgba(254, 225, 115, 0.45)');
  haloG.addColorStop(0.55, 'rgba(251, 191, 36, 0.22)');
  haloG.addColorStop(0.78, 'rgba(245, 158, 11, 0.08)');
  haloG.addColorStop(1.0, 'rgba(245, 158, 11, 0.0)');
  haloCtx.fillStyle = haloG; haloCtx.fillRect(0, 0, 512, 512);

  const haloSp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(haloC),
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  haloSp.position.set(4.0, 29.0, -92.5);
  haloSp.scale.setScalar(25.0 * 2.5);
  scene.add(haloSp);

  const moonDir = new THREE.DirectionalLight(0xfffae8, 1.15);
  moonDir.position.set(4.0, 29.0, -92.0);
  moonDir.target.position.set(0, 5, 0);
  scene.add(moonDir); scene.add(moonDir.target);

  // 9. HÒN ĐẢO NỔI GỒ ĐẤT ĐÁ LOW-POLY FACETED GỒ GHỀ (RUGGED CRAGGY ROCK DOME)
  const islandGroup = new THREE.Group();
  scene.add(islandGroup);

  // Hàm tính toán cao độ gồ đất đá hình vòm tròn (Faceted Earthen Rock Dome)
  const getGroundY = (x, z) => {
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const rimR = 8.2 + Math.sin(ang * 3 + 1.2) * 0.45 + Math.cos(ang * 5) * 0.25;
    const normR = Math.min(1.0, r / rimR);
    const u = Math.sqrt(Math.max(0, 1.0 - normR * normR));
    const baseDome = 0.2 + Math.pow(u, 0.90) * 4.4;
    const cragY = (Math.sin(x * 0.35 + 0.6) * Math.cos(z * 0.35) * 0.42
                 + Math.sin(ang * 4.0) * 0.25) * u;
    return baseDome + cragY;
  };

  // Tạo hình cầu / vòm đá phân giải 22x12 segments để tạo các mảng đa giác gồ ghề rõ nét
  const widthSegs = 22;
  const heightSegs = 12;
  const islandGeo = new THREE.SphereGeometry(1.0, widthSegs, heightSegs);
  const iPos = islandGeo.attributes.position;

  for (let i = 0; i < iPos.count; i++) {
    const ox = iPos.getX(i);
    const oy = iPos.getY(i);
    const oz = iPos.getZ(i);
    const ang = Math.atan2(oz, ox);

    // Bán kính viền hữu cơ tự nhiên lượn sóng
    const rimR = 8.2 + Math.sin(ang * 3 + 1.2) * 0.45 + Math.cos(ang * 5) * 0.25;

    // 1. Mỏm đá lớn nhô ra (Macro crags)
    const macroCrag = Math.sin(ox * 2.2 + oy * 1.5) * Math.cos(oz * 2.2) * 0.45;
    // 2. Gờ đá giật cấp, bậc đá ngang (Terraced ledges)
    const ledge = Math.sin(oy * 5.5 + ang * 3.0) * 0.32;
    // 3. Khía nhọn đa giác sắc cạnh (Micro jagged facets)
    const microFacet = Math.cos(ox * 4.2 - oz * 3.5 + oy * 2.0) * 0.22
                     + Math.sin(ang * 7.0 + oy * 4.0) * 0.16;
    // 4. Jitter ngẫu nhiên nhẹ từng đỉnh tạo độ lồi lõm tự nhiên của đá
    const pseudoRand = Math.sin(i * 127.1 + ox * 311.7 + oz * 523.3) * 43758.5453;
    const jitter = (pseudoRand - Math.floor(pseudoRand) - 0.5) * 0.42;

    const rockNoise = macroCrag + ledge + microFacet + jitter;

    let finalX, finalY, finalZ;
    if (oy >= 0) {
      // Mặt vòm gồ đá bên trên cao, dốc và gồ ghề (Tall rugged craggy dome)
      const u = oy; // 0 ở viền, 1 ở đỉnh
      const layerR = rimR * Math.sqrt(Math.max(0, 1.0 - u * u));
      finalX = (layerR + rockNoise * 0.75) * Math.cos(ang);
      finalZ = (layerR + rockNoise * 0.75) * Math.sin(ang);
      finalY = 0.2 + Math.pow(u, 0.90) * 4.4 + rockNoise * 0.65;
    } else {
      // Đáy vòm đá thuôn vào trong với vách đá gồ ghề (Craggy tapered rock base)
      const v = -oy; // 0 ở viền, 1 ở đáy
      const layerR = rimR * Math.sqrt(Math.max(0, 1.0 - v * v)) * (1.0 - v * 0.32);
      finalX = (layerR + rockNoise * 0.65) * Math.cos(ang);
      finalZ = (layerR + rockNoise * 0.65) * Math.sin(ang);
      finalY = 0.2 - Math.pow(v, 0.85) * 2.8 + rockNoise * 0.55;
    }
    iPos.setXYZ(i, finalX, finalY, finalZ);
  }

  islandGeo.computeVertexNormals();

  // Chất liệu gồ đất đá nâu ấm, flatShading tạo các mặt cắt đa giác sắc nét gồ ghề
  const islandMat = new THREE.MeshStandardMaterial({
    color: 0x462f23, // Nâu đất đá tự nhiên chính xác như ảnh mẫu
    roughness: 0.82,
    metalness: 0.08,
    flatShading: true,
  });

  const islandMesh = new THREE.Mesh(islandGeo, islandMat);
  islandMesh.position.y = 0;
  islandMesh.receiveShadow = false;
  islandGroup.add(islandMesh);

  // Nguồn sáng ánh trăng chiếu xiên tạo độ tương phản bóng đổ gồ ghề sâu rõ giữa các mỏm đá
  const moundMoonLight = new THREE.DirectionalLight(0xfff0dd, 1.45);
  moundMoonLight.position.set(9.0, 20.0, 22.0);
  moundMoonLight.target.position.set(0, 2.0, 0);
  islandGroup.add(moundMoonLight);
  islandGroup.add(moundMoonLight.target);

  // Ánh sáng tím huyền ảo đêm trăng phảng phất nhẹ lên mặt đá như ảnh mẫu
  const ambientNightFill = new THREE.DirectionalLight(0x7c3aed, 0.42);
  ambientNightFill.position.set(-10.0, 10.0, 18.0);
  ambientNightFill.target.position.set(0, 1.0, 0);
  islandGroup.add(ambientNightFill);
  islandGroup.add(ambientNightFill.target);

  // 10. CÂY
  const cherryTree = new THREE.Group();
  cherryTree.position.set(0, 3.7, 0);
  cherryTree.scale.set(1.0, 1.15, 1.0);
  islandGroup.add(cherryTree);

  const treeGroup = new THREE.Group();
  treeGroup.position.set(0, 0.9, 0);
  cherryTree.add(treeGroup);

  const woodMt = new THREE.MeshStandardMaterial({
    color: 0x302017,
    roughness: 0.86,
    metalness: 0.05,
    flatShading: false,
  });

  const allBranchCurves = [];
  const trunkCurves = [];

  const createSmoothBranch = (pts, rStart, rEnd, isTrunk = false, radialSeg = 12) => {
    // Đổi hướng nghiêng của cây từ bên phải sang bên trái (Invert X)
    const mirroredPts = pts.map(p => new THREE.Vector3(-p.x, p.y, p.z));
    const curve = new THREE.CatmullRomCurve3(mirroredPts, false, 'catmullrom', 0.5);
    if (isTrunk) {
      trunkCurves.push({ curve, rStart, rEnd });
    } else {
      allBranchCurves.push({ curve, rStart, rEnd });
    }
    const tubSeg = Math.max(14, pts.length * 8);
    const geo = new THREE.TubeGeometry(curve, tubSeg, 1.0, radialSeg, false);
    const pos = geo.attributes.position;

    for (let i = 0; i <= tubSeg; i++) {
      const t = i / tubSeg;
      let r = rStart * (1 - t) + rEnd * t;
      if (!isTrunk) {
        // Taper branch tips sharply at the end (đầu ngọn cành nhọn vuốt ra)
        if (t > 0.45) {
          const progress = (t - 0.45) / 0.55;
          const taper = 1.0 - Math.pow(progress, 1.3) * 0.94;
          r = Math.max(0.003, r * taper);
        }
        if (i === tubSeg) r = 0.002;
      }
      const branchPt = curve.getPointAt(t);
      for (let j = 0; j <= radialSeg; j++) {
        const idx = i * (radialSeg + 1) + j;
        if (idx < pos.count) {
          const vx = pos.getX(idx) - branchPt.x;
          const vy = pos.getY(idx) - branchPt.y;
          const vz = pos.getZ(idx) - branchPt.z;
          pos.setXYZ(idx, branchPt.x + vx * r, branchPt.y + vy * r, branchPt.z + vz * r);
        }
      }
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, woodMt);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    treeGroup.add(mesh);
    return mesh;
  };

  createSmoothBranch([
    new THREE.Vector3(-1.8, 0.0, 0.0),
    new THREE.Vector3(-1.4, 1.4, 0.1),
    new THREE.Vector3(-0.7, 2.8, 0.15),
    new THREE.Vector3(0.2, 4.4, 0.1),
    new THREE.Vector3(0.9, 6.0, 0.0)
  ], 1.55, 0.82, true, 16);

  // Hàm tạo rễ cây cổ thụ uốn lượn gân guốc bám chặt vào vòm đá (Realistic Ancient Tree Roots)
  const createRealisticRoot = (pts, rStart, rEnd, radialSeg = 12) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
    trunkCurves.push({ curve, rStart, rEnd });
    const tubSeg = Math.max(16, pts.length * 8);
    const geo = new THREE.TubeGeometry(curve, tubSeg, 1.0, radialSeg, false);
    const pos = geo.attributes.position;

    for (let i = 0; i <= tubSeg; i++) {
      const t = i / tubSeg;
      // Vuốt nhọn tự nhiên về chóp rễ ăn sâu vào khe đá
      const taper = Math.pow(1.0 - t, 0.85);
      const r = rEnd + (rStart - rEnd) * taper;
      const rootPt = curve.getPointAt(t);

      // Vân sần sùi gân guốc của vỏ rễ cây cổ thụ bám đá
      const barkNoise = (Math.sin(t * 18.0) * 0.08 + Math.cos(t * 32.0) * 0.04) * (1.0 - t * 0.45);

      for (let j = 0; j <= radialSeg; j++) {
        const idx = i * (radialSeg + 1) + j;
        if (idx < pos.count) {
          const vx = pos.getX(idx) - rootPt.x;
          const vy = pos.getY(idx) - rootPt.y;
          const vz = pos.getZ(idx) - rootPt.z;
          const rad = r * (1.0 + barkNoise);
          pos.setXYZ(idx, rootPt.x + vx * rad, rootPt.y + vy * rad, rootPt.z + vz * rad);
        }
      }
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, woodMt);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    treeGroup.add(mesh);
    return mesh;
  };

  // 8 RỄ CHÍNH CỔ THỤ GÂN GUỐC BÁM CHẶT VÀO VÒM ĐÁ + CÁC NHÁNH RỄ PHỤ
  // Rễ 1: Phía trước bên trái vươn dài ôm sườn đá
  createRealisticRoot([
    new THREE.Vector3(1.8, 0.45, 0.2),
    new THREE.Vector3(2.3, 0.20, 0.8),
    new THREE.Vector3(2.8, -0.15, 1.8),
    new THREE.Vector3(3.4, -0.65, 2.9),
    new THREE.Vector3(4.0, -1.25, 3.8)
  ], 0.58, 0.07);
  createRealisticRoot([
    new THREE.Vector3(2.8, -0.15, 1.8),
    new THREE.Vector3(2.2, -0.45, 2.7),
    new THREE.Vector3(1.7, -0.95, 3.6)
  ], 0.28, 0.04);

  // Rễ 2: Rễ bạnh lớn vươn mạnh sang bên trái đồi
  createRealisticRoot([
    new THREE.Vector3(1.8, 0.45, -0.1),
    new THREE.Vector3(2.8, 0.22, 0.1),
    new THREE.Vector3(4.1, -0.18, 0.2),
    new THREE.Vector3(5.4, -0.70, 0.0),
    new THREE.Vector3(6.6, -1.35, -0.3)
  ], 0.65, 0.08);
  createRealisticRoot([
    new THREE.Vector3(4.1, -0.18, 0.2),
    new THREE.Vector3(4.8, -0.52, 0.9),
    new THREE.Vector3(5.7, -1.10, 1.6)
  ], 0.30, 0.04);

  // Rễ 3: Phía trước bên phải
  createRealisticRoot([
    new THREE.Vector3(1.6, 0.45, 0.3),
    new THREE.Vector3(0.8, 0.20, 0.9),
    new THREE.Vector3(-0.2, -0.18, 1.8),
    new THREE.Vector3(-1.2, -0.72, 2.6),
    new THREE.Vector3(-2.2, -1.30, 3.4)
  ], 0.56, 0.07);
  createRealisticRoot([
    new THREE.Vector3(-0.2, -0.18, 1.8),
    new THREE.Vector3(-0.8, -0.55, 1.0),
    new THREE.Vector3(-1.6, -1.05, 0.4)
  ], 0.26, 0.04);

  // Rễ 4: Rễ bạnh sườn phải ôm lấy triền đá
  createRealisticRoot([
    new THREE.Vector3(1.6, 0.45, -0.1),
    new THREE.Vector3(0.6, 0.22, -0.1),
    new THREE.Vector3(-0.7, -0.18, -0.2),
    new THREE.Vector3(-2.0, -0.70, -0.1),
    new THREE.Vector3(-3.4, -1.35, 0.1)
  ], 0.62, 0.08);
  createRealisticRoot([
    new THREE.Vector3(-0.7, -0.18, -0.2),
    new THREE.Vector3(-1.5, -0.55, -0.9),
    new THREE.Vector3(-2.4, -1.15, -1.6)
  ], 0.28, 0.04);

  // Rễ 5: Phía sau bên phải
  createRealisticRoot([
    new THREE.Vector3(1.6, 0.45, -0.3),
    new THREE.Vector3(0.7, 0.20, -1.1),
    new THREE.Vector3(-0.3, -0.20, -2.1),
    new THREE.Vector3(-1.3, -0.75, -3.1),
    new THREE.Vector3(-2.2, -1.35, -4.0)
  ], 0.54, 0.06);

  // Rễ 6: Sau lưng cây cắm sâu vào vách đá
  createRealisticRoot([
    new THREE.Vector3(1.8, 0.45, -0.3),
    new THREE.Vector3(1.9, 0.20, -1.3),
    new THREE.Vector3(2.1, -0.20, -2.4),
    new THREE.Vector3(2.4, -0.75, -3.5),
    new THREE.Vector3(2.8, -1.35, -4.6)
  ], 0.58, 0.07);
  createRealisticRoot([
    new THREE.Vector3(2.1, -0.20, -2.4),
    new THREE.Vector3(3.0, -0.55, -3.1),
    new THREE.Vector3(3.9, -1.10, -3.8)
  ], 0.28, 0.04);

  // Rễ 7: Phía sau bên trái
  createRealisticRoot([
    new THREE.Vector3(1.9, 0.45, -0.2),
    new THREE.Vector3(2.9, 0.20, -0.9),
    new THREE.Vector3(4.1, -0.20, -1.8),
    new THREE.Vector3(5.2, -0.78, -2.7),
    new THREE.Vector3(6.3, -1.40, -3.5)
  ], 0.55, 0.07);

  // Rễ 8: Chân bạnh chống sườn trước
  createRealisticRoot([
    new THREE.Vector3(1.7, 0.45, 0.2),
    new THREE.Vector3(1.8, 0.15, 1.2),
    new THREE.Vector3(1.9, -0.25, 2.3),
    new THREE.Vector3(2.1, -0.85, 3.4)
  ], 0.52, 0.06);

  // Nhánh 3
  createSmoothBranch([
    new THREE.Vector3(-0.4, 3.5, 0.16),
    new THREE.Vector3(0.5, 4.1, -0.9),
    new THREE.Vector3(1.3, 4.7, -1.6),
    new THREE.Vector3(1.9, 5.1, -2.1)
  ], 0.26, 0.06);

  // Nhánh 4
  createSmoothBranch([
    new THREE.Vector3(0.0, 4.3, 0.12),
    new THREE.Vector3(0.9, 5.0, 1.1),
    new THREE.Vector3(1.7, 5.6, 1.8),
    new THREE.Vector3(2.3, 6.0, 2.3)
  ], 0.26, 0.06);

  // Nhánh 5
  createSmoothBranch([
    new THREE.Vector3(0.3, 4.8, 0.1),
    new THREE.Vector3(-0.5, 5.6, 0.8),
    new THREE.Vector3(-1.3, 6.3, 1.4),
    new THREE.Vector3(-1.9, 6.8, 1.8)
  ], 0.25, 0.05);

  // Nhánh 6
  createSmoothBranch([
    new THREE.Vector3(0.6, 5.3, 0.05),
    new THREE.Vector3(0.1, 6.1, -1.1),
    new THREE.Vector3(-0.4, 6.8, -2.0),
    new THREE.Vector3(-0.8, 7.3, -2.5)
  ], 0.26, 0.06);

  // Nhánh 8
  createSmoothBranch([
    new THREE.Vector3(0.7, 5.7, 0.02),
    new THREE.Vector3(1.6, 6.4, 0.8),
    new THREE.Vector3(2.4, 7.0, 1.4)
  ], 0.24, 0.05);

  createSmoothBranch([
    new THREE.Vector3(0.9, 6.0, 0.0),
    new THREE.Vector3(-0.5, 5.8, 0.2),
    new THREE.Vector3(-2.2, 5.6, 0.3),
    new THREE.Vector3(-4.4, 5.5, 0.15),
    new THREE.Vector3(-6.6, 5.7, -0.1),
    new THREE.Vector3(-8.2, 6.0, -0.2)
  ], 0.74, 0.22);

  createSmoothBranch([
    new THREE.Vector3(-8.2, 6.0, -0.2),
    new THREE.Vector3(-9.2, 5.8, 0.0),
    new THREE.Vector3(-10.0, 5.3, 0.1)
  ], 0.22, 0.06);

  createSmoothBranch([
    new THREE.Vector3(-2.2, 5.6, 0.3),
    new THREE.Vector3(-2.8, 7.2, 0.4),
    new THREE.Vector3(-3.5, 8.8, 0.2)
  ], 0.38, 0.12);

  createSmoothBranch([
    new THREE.Vector3(-4.4, 5.5, 0.15),
    new THREE.Vector3(-5.4, 7.0, 0.3),
    new THREE.Vector3(-6.4, 8.5, 0.15)
  ], 0.34, 0.10);

  createSmoothBranch([
    new THREE.Vector3(-6.6, 5.7, -0.1),
    new THREE.Vector3(-7.5, 7.0, 0.1),
    new THREE.Vector3(-8.3, 8.0, 0.0)
  ], 0.26, 0.08);

  createSmoothBranch([
    new THREE.Vector3(-3.2, 5.6, 0.25),
    new THREE.Vector3(-4.0, 6.8, 1.8),
    new THREE.Vector3(-4.8, 7.8, 2.6)
  ], 0.30, 0.09);

  createSmoothBranch([
    new THREE.Vector3(-3.2, 5.6, 0.25),
    new THREE.Vector3(-4.0, 6.8, -1.8),
    new THREE.Vector3(-4.8, 7.8, -2.6)
  ], 0.30, 0.09);

  createSmoothBranch([
    new THREE.Vector3(-5.4, 7.0, 0.3),
    new THREE.Vector3(-6.0, 7.8, 0.8),
    new THREE.Vector3(-6.6, 8.4, 1.2)
  ], 0.20, 0.05);

  createSmoothBranch([
    new THREE.Vector3(-5.4, 7.0, 0.3),
    new THREE.Vector3(-5.8, 7.8, -0.6),
    new THREE.Vector3(-6.3, 8.4, -1.0)
  ], 0.20, 0.05);

  createSmoothBranch([
    new THREE.Vector3(0.9, 6.0, 0.0),
    new THREE.Vector3(0.3, 7.6, 0.1),
    new THREE.Vector3(-0.3, 9.0, 0.15),
    new THREE.Vector3(-0.8, 10.2, 0.1)
  ], 0.35, 0.10);

  // Nhánh chính phải vươn cao
  createSmoothBranch([
    new THREE.Vector3(0.9, 6.0, 0.0),
    new THREE.Vector3(2.8, 6.8, -0.3),
    new THREE.Vector3(5.2, 7.5, -0.6),
    new THREE.Vector3(7.4, 7.8, -0.8)
  ], 0.68, 0.20);

  createSmoothBranch([
    new THREE.Vector3(5.2, 7.5, -0.6),
    new THREE.Vector3(6.5, 8.8, -0.4),
    new THREE.Vector3(7.8, 9.8, -0.2)
  ], 0.30, 0.08);

  createSmoothBranch([
    new THREE.Vector3(2.8, 6.8, -0.3),
    new THREE.Vector3(3.8, 8.2, 1.2),
    new THREE.Vector3(4.6, 9.4, 2.0)
  ], 0.28, 0.08);

  createSmoothBranch([
    new THREE.Vector3(2.8, 6.8, -0.3),
    new THREE.Vector3(3.6, 8.2, -1.6),
    new THREE.Vector3(4.4, 9.4, -2.4)
  ], 0.28, 0.08);

  // Nhánh đỉnh tán cây
  createSmoothBranch([
    new THREE.Vector3(0.9, 6.0, 0.0),
    new THREE.Vector3(1.2, 8.0, 0.0),
    new THREE.Vector3(1.4, 9.8, -0.1),
    new THREE.Vector3(1.5, 11.2, -0.2)
  ], 0.45, 0.12);

  createSmoothBranch([
    new THREE.Vector3(1.2, 8.0, 0.0),
    new THREE.Vector3(0.2, 9.5, 1.4),
    new THREE.Vector3(-0.6, 10.8, 2.2)
  ], 0.24, 0.06);

  createSmoothBranch([
    new THREE.Vector3(1.2, 8.0, 0.0),
    new THREE.Vector3(2.2, 9.5, -1.2),
    new THREE.Vector3(3.0, 10.8, -2.0)
  ], 0.24, 0.06);

  // Nhánh vươn về phía trước (+Z)
  createSmoothBranch([
    new THREE.Vector3(0.2, 4.4, 0.1),
    new THREE.Vector3(0.4, 5.2, 2.0),
    new THREE.Vector3(0.6, 5.8, 3.8),
    new THREE.Vector3(0.7, 6.2, 5.0)
  ], 0.38, 0.10);

  createSmoothBranch([
    new THREE.Vector3(0.4, 5.2, 2.0),
    new THREE.Vector3(-1.2, 6.0, 3.0),
    new THREE.Vector3(-2.2, 6.6, 3.8)
  ], 0.22, 0.06);

  createSmoothBranch([
    new THREE.Vector3(0.4, 5.2, 2.0),
    new THREE.Vector3(1.8, 6.0, 2.8),
    new THREE.Vector3(2.8, 6.6, 3.5)
  ], 0.22, 0.06);

  // Nhánh vươn về phía sau (-Z)
  createSmoothBranch([
    new THREE.Vector3(0.2, 4.4, 0.1),
    new THREE.Vector3(0.1, 5.2, -2.0),
    new THREE.Vector3(0.0, 5.8, -3.8),
    new THREE.Vector3(-0.1, 6.2, -5.0)
  ], 0.38, 0.10);

  // --- CÁC CÀNH NHÁNH MỚI BỔ SUNG CHO TÁN CÂY XUM XUÊ, RỰC RỠ & LỘNG LẪY ---
  // 1. Cành vươn xa tán trái tầng trên
  createSmoothBranch([
    new THREE.Vector3(7.4, 7.8, -0.8),
    new THREE.Vector3(9.2, 8.5, -0.4),
    new THREE.Vector3(10.8, 9.0, 0.2),
    new THREE.Vector3(12.0, 9.2, 0.8)
  ], 0.22, 0.05);

  // 2. Cành vươn cao tán trái
  createSmoothBranch([
    new THREE.Vector3(6.5, 8.8, -0.4),
    new THREE.Vector3(8.0, 10.2, 0.3),
    new THREE.Vector3(9.2, 11.4, 1.0)
  ], 0.20, 0.04);

  // 3. Cành vươn trước tán trái
  createSmoothBranch([
    new THREE.Vector3(4.6, 9.4, 2.0),
    new THREE.Vector3(5.8, 10.6, 3.0),
    new THREE.Vector3(6.8, 11.5, 3.8)
  ], 0.20, 0.04);

  // 4. Cành vươn sau tán trái
  createSmoothBranch([
    new THREE.Vector3(4.4, 9.4, -2.4),
    new THREE.Vector3(5.6, 10.5, -3.4),
    new THREE.Vector3(6.6, 11.2, -4.2)
  ], 0.20, 0.04);

  // 5. Cành vươn xa tán phải tầng trung
  createSmoothBranch([
    new THREE.Vector3(-8.2, 6.0, -0.2),
    new THREE.Vector3(-9.8, 6.8, 1.2),
    new THREE.Vector3(-11.2, 7.4, 2.0)
  ], 0.22, 0.05);

  // 6. Cành vươn sau tán phải
  createSmoothBranch([
    new THREE.Vector3(-8.2, 6.0, -0.2),
    new THREE.Vector3(-9.6, 6.7, -1.6),
    new THREE.Vector3(-11.0, 7.2, -2.6)
  ], 0.22, 0.05);

  // 7. Cành vòm cao tán phải
  createSmoothBranch([
    new THREE.Vector3(-3.5, 8.8, 0.2),
    new THREE.Vector3(-4.8, 10.2, 0.6),
    new THREE.Vector3(-6.2, 11.2, 0.8),
    new THREE.Vector3(-7.5, 11.8, 0.5)
  ], 0.24, 0.05);

  // 8. Cành nách vươn trước tán phải
  createSmoothBranch([
    new THREE.Vector3(-4.4, 5.5, 0.15),
    new THREE.Vector3(-5.5, 6.8, 2.4),
    new THREE.Vector3(-6.6, 7.8, 3.4)
  ], 0.22, 0.05);

  // 9. Cành đỉnh ngọn cây vươn vút trời cao
  createSmoothBranch([
    new THREE.Vector3(1.5, 11.2, -0.2),
    new THREE.Vector3(1.2, 12.8, 0.2),
    new THREE.Vector3(0.8, 14.2, 0.5),
    new THREE.Vector3(0.4, 15.4, 0.6)
  ], 0.30, 0.05);

  // 10. Cành ngọn vươn sang trái đón trăng
  createSmoothBranch([
    new THREE.Vector3(1.5, 11.2, -0.2),
    new THREE.Vector3(3.2, 12.6, 0.5),
    new THREE.Vector3(4.6, 13.6, 1.0),
    new THREE.Vector3(5.8, 14.2, 1.4)
  ], 0.24, 0.05);

  // 11. Cành ngọn vươn sang phải
  createSmoothBranch([
    new THREE.Vector3(1.5, 11.2, -0.2),
    new THREE.Vector3(-0.4, 12.5, -0.6),
    new THREE.Vector3(-2.0, 13.5, -1.2),
    new THREE.Vector3(-3.2, 14.0, -1.6)
  ], 0.24, 0.05);

  // 12. Cành ngọn vươn về phía trước (+Z)
  createSmoothBranch([
    new THREE.Vector3(1.5, 11.2, -0.2),
    new THREE.Vector3(1.6, 12.6, 1.8),
    new THREE.Vector3(1.5, 13.8, 3.2)
  ], 0.22, 0.05);

  // 13. Cành vòm trung tâm tầng giữa vươn trước
  createSmoothBranch([
    new THREE.Vector3(0.7, 6.2, 5.0),
    new THREE.Vector3(0.8, 7.2, 6.2),
    new THREE.Vector3(0.9, 7.8, 7.2)
  ], 0.20, 0.04);

  // treeGroup is already added to cherryTree

  // 11. HỆ THỐNG HOA ĐÀO DẠNG ĐỐM TRÒN PHÁT SÁNG BỒNG BỀNH (CHERRY BLOSSOM ROUND GLOWING DOTS)
  // 1. SPRITE ĐỐM TRÒN PHÁT SÁNG MỀM MẠI
  const roundDotC = document.createElement('canvas'); roundDotC.width = 64; roundDotC.height = 64;
  const rdCtx = roundDotC.getContext('2d');
  const rdG = rdCtx.createRadialGradient(32, 32, 0, 32, 32, 30);
  rdG.addColorStop(0, 'rgba(255, 255, 255, 1)');
  rdG.addColorStop(0.35, 'rgba(255, 182, 193, 0.92)');
  rdG.addColorStop(0.7, 'rgba(244, 114, 182, 0.45)');
  rdG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  rdCtx.fillStyle = rdG; rdCtx.fillRect(0, 0, 64, 64);
  const roundDotTex = new THREE.CanvasTexture(roundDotC);

  // 2. SPRITE MÂY HOA BỒNG BỀNH DẠNG ĐỐM TRÒN MỀM
  const puffC = document.createElement('canvas'); puffC.width = 64; puffC.height = 64;
  const pCtx = puffC.getContext('2d');
  const pG = pCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  pG.addColorStop(0, 'rgba(255, 125, 175, 0.85)');
  pG.addColorStop(0.4, 'rgba(255, 165, 205, 0.45)');
  pG.addColorStop(0.75, 'rgba(255, 195, 220, 0.15)');
  pG.addColorStop(1, 'rgba(255, 195, 220, 0)');
  pCtx.fillStyle = pG; pCtx.fillRect(0, 0, 64, 64);
  const sakuraPuffTex = new THREE.CanvasTexture(puffC);

  // 3. SPRITE ÁNH SAO LẤP LÁNH
  const sparkleC = document.createElement('canvas'); sparkleC.width = 64; sparkleC.height = 64;
  const spCtx = sparkleC.getContext('2d');
  const spGrad = spCtx.createRadialGradient(32, 32, 0, 32, 32, 30);
  spGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  spGrad.addColorStop(0.25, 'rgba(254, 240, 138, 0.95)');
  spGrad.addColorStop(0.6, 'rgba(251, 191, 36, 0.35)');
  spGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  spCtx.fillStyle = spGrad; spCtx.fillRect(0, 0, 64, 64);
  spCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)'; spCtx.lineWidth = 1.4;
  spCtx.beginPath(); spCtx.moveTo(32, 4); spCtx.lineTo(32, 60); spCtx.moveTo(4, 32); spCtx.lineTo(60, 32); spCtx.stroke();
  const sparkleTex = new THREE.CanvasTexture(sparkleC);

  // --- LAYER 1: 32.000 ĐỐM TRÒN HOA ANH ĐÀO HỒNG TƯƠI TẮN XUM XUÊ RỰC RỠ ---
  const PCount1 = 32000;
  const pGeo1 = new THREE.BufferGeometry();
  const pPos1 = new Float32Array(PCount1 * 3);
  const pCol1 = new Float32Array(PCount1 * 3);

  const pCols1 = [
    new THREE.Color(0xff3377), // Hồng cánh đào thắm rực rỡ
    new THREE.Color(0xf43f5e), // Ruby hoa đào rạng ngời
    new THREE.Color(0xff6b9d), // Hồng anh đào tươi sáng
    new THREE.Color(0xf472b6), // Hồng phấn mộng mơ
    new THREE.Color(0xff99bb), // Hồng nhạt dịu dàng
    new THREE.Color(0xffcce0), // Phấn hoa mềm mại
    new THREE.Color(0xffffff), // Đốm tròn bạch ngọc lung linh
  ];

  for (let i = 0; i < PCount1; i++) {
    const isTrunkStray = (i > PCount1 * 0.985) && trunkCurves.length > 0;
    if (isTrunkStray) {
      const tc = trunkCurves[0];
      const t = 0.45 + Math.random() * 0.55;
      const pt = tc.curve.getPointAt(t);
      const spread = 0.12 + Math.random() * 0.32;
      const ang = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPos1[i * 3] = pt.x + spread * Math.sin(phi) * Math.cos(ang);
      pPos1[i * 3 + 1] = pt.y + spread * Math.sin(phi) * Math.sin(ang);
      pPos1[i * 3 + 2] = pt.z + spread * Math.cos(phi);
    } else if (allBranchCurves.length > 0) {
      const bc = allBranchCurves[Math.floor(Math.random() * allBranchCurves.length)];
      const roll = Math.random();
      let t, spread;
      if (roll < 0.78) {
        t = 0.65 + Math.random() * 0.35;
        spread = 0.25 + Math.random() * 1.35;
      } else if (roll < 0.94) {
        t = 0.40 + Math.random() * 0.35;
        spread = 0.18 + Math.random() * 0.65;
      } else if (roll < 0.99) {
        t = 0.18 + Math.random() * 0.28;
        spread = 0.12 + Math.random() * 0.35;
      } else {
        t = 0.05 + Math.random() * 0.15;
        spread = 0.08 + Math.random() * 0.20;
      }
      const pt = bc.curve.getPointAt(t);
      const ang = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPos1[i * 3] = pt.x + spread * Math.sin(phi) * Math.cos(ang);
      pPos1[i * 3 + 1] = pt.y + spread * Math.sin(phi) * Math.sin(ang);
      pPos1[i * 3 + 2] = pt.z + spread * Math.cos(phi);
    }
    const pc = pCols1[Math.floor(Math.random() * pCols1.length)];
    pCol1[i * 3] = pc.r; pCol1[i * 3 + 1] = pc.g; pCol1[i * 3 + 2] = pc.b;
  }
  pGeo1.setAttribute('position', new THREE.BufferAttribute(pPos1, 3));
  pGeo1.setAttribute('color', new THREE.BufferAttribute(pCol1, 3));

  const blossomPts = new THREE.Points(pGeo1, new THREE.PointsMaterial({
    size: 0.58,
    map: roundDotTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    blending: THREE.NormalBlending,
    depthWrite: false,
  }));
  cherryTree.add(blossomPts);

  // --- LAYER 2: 8.000 KHỐI MÂY HOA ĐỐM TRÒN BỒNG BỀNH VOLUMETRIC ---
  const PCount2 = 8000;
  const pGeo2 = new THREE.BufferGeometry();
  const pPos2 = new Float32Array(PCount2 * 3), pCol2 = new Float32Array(PCount2 * 3);

  for (let i = 0; i < PCount2; i++) {
    if (allBranchCurves.length > 0) {
      const bc = allBranchCurves[Math.floor(Math.random() * allBranchCurves.length)];
      const t = 0.68 + Math.random() * 0.32;
      const pt = bc.curve.getPointAt(t);
      const spread = 0.35 + Math.random() * 1.30;
      const ang = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      pPos2[i * 3] = pt.x + spread * Math.sin(phi) * Math.cos(ang);
      pPos2[i * 3 + 1] = pt.y + spread * Math.sin(phi) * Math.sin(ang);
      pPos2[i * 3 + 2] = pt.z + spread * Math.cos(phi);
    }

    const pc = pCols1[Math.floor(Math.random() * pCols1.length)];
    pCol2[i * 3] = pc.r; pCol2[i * 3 + 1] = pc.g; pCol2[i * 3 + 2] = pc.b;
  }
  pGeo2.setAttribute('position', new THREE.BufferAttribute(pPos2, 3));
  pGeo2.setAttribute('color', new THREE.BufferAttribute(pCol2, 3));

  const puffPts = new THREE.Points(pGeo2, new THREE.PointsMaterial({
    size: 0.88,
    map: sakuraPuffTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    blending: THREE.NormalBlending,
    depthWrite: false,
  }));
  cherryTree.add(puffPts);

  // --- LAYER 3: 6.000 ĐỐM SAO TIÊN & TINH THỂ LẤP LÁNH LUNG LINH ---
  const PCount3 = 6000;
  const pGeo3 = new THREE.BufferGeometry();
  const pPos3 = new Float32Array(PCount3 * 3);
  const pCol3 = new Float32Array(PCount3 * 3);
  const pPhase3 = new Float32Array(PCount3);
  const pSpeed3 = new Float32Array(PCount3);
  const pScale3 = new Float32Array(PCount3);

  const sparklePalette = [
    new THREE.Color(0xffffff), // Bạch kim tinh khôi
    new THREE.Color(0xfff3a0), // Ánh hoàng kim lung linh
    new THREE.Color(0xfde047), // Ánh vàng trăng rằm
    new THREE.Color(0xff69b4), // Hồng tiên cảnh
    new THREE.Color(0xff85c0), // Hồng đào lấp lánh
    new THREE.Color(0xfbbf24), // Ánh hổ phách
  ];

  for (let i = 0; i < PCount3; i++) {
    if (allBranchCurves.length > 0) {
      const bc = allBranchCurves[Math.floor(Math.random() * allBranchCurves.length)];
      const roll = Math.random();
      let t, spread;
      if (roll < 0.84) {
        t = 0.65 + Math.random() * 0.35;
        spread = 0.28 + Math.random() * 1.45;
      } else {
        t = 0.30 + Math.random() * 0.40;
        spread = 0.18 + Math.random() * 0.70;
      }
      const pt = bc.curve.getPointAt(t);
      const ang = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      pPos3[i * 3] = pt.x + spread * Math.sin(phi) * Math.cos(ang);
      pPos3[i * 3 + 1] = pt.y + spread * Math.sin(phi) * Math.sin(ang);
      pPos3[i * 3 + 2] = pt.z + spread * Math.cos(phi);
    }

    const pc = sparklePalette[Math.floor(Math.random() * sparklePalette.length)];
    pCol3[i * 3] = pc.r; pCol3[i * 3 + 1] = pc.g; pCol3[i * 3 + 2] = pc.b;

    pPhase3[i] = Math.random() * Math.PI * 2;
    pSpeed3[i] = 1.8 + Math.random() * 3.8;
    pScale3[i] = 0.58 + Math.random() * 0.52;
  }

  pGeo3.setAttribute('position', new THREE.BufferAttribute(pPos3, 3));
  pGeo3.setAttribute('color', new THREE.BufferAttribute(pCol3, 3));
  pGeo3.setAttribute('aPhase', new THREE.BufferAttribute(pPhase3, 1));
  pGeo3.setAttribute('aSpeed', new THREE.BufferAttribute(pSpeed3, 1));
  pGeo3.setAttribute('aScale', new THREE.BufferAttribute(pScale3, 1));

  const sparkleMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTexture: { value: sparkleTex },
    },
    vertexShader: `
      uniform float uTime;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aScale;
      attribute vec3 color;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        float wave1 = sin(uTime * aSpeed + aPhase);
        float wave2 = cos(uTime * (aSpeed * 0.55) + aPhase * 1.4);
        float tw = 0.5 + 0.5 * (wave1 * 0.72 + wave2 * 0.28);
        float glint = pow(tw, 3.8) * 0.45;
        vAlpha = 0.32 + 0.48 * tw + glint;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aScale * (0.82 + 0.50 * tw + glint) * (330.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const sparklePts = new THREE.Points(pGeo3, sparkleMat);
  cherryTree.add(sparklePts);

  // --- LAYER 4: 8.000 ĐỐM TRÒN PHÁT SÁNG LUNG LINH TRÊN ĐỈNH NGỌN CÂY VÀ VÒM TÁN (CROWN GLOWING ORBS) ---
  const PCount4 = 8000;
  const pGeo4 = new THREE.BufferGeometry();
  const pPos4 = new Float32Array(PCount4 * 3);
  const pCol4 = new Float32Array(PCount4 * 3);
  const pPhase4 = new Float32Array(PCount4);
  const pSpeed4 = new Float32Array(PCount4);
  const pSize4 = new Float32Array(PCount4);

  const crownPalette = [
    new THREE.Color(0xffffff), // Bạch ngọc tinh khôi
    new THREE.Color(0xfff3a0), // Ánh hoàng kim lung linh
    new THREE.Color(0xfde047), // Ánh vàng trăng rằm
    new THREE.Color(0xff85c0), // Hồng đào tiên cảnh
    new THREE.Color(0xffb7cb), // Phấn hồng dịu ngọt
    new THREE.Color(0xfbcfe8), // Hồng mộng ảo
    new THREE.Color(0xfef08a), // Ánh ngọc rực rỡ
  ];

  const upperBranchCurves = allBranchCurves.filter(bc => {
    const endPt = bc.curve.getPointAt(1.0);
    return endPt.y >= 6.2;
  });

  for (let i = 0; i < PCount4; i++) {
    if (upperBranchCurves.length > 0 && Math.random() < 0.74) {
      const bc = upperBranchCurves[Math.floor(Math.random() * upperBranchCurves.length)];
      const t = 0.30 + Math.random() * 0.70;
      const pt = bc.curve.getPointAt(t);
      const spread = 0.20 + Math.random() * 1.45;
      const ang = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      pPos4[i * 3] = pt.x + spread * Math.sin(phi) * Math.cos(ang);
      pPos4[i * 3 + 1] = pt.y + spread * Math.sin(phi) * Math.sin(ang);
      pPos4[i * 3 + 2] = pt.z + spread * Math.cos(phi);
    } else {
      // Vòm hào quang đốm tròn trên đỉnh ngọn cây (Crown Halo)
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * 5.2;
      const yApex = 7.5 + Math.random() * 6.2;
      pPos4[i * 3] = -1.5 + Math.cos(ang) * rad + (Math.random() - 0.5) * 1.0;
      pPos4[i * 3 + 1] = yApex;
      pPos4[i * 3 + 2] = Math.sin(ang) * rad + (Math.random() - 0.5) * 1.0;
    }

    const pc = crownPalette[Math.floor(Math.random() * crownPalette.length)];
    pCol4[i * 3] = pc.r; pCol4[i * 3 + 1] = pc.g; pCol4[i * 3 + 2] = pc.b;

    pPhase4[i] = Math.random() * Math.PI * 2;
    pSpeed4[i] = 1.6 + Math.random() * 3.2;
    pSize4[i] = 0.60 + Math.random() * 0.55;
  }

  pGeo4.setAttribute('position', new THREE.BufferAttribute(pPos4, 3));
  pGeo4.setAttribute('color', new THREE.BufferAttribute(pCol4, 3));
  pGeo4.setAttribute('aPhase', new THREE.BufferAttribute(pPhase4, 1));
  pGeo4.setAttribute('aSpeed', new THREE.BufferAttribute(pSpeed4, 1));
  pGeo4.setAttribute('aSize', new THREE.BufferAttribute(pSize4, 1));

  const crownMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTexture: { value: roundDotTex },
    },
    vertexShader: `
      uniform float uTime;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aSize;
      attribute vec3 color;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        float wave = sin(uTime * aSpeed + aPhase);
        float pulse = 0.65 + 0.35 * wave;
        float glint = pow(max(0.0, wave), 3.5) * 0.55;
        vAlpha = 0.45 + 0.45 * pulse + glint;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (0.95 + 0.50 * pulse + glint) * (340.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const crownPts = new THREE.Points(pGeo4, crownMat);
  cherryTree.add(crownPts);

  // 12. 160 CÁNH HOA ĐÀO RƠI BAY LẢ TẢ DẠNG ĐỐM TRÒN (TỐI ƯU 60 FPS)
  const PETAL_COUNT = 160;
  const petalGeo = new THREE.BufferGeometry();
  const petalPos = new Float32Array(PETAL_COUNT * 3);
  const petalVel = [];

  for (let i = 0; i < PETAL_COUNT; i++) {
    petalPos[i * 3] = -10 + Math.random() * 20;
    petalPos[i * 3 + 1] = 2 + Math.random() * 14;
    petalPos[i * 3 + 2] = -10 + Math.random() * 20;

    petalVel.push({
      fall: 0.015 + Math.random() * 0.025,
      sway: 1.0 + Math.random() * 2.2,
      off: Math.random() * Math.PI * 2,
      swayR: 0.016 + Math.random() * 0.026
    });
  }

  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));

  const petalMat = new THREE.PointsMaterial({
    size: 0.36,
    map: roundDotTex,
    color: 0xffa8cb,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.NormalBlending
  });

  const fallingPetals = new THREE.Points(petalGeo, petalMat);
  scene.add(fallingPetals);

  // 13. ĐÀN THỎ NGỌC TRẮNG NGẮM TRĂNG RẰM TRÊN ĐẢO NỔI (11 CHÚ THỎ NGỌC PHÁT SÁNG)
  const rabbitGroup = new THREE.Group();
  islandGroup.add(rabbitGroup);
  const bunnies = [];

  // Bắn tia Raycaster từ trên cao xuống thẳng islandMesh để tìm đúng diện đá mà thỏ đứng
  const groundRaycaster = new THREE.Raycaster();
  const downVector = new THREE.Vector3(0, -1, 0);

  const getExactGround = (x, z) => {
    islandMesh.updateMatrixWorld(true);
    groundRaycaster.set(new THREE.Vector3(x, 15, z), downVector);
    const hits = groundRaycaster.intersectObject(islandMesh, false);
    if (hits.length > 0) {
      return {
        y: hits[0].point.y,
        normal: hits[0].face.normal.clone()
      };
    }
    // Fallback nếu vị trí sát mép: dò tìm điểm gần tâm hơn một chút
    for (let f = 0.92; f >= 0.5; f -= 0.08) {
      groundRaycaster.set(new THREE.Vector3(x * f, 15, z * f), downVector);
      const subHits = groundRaycaster.intersectObject(islandMesh, false);
      if (subHits.length > 0) {
        return {
          y: subHits[0].point.y,
          normal: subHits[0].face.normal.clone()
        };
      }
    }
    return {
      y: getGroundY(x, z),
      normal: new THREE.Vector3(0, 1, 0)
    };
  };

  const makeRabbit = (scale = 1.0, rx = 0, rz = 0, rotY = 0) => {
    const rG = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.38, // Phát sáng ngọc ngà huyền ảo trong đêm trăng
      roughness: 0.45,
      metalness: 0.05
    });
    const innerEarMat = new THREE.MeshBasicMaterial({ color: 0xff99bb });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const noseMat = new THREE.MeshBasicMaterial({ color: 0xffa0b8 });

    // Thân thỏ
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.65 * scale, 16, 16), furMat);
    body.scale.set(1.0, 0.9, 1.25);
    body.position.set(0, 0.55 * scale, 0);
    body.castShadow = true;
    rG.add(body);

    // Đầu thỏ
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48 * scale, 16, 16), furMat);
    head.position.set(0, 1.05 * scale, 0.42 * scale);
    head.castShadow = true;
    rG.add(head);

    // Mũi hồng xinh
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045 * scale, 8, 8), noseMat);
    nose.position.set(0, 1.06 * scale, 0.88 * scale);
    rG.add(nose);

    // Bàn chân trước (đặt sát mặt sàn)
    [-0.22 * scale, 0.22 * scale].forEach(px => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.12 * scale, 8, 8), furMat);
      paw.scale.set(1.0, 0.6, 1.4);
      paw.position.set(px, 0.08 * scale, 0.55 * scale);
      rG.add(paw);
    });

    // Đôi tai dài xinh vươn cao
    let ear1 = null, ear2 = null;
    [-0.18 * scale, 0.18 * scale].forEach((ex, eIdx) => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.05 * scale, 0.85 * scale, 12), furMat);
      ear.position.set(ex, 1.7 * scale, 0.35 * scale);
      ear.rotation.z = ex > 0 ? -0.15 : 0.15;
      ear.rotation.x = -0.2;
      rG.add(ear);
      if (eIdx === 0) ear1 = ear; else ear2 = ear;

      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.03 * scale, 0.75 * scale, 12), innerEarMat);
      inner.position.set(ex, 1.68 * scale, 0.38 * scale);
      inner.rotation.z = ex > 0 ? -0.15 : 0.15;
      inner.rotation.x = -0.2;
      rG.add(inner);
    });

    // Mắt tròn long lanh
    [-0.22 * scale, 0.22 * scale].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065 * scale, 8, 8), eyeMat);
      eye.position.set(ex, 1.15 * scale, 0.82 * scale);
      rG.add(eye);
    });

    // Đuôi bông tròn
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.2 * scale, 12, 12), furMat);
    tail.position.set(0, 0.55 * scale, -0.75 * scale);
    rG.add(tail);

    // Xác định chuẩn xác cao độ mặt đá thực tế bằng raycasting
    const ground = getExactGround(rx, rz);
    const ry = ground.y - 0.02 * scale;
    rG.position.set(rx, ry, rz);
    rG.rotation.y = rotY;
    rabbitGroup.add(rG);
    bunnies.push({ mesh: rG, ear1, ear2, scale });
    return rG;
  };

  // 11 chú thỏ ngọc trắng đứng vững vàng trên đất đá, hướng nhìn đa dạng 360 độ khắp đảo nổi
  makeRabbit(0.95, -0.8, 3.8, 0.2);     // 1. Phía trước trung tâm (hướng nhẹ sang phải)
  makeRabbit(0.60, 1.4, 4.0, -0.6);     // 2. Phía trước bên phải (hướng sang trái đón hoa)
  makeRabbit(1.05, -3.2, 2.4, 0.8);     // 3. Phía trước bên trái (hướng chéo 45 độ)
  makeRabbit(0.55, -4.2, -0.2, 1.57);   // 4. Sườn trái đảo (hướng sang trái 90 độ)
  makeRabbit(0.85, -2.8, -3.0, 2.4);    // 5. Phía sau bên trái (hướng về phía trăng)
  makeRabbit(0.65, -0.3, -4.0, 3.14);   // 6. Phía sau chính giữa (hướng hẳn lưng ngắm trăng rằm)
  makeRabbit(0.90, 2.6, -3.2, -2.4);    // 7. Phía sau bên phải (hướng chéo sau)
  makeRabbit(0.55, 4.4, -0.8, -1.57);   // 8. Sườn phải đảo (hướng sang phải -90 độ)
  makeRabbit(0.80, 3.8, 2.0, -0.9);     // 9. Phía trước bên phải (hướng chéo trước)
  makeRabbit(0.70, 2.0, 1.5, -0.3);     // 10. Cạnh gốc cây bên phải (ngước nhìn cành hoa)
  makeRabbit(0.58, -1.4, -1.5, 2.1);    // 11. Sau lưng gốc cây bên trái (lấp ló ngắm trăng)

  // Đèn chiếu rọi dịu dàng làm nổi bật đàn thỏ ngọc khắp đảo nổi
  const bunnyLight = new THREE.PointLight(0xfff0f5, 2.2, 22);
  bunnyLight.position.set(0, 5.5, 0);
  islandGroup.add(bunnyLight);

  // 15. LỒNG ĐÈN TRỜI 3D TREO TRANH HOẶC LIỄN LỜI CHÚC (ĐA SẮC RỰC RỠ)
  const lanternGroup = new THREE.Group();
  scene.add(lanternGroup);

  const allLanterns = [];
  const interactiveMeshes = [];

  // BẢNG MÀU ĐA DẠNG CHO LỒNG ĐÈN (7 MÀU SẮC LỘNG LẪY & TINH TẾ)
  const LANTERN_PALETTES = [
    { name: 'gold', paper: 0xfff8db, emissive: 0xff9800, light: 0xffaa22 },
    { name: 'ruby', paper: 0xffd8dc, emissive: 0xf43f5e, light: 0xfb7185 },
    { name: 'sakura', paper: 0xffe8f2, emissive: 0xec4899, light: 0xf472b6 },
    { name: 'violet', paper: 0xf3e8ff, emissive: 0xa855f7, light: 0xc084fc },
    { name: 'teal', paper: 0xe0fbfc, emissive: 0x06b6d4, light: 0x38bdf8 },
    { name: 'amber', paper: 0xffedd5, emissive: 0xf97316, light: 0xfb923c },
    { name: 'jade', paper: 0xecfdf5, emissive: 0x10b981, light: 0x34d399 }
  ];

  // TẠO LỒNG ĐÈN TRỜI (SKY LANTERN / KHỔNG MINH ĐĂNG - ĐA SẮC LUNG LINH)
  const lathePts = [
    new THREE.Vector2(0.001, 1.45),
    new THREE.Vector2(0.32, 1.42),
    new THREE.Vector2(0.65, 1.28),
    new THREE.Vector2(0.86, 1.02),
    new THREE.Vector2(0.95, 0.65),
    new THREE.Vector2(0.92, 0.25),
    new THREE.Vector2(0.80, -0.18),
    new THREE.Vector2(0.64, -0.58),
    new THREE.Vector2(0.52, -0.85),
  ];
  const skyLanternGeo = new THREE.LatheGeometry(lathePts, 24);

  // Tạo texture vầng sáng tròn tỏa đều xung quanh đèn (Radial Glow)
  const makeRadialGlowTexture = () => {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const cx = cv.getContext('2d');
    const grd = cx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0.0, 'rgba(255, 255, 240, 1.0)');
    grd.addColorStop(0.20, 'rgba(255, 240, 180, 0.75)');
    grd.addColorStop(0.45, 'rgba(255, 215, 140, 0.35)');
    grd.addColorStop(0.70, 'rgba(255, 160, 60, 0.08)');
    grd.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    cx.fillStyle = grd;
    cx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv);
    return tex;
  };
  const lanternGlowTex = makeRadialGlowTexture();

  const mkSkyLantern = (isInteractive = false, palette = null, hasLight = false) => {
    const g = new THREE.Group();
    const pal = palette || LANTERN_PALETTES[0];

    // 1. Thân đèn trời giấy phát quang đa sắc theo bảng màu (tăng độ sáng rực rỡ)
    const lanternPaperMat = new THREE.MeshStandardMaterial({
      color: pal.paper,
      emissive: pal.emissive,
      emissiveIntensity: isInteractive ? 1.85 : 2.05,
      roughness: 0.28,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(skyLanternGeo, lanternPaperMat);
    g.add(body);

    // 2. Vành miệng đáy đèn (bằng nan tre viền kim hoàng gia)
    const rimGeo = new THREE.TorusGeometry(0.52, 0.024, 8, 24);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xb45309,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.6
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = -0.85;
    g.add(rimMesh);

    // 3. Khung nan chéo đáy giữ bấc lửa
    const wireMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const wire1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.04, 4), wireMat);
    wire1.rotation.z = Math.PI / 2; wire1.position.y = -0.85; g.add(wire1);
    const wire2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.04, 4), wireMat);
    wire2.rotation.x = Math.PI / 2; wire2.position.y = -0.85; g.add(wire2);

    // 4. Ngọn lửa bấc đèn phát sáng rực rỡ ở đáy
    const flameCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    flameCore.position.y = -0.65;
    g.add(flameCore);

    // 5. Nguồn sáng PointLight bên trong đèn - CHỈ tạo cho số ít đèn chính để tối ưu 60 FPS
    let cl = null;
    if (hasLight) {
      cl = new THREE.PointLight(pal.light, 2.2, 14);
      cl.position.y = -0.2;
      g.add(cl);
    }

    // 6. Vầng sáng lõi đèn (Core Glow Sprite)
    const coreMat = new THREE.SpriteMaterial({
      map: lanternGlowTex,
      color: pal.light,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: isInteractive ? 0.78 : 0.65
    });
    const coreGlow = new THREE.Sprite(coreMat);
    coreGlow.position.y = 0.2;
    const coreBaseScale = isInteractive ? 3.8 : 2.5;
    coreGlow.scale.set(coreBaseScale, coreBaseScale, 1.0);
    g.add(coreGlow);

    // 7. Vầng hào quang tỏa rộng xung quanh (Aura Glow Sprite)
    const auraMat = new THREE.SpriteMaterial({
      map: lanternGlowTex,
      color: pal.light,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: isInteractive ? 0.42 : 0.32
    });
    const auraGlow = new THREE.Sprite(auraMat);
    auraGlow.position.y = 0.1;
    const auraBaseScale = isInteractive ? 6.2 : 4.0;
    auraGlow.scale.set(auraBaseScale, auraBaseScale, 1.0);
    g.add(auraGlow);

    return { g, body, cl, coreGlow, auraGlow, coreBaseScale, auraBaseScale };
  };

  // Texture cache cho ảnh & liễn treo dưới lồng đèn giúp tối ưu hiệu năng
  const hangingTextureCache = new Map();
  const getHangingTexture = (item) => {
    if (hangingTextureCache.has(item.id)) return hangingTextureCache.get(item.id);
    if (item.type === 'image') {
      const customUrl = CUSTOM_LANTERN_PHOTOS[item.id] || customPhotos[item.id];
      if (customUrl) {
        const loader = new THREE.TextureLoader();
        const tex = loader.load(
          customUrl,
          (loadedTex) => {
            loadedTex.colorSpace = THREE.SRGBColorSpace;
            loadedTex.generateMipmaps = true;
            loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
            loadedTex.magFilter = THREE.LinearFilter;
            loadedTex.needsUpdate = true;
          },
          undefined,
          () => {
            const fallbackCanvas = makeRomanticImageTexture(item);
            tex.image = fallbackCanvas;
            tex.needsUpdate = true;
          }
        );
        tex.colorSpace = THREE.SRGBColorSpace;
        hangingTextureCache.set(item.id, tex);
        return tex;
      }
      const canvas = makeRomanticImageTexture(item);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      hangingTextureCache.set(item.id, tex);
      return tex;
    } else {
      const canvas = makeScrollTexture(item);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      hangingTextureCache.set(item.id, tex);
      return tex;
    }
  };

  // Hàm gắn khung tranh / liễn đỏ treo dưới lồng đèn
  const attachHangingItem = (g, item, scale = 1.0) => {
    let hangingMesh = null;
    const tex = getHangingTexture(item);
    if (item.type === 'image') {
      const aspect = 3 / 4;
      const fW = 1.25 * scale, fH = (1.25 / aspect) * scale;
      const fGeo = new THREE.PlaneGeometry(fW, fH);
      const fMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      const frontMesh = new THREE.Mesh(fGeo, fMat);
      frontMesh.position.set(0, -2.15 * scale, 0);
      g.add(frontMesh);

      // Khung viền vàng kim hoàng gia bao bọc bức ảnh trong không gian 3D
      const borderThickness = 0.07 * scale;
      const frameGeo = new THREE.PlaneGeometry(fW + borderThickness * 2, fH + borderThickness * 2);
      const frameMat = new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide });
      const backFrameMesh = new THREE.Mesh(frameGeo, frameMat);
      backFrameMesh.position.set(0, -2.15 * scale, -0.004 * scale);
      g.add(backFrameMesh);

      const stringGeo = new THREE.CylinderGeometry(0.004 * scale, 0.004 * scale, 1.3 * scale, 4);
      const stringMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const str1 = new THREE.Mesh(stringGeo, stringMat);
      str1.position.set(-0.35 * scale, -1.2 * scale, 0); g.add(str1);
      const str2 = new THREE.Mesh(stringGeo, stringMat);
      str2.position.set(0.35 * scale, -1.2 * scale, 0); g.add(str2);

      hangingMesh = frontMesh;
    } else {
      const sW = 1.1 * scale, sH = 3.3 * scale;
      const sGeo = new THREE.PlaneGeometry(sW, sH);
      const sMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      const scrollMesh = new THREE.Mesh(sGeo, sMat);
      scrollMesh.position.set(0, -2.5 * scale, 0);
      g.add(scrollMesh);

      const stringGeo = new THREE.CylinderGeometry(0.004 * scale, 0.004 * scale, 1.6 * scale, 4);
      const stringMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const str = new THREE.Mesh(stringGeo, stringMat);
      str.position.set(0, -1.25 * scale, 0); g.add(str);

      hangingMesh = scrollMesh;
    }
    return hangingMesh;
  };

  // 10 VỊ TRÍ LỒNG ĐÈN CHÍNH (GẮN 10 ẢNH KỶ NIỆM) PHÂN BỔ RẢI RÁC SANG HAI BÊN (KHÔNG CHE CÂY)
  const lanternPresets = [
    // 5 lồng đèn phía bên trái (rải rác xa cây)
    { x: -14.5, y: 7.0, z: 3.5, speed: 0.36 },
    { x: -11.0, y: 12.5, z: -2.0, speed: 0.42 },
    { x: -16.5, y: 16.0, z: 5.0, speed: 0.38 },
    { x: -9.5, y: 8.5, z: 7.5, speed: 0.40 },
    { x: -13.0, y: 14.0, z: 8.0, speed: 0.35 },

    // 5 lồng đèn phía bên phải (rải rác xa cây)
    { x: 12.0, y: 7.2, z: 4.0, speed: 0.38 },
    { x: 15.5, y: 13.0, z: -3.0, speed: 0.44 },
    { x: 10.0, y: 17.5, z: 6.0, speed: 0.40 },
    { x: 17.0, y: 9.5, z: 2.0, speed: 0.36 },
    { x: 13.5, y: 15.0, z: 7.5, speed: 0.42 },
  ];

  // Tạo 10 lồng đèn chính tương tác rải rác hai bên
  lanternPresets.forEach((preset, idx) => {
    const item = LANTERNS[idx % LANTERNS.length];
    const palette = LANTERN_PALETTES[idx % LANTERN_PALETTES.length];
    const hasLight = (idx < 4); // Chỉ 4 đèn gần nhất có PointLight
    const { g, body, cl, coreGlow, auraGlow, coreBaseScale, auraBaseScale } = mkSkyLantern(true, palette, hasLight);
    const hangingItemMesh = attachHangingItem(g, item);

    const hit = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData = { isLantern: true, item, parentGroup: g, bodyMesh: body, hangingMesh: hangingItemMesh };
    g.add(hit);
    interactiveMeshes.push(hit);

    g.position.set(preset.x, preset.y, preset.z);
    g.rotation.y = 0;
    g.scale.setScalar(0.95);

    const rad = Math.hypot(preset.x, preset.z);
    const ang = Math.atan2(preset.z, preset.x);
    allLanterns.push({
      g, body, cl, item, hangingMesh: hangingItemMesh,
      coreGlow, auraGlow, coreBaseScale, auraBaseScale,
      angle: ang, radius: rad,
      speed: preset.speed,
      orbit: 0.006 * (idx % 2 === 0 ? 1 : -1),
      swayS: 0.9 + Math.random() * 1.3,
      swayA: 0.04 + Math.random() * 0.04,
      off: Math.random() * Math.PI * 2,
      isNearTree: false,
      hasExitedTop: false
    });
    lanternGroup.add(g);
  });

  // Hàm sinh thêm lồng đèn rải rác trên bầu trời (không tập trung ở cây)
  let topExitedCount = 0;
  const spawnScatteredLantern = (initY = 0.5) => {
    if (allLanterns.length >= 28) return null;

    const palIdx = Math.floor(Math.random() * LANTERN_PALETTES.length);
    const palette = LANTERN_PALETTES[palIdx];
    const { g, body, cl, coreGlow, auraGlow, coreBaseScale, auraBaseScale } = mkSkyLantern(true, palette, false);
    const item = LANTERNS[Math.floor(Math.random() * LANTERNS.length)];
    const hangingItemMesh = attachHangingItem(g, item, 0.92);

    const hit = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData = { isLantern: true, item, parentGroup: g, bodyMesh: body, hangingMesh: hangingItemMesh };
    g.add(hit);
    interactiveMeshes.push(hit);

    // Vị trí rải rác rộng ra hai bên và xung quanh (bán kính 11.0 đến 22.0, không tập trung ở cây)
    const sideSign = Math.random() > 0.5 ? 1 : -1;
    const posX = sideSign * (11.0 + Math.random() * 11.0);
    const posZ = -8.0 + Math.random() * 16.0;
    const yPos = initY + Math.random() * 2.5;

    g.position.set(posX, yPos, posZ);
    g.scale.setScalar(0.88 + Math.random() * 0.14);

    const rad = Math.hypot(posX, posZ);
    const ang = Math.atan2(posZ, posX);

    const lObj = {
      g, body, cl, item, hangingMesh: hangingItemMesh,
      coreGlow, auraGlow, coreBaseScale, auraBaseScale,
      angle: ang, radius: rad,
      speed: 0.36 + Math.random() * 0.14,
      orbit: 0.005 * (Math.random() > 0.5 ? 1 : -1),
      swayS: 0.8 + Math.random() * 1.2,
      swayA: 0.035 + Math.random() * 0.03,
      off: Math.random() * Math.PI * 2,
      isNearTree: false,
      hasExitedTop: false
    };
    allLanterns.push(lObj);
    lanternGroup.add(g);
    return lObj;
  };

  // 20 Đèn lồng bay xa rải rác khắp bầu trời đêm (giảm bớt để không che khuất cây)
  for (let i = 0; i < 20; i++) {
    const palette = LANTERN_PALETTES[i % LANTERN_PALETTES.length];
    const { g, body, cl, coreGlow, auraGlow, coreBaseScale, auraBaseScale } = mkSkyLantern(false, palette, false);
    const item = LANTERNS[i % LANTERNS.length];
    const hangingItemMesh = attachHangingItem(g, item, 0.85);

    const hit = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData = { isLantern: true, item, parentGroup: g, bodyMesh: body, hangingMesh: hangingItemMesh };
    g.add(hit);
    interactiveMeshes.push(hit);

    const a = Math.random() * Math.PI * 2;
    const r = 24 + Math.random() * 65;
    const iy = -8 + Math.random() * 75;
    g.position.set(Math.cos(a) * r, iy, Math.sin(a) * r);
    g.scale.setScalar(0.40 + Math.random() * 0.35);
    allLanterns.push({
      g, body, cl, item, hangingMesh: hangingItemMesh,
      coreGlow, auraGlow, coreBaseScale, auraBaseScale,
      angle: a, radius: r,
      speed: 0.65 + Math.random() * 0.75,
      orbit: (0.003 + Math.random() * 0.006) * (Math.random() > 0.5 ? 1 : -1),
      swayS: 0.7 + Math.random() * 1.0,
      swayA: 0.03 + Math.random() * 0.03,
      off: Math.random() * Math.PI * 2,
      isNearTree: false,
      hasExitedTop: false
    });
    lanternGroup.add(g);
  }
  const raycaster = new THREE.Raycaster();
  const mouse2D = new THREE.Vector2(-9999, -9999);
  let isDragging = false, pointerDownX = 0, pointerDownY = 0;
  const getPointerPos = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * 2 - 1, y: -((e.clientY - rect.top) / rect.height) * 2 + 1 };
  };
  renderer.domElement.addEventListener('pointerdown', (e) => { pointerDownX = e.clientX; pointerDownY = e.clientY; isDragging = false; });
  renderer.domElement.addEventListener('pointermove', (e) => {
    const d = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (d > 8) isDragging = true;
    const { x, y } = getPointerPos(e); mouse2D.set(x, y);
    raycaster.setFromCamera(mouse2D, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'default';
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (isDragging) return;
    const { x, y } = getPointerPos(e);
    raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      const ud = hits[0].object.userData;
      if (ud.item) {
        audioSynth.playChime();
        onSelect(ud.item, ud.parentGroup);
        cancelCameraTransitions();
        const wp = new THREE.Vector3(); ud.parentGroup.getWorldPosition(wp);
        camTarget.target.set(wp.x, wp.y - 1.2, wp.z);
        const zOff = (camera.position.z >= wp.z) ? 5.8 : -5.8;
        camTarget.pos.set(wp.x, wp.y - 0.4, wp.z + zOff);
        camTarget.active = true;
        camTarget.trackGroup = ud.parentGroup;
      }
    }
  });

  let returnAnim = null;
  const camTarget = { active: false, pos: new THREE.Vector3().copy(defaultCamPos), target: new THREE.Vector3().copy(defaultCamTarget), trackGroup: null };

  const cancelCameraTransitions = () => {
    if (returnAnim) {
      cancelAnimationFrame(returnAnim);
      returnAnim = null;
    }
    camTarget.active = false;
    camTarget.trackGroup = null;
  };

  let userInteracted = false;
  // When user interacts to rotate or pan with mouse/touch, immediately cancel any automated camera movement
  controls.addEventListener('start', () => {
    userInteracted = true;
    cancelCameraTransitions();
  });

  const resetCam = () => {
    cancelCameraTransitions();
    userInteracted = false;

    const startPos = camera.position.clone();
    const startTarget = controls.target.clone();
    const startTime = performance.now();
    const duration = 750;

    function stepReturn(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - progress, 3); // Ease-out cubic

      camera.position.lerpVectors(startPos, defaultCamPos, ease);
      controls.target.lerpVectors(startTarget, defaultCamTarget, ease);
      controls.update();

      if (progress < 1) {
        returnAnim = requestAnimationFrame(stepReturn);
      } else {
        camera.position.copy(defaultCamPos);
        controls.target.copy(defaultCamTarget);
        controls.update();
        returnAnim = null;
      }
    }
    returnAnim = requestAnimationFrame(stepReturn);
  };

  const updateCustomPhotoTexture = (itemId, dataUrl) => {
    const loader = new THREE.TextureLoader();
    loader.load(dataUrl, (loadedTex) => {
      loadedTex.colorSpace = THREE.SRGBColorSpace;
      allLanterns.forEach(l => {
        if (l.item && l.item.id === itemId && l.hangingMesh) {
          if (l.hangingMesh.material === defaultImgMat) {
            l.hangingMesh.material = defaultImgMat.clone();
          }
          l.hangingMesh.material.map = loadedTex;
          l.hangingMesh.material.emissiveMap = loadedTex;
          l.hangingMesh.material.needsUpdate = true;
        }
      });
    });
  };

  // 16. (Square firefly points removed per user request)

  const trackWp = new THREE.Vector3();
  const clock = new THREE.Clock();
  const animate = () => {
    if (destroyed) return;
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();
    islandGroup.position.y = Math.sin(elapsed * 0.75) * 0.42;
    islandGroup.rotation.y = Math.sin(elapsed * 0.12) * 0.03;
    islandGroup.rotation.z = Math.sin(elapsed * 0.3) * 0.012;

    const pa = petalGeo.attributes.position.array;
    for (let i = 0; i < PETAL_COUNT; i++) {
      pa[i * 3 + 1] -= petalVel[i].fall;
      pa[i * 3] += Math.sin(elapsed * petalVel[i].sway + petalVel[i].off) * petalVel[i].swayR;
      pa[i * 3 + 2] += Math.cos(elapsed * petalVel[i].sway + petalVel[i].off) * petalVel[i].swayR;
      if (pa[i * 3 + 1] < 1) {
        pa[i * 3] = -6 + Math.random() * 12; pa[i * 3 + 1] = 11 + Math.random() * 2; pa[i * 3 + 2] = -6 + Math.random() * 12;
      }
    }
    petalGeo.attributes.position.needsUpdate = true;

    const tw = Math.sin(elapsed * 4.5);
    bunnies.forEach((b, idx) => {
      b.mesh.scale.y = b.scale * (1 + Math.sin(elapsed * 2.2 + idx) * 0.025);
      if (idx % 2 === 0 && b.ear1) b.ear1.rotation.z = 0.18 + (tw > 0.85 ? (tw - 0.85) * 0.4 : 0);
      else if (b.ear2) b.ear2.rotation.z = -0.18 - (tw > 0.85 ? (tw - 0.85) * 0.4 : 0);
    });

    blossomPts.rotation.y = Math.sin(elapsed * 0.18) * 0.018;
    puffPts.rotation.y = Math.sin(elapsed * 0.18) * 0.018;
    sparklePts.rotation.y = Math.sin(elapsed * 0.18) * 0.018;
    sparkleMat.uniforms.uTime.value = elapsed;
    crownPts.rotation.y = Math.sin(elapsed * 0.18) * 0.018;
    crownMat.uniforms.uTime.value = elapsed;



    starMat.uniforms.uTime.value = elapsed;
    stars.rotation.y = elapsed * 0.003;
    stars.rotation.x = Math.sin(elapsed * 0.001) * 0.012;
    moonMesh.lookAt(camera.position);

    let newlyExitedCount = 0;

    allLanterns.forEach((l) => {
      l.angle += l.orbit * delta; l.g.position.y += l.speed * delta;
      l.g.position.x = Math.cos(l.angle) * l.radius; l.g.position.z = Math.sin(l.angle) * l.radius;
      l.g.rotation.z = Math.sin(elapsed * l.swayS + l.off) * l.swayA;
      l.g.rotation.x = Math.cos(elapsed * l.swayS * 0.8 + l.off) * l.swayA * 0.65;
      if (l.cl) l.cl.intensity = 2.2 + Math.sin(elapsed * 7.5 + l.off) * 0.45;
      if (l.coreGlow && l.auraGlow) {
        const pulse = 1.0 + Math.sin(elapsed * 4.5 + l.off) * 0.08;
        l.coreGlow.scale.set(l.coreBaseScale * pulse, l.coreBaseScale * pulse, 1.0);
        l.auraGlow.scale.set(l.auraBaseScale * pulse, l.auraBaseScale * pulse, 1.0);
      }

      // Kiểm tra khi lồng đèn bay vượt qua trên màn hình
      if (l.g.position.y > 21.0) {
        if (!l.hasExitedTop) {
          l.hasExitedTop = true;
          topExitedCount++;
          if (topExitedCount >= 3) {
            topExitedCount = 0;
            newlyExitedCount += 1; // Thả thêm 1 lồng đèn rải rác ngoài xa, không dồn dập
          }
        }
      } else if (l.g.position.y < 15.0) {
        l.hasExitedTop = false;
      }

      // Tái sinh hoặc thu hồi khi bay quá cao khỏi tầm mắt
      if (l.g.position.y > 55) {
        if (allLanterns.length > 28) {
          lanternGroup.remove(l.g);
          const hitIdx = interactiveMeshes.findIndex(m => m.userData.parentGroup === l.g);
          if (hitIdx !== -1) interactiveMeshes.splice(hitIdx, 1);
          l.markedForRemoval = true;
        } else {
          // Tái sinh rải rác sang hai bên xa cây
          const side = Math.random() > 0.5 ? 1 : -1;
          const nx = side * (11.0 + Math.random() * 12.0);
          const nz = -8.0 + Math.random() * 16.0;
          l.g.position.set(nx, -6.0 + Math.random() * 3.0, nz);
          l.radius = Math.hypot(nx, nz);
          l.angle = Math.atan2(nz, nx);
          l.hasExitedTop = false;
        }
      }

      if (camTarget.trackGroup === l.g && camTarget.active) {
        l.g.getWorldPosition(trackWp);
        const zOff = (camera.position.z >= trackWp.z) ? 5.8 : -5.8;
        camTarget.pos.set(trackWp.x, trackWp.y - 0.4, trackWp.z + zOff);
        camTarget.target.set(trackWp.x, trackWp.y - 1.2, trackWp.z);
      }
    });

    // Khi có 3 lồng đèn bay vượt qua trên màn hình, sinh thêm lồng đèn bay lên rải rác xa cây
    if (newlyExitedCount > 0) {
      for (let k = 0; k < newlyExitedCount; k++) {
        spawnScatteredLantern(0.5 + k * 1.2);
      }
    }

    if (allLanterns.some(l => l.markedForRemoval)) {
      for (let i = allLanterns.length - 1; i >= 0; i--) {
        if (allLanterns[i].markedForRemoval) allLanterns.splice(i, 1);
      }
    }

    if (camTarget.active) {
      camera.position.lerp(camTarget.pos, 0.08);
      controls.target.lerp(camTarget.target, 0.08);
    }
    controls.update();
    composer.render();
  };
  animate();

  const onResize = () => {
    if (destroyed) return;
    const w = W(), h = H();
    const cfg = computeResponsiveCameraConfig(w, h);
    camera.fov = cfg.fov;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    defaultCamPos.copy(cfg.pos);
    defaultCamTarget.copy(cfg.target);
    controls.maxDistance = cfg.maxDist;

    if (!camTarget.active && !returnAnim) {
      if (!userInteracted) {
        camera.position.copy(defaultCamPos);
      }
      controls.target.copy(defaultCamTarget);
    }
    renderer.setSize(w, h);
    composer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  return {
    resetCamera: () => { resetCam(); },
    updateCustomPhotoTexture,
    destroy: () => {
      destroyed = true;
      cancelCameraTransitions();
      window.removeEventListener('resize', onResize);
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      renderer.dispose();
    }
  };
}

// =========================================================
// PARTICLE TRAIL (VANILLA JS)
// =========================================================
// =========================================================
// HIỆU ỨNG HẠT SAO PHÁT SÁNG THEO CHUỘT
// =========================================================
function initParticleTrail() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
  resize(); window.addEventListener('resize', resize);

  const particles = [];
  class Particle {
    constructor(x, y) {
      this.x = x; this.y = y;
      this.size = Math.random() * 2.6 + 1.2;
      this.speedX = (Math.random() - 0.5) * 1.6;
      this.speedY = (Math.random() - 0.5) * 1.6 - 0.6;
      this.color = ['#f472b6', '#fbbf24', '#ffffff', '#fde047', '#f87171'][Math.floor(Math.random() * 5)];
      this.alpha = 1;
      this.decay = Math.random() * 0.025 + 0.018;
    }
    update() { this.x += this.speedX; this.y += this.speedY; this.alpha -= this.decay; }
    draw() {
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  let isRunning = false;
  let lastMove = 0;
  const addParticles = (x, y) => {
    const now = performance.now();
    if (now - lastMove < 22) return; // Giới hạn tần số phát hạt ~45Hz
    lastMove = now;
    particles.push(new Particle(x, y));
    if (!isRunning) {
      isRunning = true;
      requestAnimationFrame(animate);
    }
  };

  window.addEventListener('pointermove', (e) => addParticles(e.clientX, e.clientY));

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      particles[i].update();
      particles[i].draw();
      if (particles[i].alpha <= 0) particles.splice(i, 1);
    }
    if (particles.length > 0) {
      requestAnimationFrame(animate);
    } else {
      isRunning = false;
    }
  }
}

// =========================================================
// QUẢN LÝ POPUP MODAL (ẢNH KỶ NIỆM & LIỄN LỜI CHÚC)
// =========================================================
let selectedItem = null;
let isFocused = false;
const customPhotos = {};
let sceneAPI = null;

const photoModal = document.getElementById('photo-modal');
const scrollModal = document.getElementById('scroll-modal');

function showPhotoModal(item) {
  const img = document.getElementById('photo-img');
  if (img) {
    const customUrl = CUSTOM_LANTERN_PHOTOS[item.id] || customPhotos[item.id];
    if (customUrl) {
      const testImg = new Image();
      testImg.onload = () => { img.src = customUrl; };
      testImg.onerror = () => { img.src = makeRomanticImageTexture(item).toDataURL(); };
      testImg.src = customUrl;
    } else {
      img.src = makeRomanticImageTexture(item).toDataURL();
    }
  }
  if (photoModal) photoModal.classList.remove('hidden');
}

function showScrollModal(item) {
  const img = document.getElementById('scroll-img');
  if (img) {
    img.src = makeScrollTexture(item).toDataURL();
  }
  if (scrollModal) scrollModal.classList.remove('hidden');
}

function hideModals() {
  if (photoModal) photoModal.classList.add('hidden');
  if (scrollModal) scrollModal.classList.add('hidden');
  selectedItem = null;
  isFocused = false;
  if (sceneAPI) sceneAPI.resetCamera();
}

function handleSelect(item) {
  selectedItem = item;
  isFocused = true;
  if (item.type === 'image') showPhotoModal(item);
  else showScrollModal(item);
}

// =========================================================
// QUẢN LÝ ÂM THANH (HỖ TRỢ FILE NHẠC MP3 HOẶC NHẠC TỔNG HỢP TỰ ĐỘNG)
// =========================================================
let bgmAudio = null;
let isCustomAudioPlaying = false;
let isAudioMuted = false;

function initAudio() {
  if (!bgmAudio) {
    bgmAudio = document.getElementById('bgm-audio') || new Audio(CUSTOM_BGM_URL);
    bgmAudio.loop = true;
    bgmAudio.volume = 0.65;
    bgmAudio.addEventListener('error', () => {
      if (bgmAudio.src.includes('nhac.mp3')) {
        bgmAudio.src = './music.mp3';
        bgmAudio.play().catch(() => {
          audioSynth.start();
        });
      }
    });
  }
}

function startAudio() {
  initAudio();
  if (bgmAudio) {
    bgmAudio.play().then(() => {
      isCustomAudioPlaying = true;
      audioSynth.stop();
    }).catch(() => {
      isCustomAudioPlaying = false;
      audioSynth.start();
    });
  } else {
    audioSynth.start();
  }
}

function toggleAudioMute() {
  isAudioMuted = !isAudioMuted;
  if (bgmAudio) {
    bgmAudio.muted = isAudioMuted;
  }
  if (audioSynth && audioSynth.playing) {
    audioSynth.muted = isAudioMuted;
    if (audioSynth.master && audioSynth.ctx) {
      audioSynth.master.gain.linearRampToValueAtTime(isAudioMuted ? 0 : audioSynth.volume, audioSynth.ctx.currentTime + 0.2);
    }
  }
  return isAudioMuted;
}

function initModalEvents() {
  const photoCloseX = document.getElementById('photo-close-x');
  const scrollCloseX = document.getElementById('scroll-close-x');

  if (photoCloseX) photoCloseX.onclick = (e) => { e.stopPropagation(); hideModals(); };
  if (scrollCloseX) scrollCloseX.onclick = (e) => { e.stopPropagation(); hideModals(); };
  if (photoModal) photoModal.onclick = (e) => {
    if (e.target === photoModal) hideModals();
  };
  if (scrollModal) scrollModal.onclick = (e) => {
    if (e.target === scrollModal) hideModals();
  };

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideModals();
  });

  const soundBtn = document.getElementById('sound-btn');
  if (soundBtn) {
    soundBtn.onclick = () => {
      const isMuted = toggleAudioMute();
      soundBtn.textContent = isMuted ? '🔇' : '🔊';
      soundBtn.title = isMuted ? 'Bật âm nhạc' : 'Tắt âm nhạc';
    };
  }
}

// =========================================================
// HIỆU ỨNG PHUN TRÀO BÁNH TRUNG THU & LỜI CHÚC TYPEWRITER
// =========================================================
const preloadedMooncake = new Image();
preloadedMooncake.src = './mooncake.png';

function burstMooncakes(originX, originY) {
  const canvas = document.getElementById('mooncake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  const cakes = [];
  const sparks = [];

  // 1. Phun trào cực mạnh từ phong bì (130 chiếc tỏa khắp mọi hướng)
  const BURST_COUNT = 130;
  for (let i = 0; i < BURST_COUNT; i++) {
    const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.4;
    const speed = 12 + Math.random() * 28;
    cakes.push({
      x: originX + (Math.random() - 0.5) * 60,
      y: originY + (Math.random() - 0.5) * 40,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3.5,
      gravity: 0.35 + Math.random() * 0.18,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.18,
      scale: 0.045 + Math.random() * 0.075,
      alpha: 1,
      fadeDelay: 45 + Math.random() * 35,
      fadeSpeed: 0.015 + Math.random() * 0.012,
      age: 0
    });
  }

  // 2. Mưa bánh trung thu trút xuống phủ kín toàn bộ chiều rộng màn hình (100 chiếc)
  const RAIN_COUNT = 100;
  for (let i = 0; i < RAIN_COUNT; i++) {
    cakes.push({
      x: Math.random() * w,
      y: -60 - Math.random() * 380,
      vx: (Math.random() - 0.5) * 6,
      vy: 4 + Math.random() * 11,
      gravity: 0.28 + Math.random() * 0.15,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.14,
      scale: 0.04 + Math.random() * 0.08,
      alpha: 1,
      fadeDelay: 55 + Math.random() * 40,
      fadeSpeed: 0.014 + Math.random() * 0.01,
      age: 0
    });
  }

  // 3. Lớp bánh tiền cảnh kích thước lớn tạo cảm giác tràn ngập và chiều sâu 3D (25 chiếc)
  const FOREGROUND_COUNT = 25;
  for (let i = 0; i < FOREGROUND_COUNT; i++) {
    const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.5;
    const speed = 14 + Math.random() * 26;
    cakes.push({
      x: originX + (Math.random() - 0.5) * 80,
      y: originY + (Math.random() - 0.5) * 60,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4,
      gravity: 0.32 + Math.random() * 0.16,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.15,
      scale: 0.11 + Math.random() * 0.06,
      alpha: 1,
      fadeDelay: 40 + Math.random() * 30,
      fadeSpeed: 0.015 + Math.random() * 0.012,
      age: 0
    });
  }

  // 4. Tia sáng hoàng kim lấp lánh như pháo hoa rực rỡ (120 tia)
  const sparkColors = ['#fef08a', '#fbbf24', '#f59e0b', '#ffffff', '#ffd700', '#f472b6', '#fde047'];
  const SPARK_COUNT = 120;
  for (let i = 0; i < SPARK_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 5 + Math.random() * 25;
    sparks.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4,
      size: 2 + Math.random() * 4.5,
      color: sparkColors[Math.floor(Math.random() * sparkColors.length)],
      alpha: 1,
      decay: 0.015 + Math.random() * 0.018
    });
  }

  let animId = null;

  function render() {
    ctx.clearRect(0, 0, w, h);
    let active = false;

    // Vẽ tia sáng lấp lánh màu vàng hoàng kim
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.14;
      s.vx *= 0.975;
      s.alpha -= s.decay;
      if (s.alpha > 0) {
        active = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Vẽ bánh trung thu ngập tràn toàn màn hình
    for (let i = cakes.length - 1; i >= 0; i--) {
      const c = cakes[i];
      c.age++;
      c.vx *= 0.99;
      c.vy += c.gravity;
      c.x += c.vx;
      c.y += c.vy;
      c.rot += c.rotSpeed;

      if (c.age > c.fadeDelay) {
        c.alpha -= c.fadeSpeed;
      }

      if (c.alpha > 0 && c.y < h + 200 && c.x > -200 && c.x < w + 200) {
        active = true;
        if (preloadedMooncake.complete && preloadedMooncake.naturalWidth > 0) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.globalAlpha = Math.max(0, c.alpha);
          const dw = preloadedMooncake.naturalWidth * c.scale;
          const dh = preloadedMooncake.naturalHeight * c.scale;
          ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
          ctx.shadowBlur = 14;
          ctx.shadowOffsetY = 6;
          ctx.drawImage(preloadedMooncake, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();
        }
      }
    }

    if (active) {
      animId = requestAnimationFrame(render);
    } else {
      ctx.clearRect(0, 0, w, h);
      cancelAnimationFrame(animId);
    }
  }

  render();
}

function startTypewriter(onComplete) {
  const textEl = document.getElementById('typewriter-text');
  const cursorEl = document.getElementById('typewriter-cursor');
  const letterCard = document.getElementById('letter-card');
  const highlightEl = document.getElementById('letter-highlight');
  const heartEl = document.getElementById('letter-heart');
  const openBtn = document.getElementById('letter-open-btn');

  if (!textEl) return;
  textEl.textContent = '';
  if (cursorEl) cursorEl.style.display = 'inline-block';

  const fullText = "Trung Thu này, anh không mong gì nhiều, chỉ mong em luôn vui, luôn bình yên và nụ cười ấy lúc nào cũng ở trên môi. Mong rằng dưới ánh trăng này, mọi điều em thầm ước đều sẽ trở thành hiện thực, những muộn phiền sẽ trôi đi thật xa, và cuộc đời sẽ luôn dành tặng em những điều dịu dàng, ngọt ngào nhất.";
  let index = 0;
  let timer = null;
  let isDone = false;

  function finish() {
    if (isDone) return;
    isDone = true;
    if (timer) clearTimeout(timer);
    textEl.textContent = fullText;

    setTimeout(() => {
      if (highlightEl) highlightEl.classList.add('revealed');
    }, 250);
    setTimeout(() => {
      if (heartEl) heartEl.classList.add('revealed');
    }, 550);
    setTimeout(() => {
      if (openBtn) openBtn.classList.add('revealed');
    }, 900);

    if (typeof onComplete === 'function') onComplete();
  }

  // Bấm vào lá thư sẽ lập tức hoàn thành gõ văn bản ngay
  if (letterCard) {
    const handleQuickClick = () => {
      if (!isDone) finish();
    };
    letterCard.addEventListener('click', handleQuickClick, { once: true });
  }

  function typeChar() {
    if (index < fullText.length) {
      const char = fullText.charAt(index);
      textEl.textContent += char;
      index++;

      let delay = 26 + Math.random() * 16;
      if (char === ',' || char === '.') {
        delay = 140 + Math.random() * 40;
      }
      timer = setTimeout(typeChar, delay);
    } else {
      finish();
    }
  }

  typeChar();
}

function init() {
  // 1. Xử lý sự kiện nhấn vào phong bì thư trên trang Intro (GẮN NGAY ĐẦU TIÊN)
  const introScreen = document.getElementById('intro-screen');
  const envelopeBtn = document.getElementById('intro-envelope');
  const envelopeImg = document.getElementById('envelope-img');
  const introHintText = document.getElementById('intro-hint-text');
  const letterCard = document.getElementById('letter-card');
  const letterOpenBtn = document.getElementById('letter-open-btn');
  const letterCloseX = document.getElementById('letter-close-x');

  const enter3DScene = () => {
    if (!introScreen || introScreen.classList.contains('fade-out')) return;
    if (letterCard) {
      letterCard.classList.remove('emerge');
      letterCard.classList.add('closing');
    }
    setTimeout(() => {
      introScreen.classList.add('fade-out');
      setTimeout(() => {
        introScreen.style.display = 'none';
      }, 1200);
    }, 300);
  };

  if (envelopeBtn && introScreen) {
    let opened = false;
    const handleOpenEnvelope = (e) => {
      if (opened) return;
      opened = true;
      if (e) e.stopPropagation();

      // 1. Kích hoạt phát nhạc (File MP3 hoặc bộ tổng hợp nhạc tự động)
      try {
        startAudio();
      } catch (err) {
        console.warn('Audio start error:', err);
      }

      // 2. Chuyển ảnh phong bì sang dạng mở
      if (envelopeImg) envelopeImg.src = './envelope_opened.png';
      envelopeBtn.classList.add('opened');
      if (introHintText) introHintText.style.opacity = '0';

      // 3. Phun trào hàng loạt bánh trung thu từ vị trí phong bì
      try {
        const rect = envelopeBtn.getBoundingClientRect();
        const originX = rect.left + rect.width / 2;
        const originY = rect.top + rect.height / 2;
        burstMooncakes(originX, originY);
      } catch (err) {
        console.warn('Burst mooncakes error:', err);
      }

      // 4. Mở lá thư ngay lập tức (hiệu ứng CSS letterEmerge sẽ làm lá thư bay lên từ phong bì)
      if (letterCard) {
        letterCard.classList.remove('hidden');
        letterCard.classList.add('emerge');
        startTypewriter();
      }
    };

    envelopeBtn.addEventListener('click', handleOpenEnvelope);
    if (introHintText) introHintText.addEventListener('click', handleOpenEnvelope);
    const introContainer = document.querySelector('.intro-container');
    if (introContainer) introContainer.addEventListener('click', handleOpenEnvelope);
  }

  if (letterOpenBtn) letterOpenBtn.addEventListener('click', enter3DScene);
  if (letterCloseX) letterCloseX.addEventListener('click', enter3DScene);

  // 2. Khởi tạo cảnh 3D và giao diện
  try {
    const container = document.getElementById('scene-container');
    if (container) {
      sceneAPI = buildScene(container, handleSelect);
    }
  } catch (err) {
    console.error('Error building 3D scene:', err);
  }

  try {
    initParticleTrail();
    initModalEvents();
  } catch (err) {
    console.error('Error initializing UI/particles:', err);
  }

  const onFirstGesture = () => {
    try { startAudio(); } catch (e) {}
    window.removeEventListener('pointerdown', onFirstGesture);
  };
  window.addEventListener('pointerdown', onFirstGesture);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
