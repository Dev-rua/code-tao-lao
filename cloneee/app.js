/* =========================================================
   app.js  —  Flower Gift Clone
   Three screens: Lock → Intro → Bouquet Card
   ========================================================= */

/* ─── helpers ─────────────────────────────────────────── */
const $ = (s) => document.querySelector(s);
const rnd = (a, b) => Math.random() * (b - a) + a;
const lerp = (a, b, t) => a + (b - a) * t;
const PI2 = Math.PI * 2;

/* ─── state ────────────────────────────────────────────── */
const CORRECT_PIN = '4826';
let pinBuffer = '';
let currentScreen = 'lock';

/* =========================================================
   SCREEN TRANSITIONS
   ========================================================= */
function showScreen(id) {
  const prev = $('#screen-' + currentScreen);
  const next = $('#screen-' + id);

  prev.classList.remove('active');
  prev.classList.add('slide-out');
  setTimeout(() => { prev.classList.remove('slide-out'); }, 700);

  next.classList.add('slide-in');
  setTimeout(() => {
    next.classList.add('active');
    next.classList.remove('slide-in');
    onScreenEnter(id);
  }, 200);

  currentScreen = id;
}

function onScreenEnter(id) {
  if (id === 'intro') startIntro();
  if (id === 'card')  startCard();
}

/* =========================================================
   SCREEN 1  –  LOCK
   ========================================================= */

/* ── meadow canvas background ── */
(function initMeadow() {
  const c = $('#meadow-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');

  function resize() {
    c.width  = c.offsetWidth;
    c.height = c.offsetHeight;
  }

  // Soft pastel clouds
  const clouds = Array.from({length: 12}, () => ({
    x: rnd(0, 1), y: rnd(0, 0.7),
    r: rnd(60, 180), opacity: rnd(0.08, 0.22),
    color: ['#F5D6DC', '#E8C8D8', '#F0E0D0', '#D8C8C0', '#ECD4C4'][Math.floor(rnd(0, 5))],
    vx: rnd(-0.0001, 0.0001),
  }));

  // Meadow flowers
  const mFlowers = Array.from({length: 28}, () => ({
    x: rnd(0, 1), y: rnd(0.55, 1),
    size: rnd(8, 22),
    hue: rnd(320, 370),
    sway: rnd(0, PI2),
    speed: rnd(0.008, 0.025),
    opacity: rnd(0.3, 0.7),
  }));

  // Green rolling hills
  function drawHills(ctx, w, h) {
    const colors = ['#C8D8B8', '#B8CCA8', '#A8C098'];
    [0.9, 0.82, 0.75].forEach((yRatio, i) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) {
        const amp = 30 + i * 15;
        const y = yRatio * h + Math.sin((x / w) * PI2 * 2 + i * 1.2) * amp;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      if (i === 0) {
        for (let x = 0; x <= w; x += 20) {
          const amp = 30 + i * 15;
          const y = yRatio * h + Math.sin((x / w) * PI2 * 2 + i * 1.2) * amp;
          ctx.lineTo(x, y);
        }
      }
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fillStyle = colors[i]; ctx.fill();
    });
  }

  // Flower shape
  function drawSmallFlower(ctx, x, y, size, hue, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    const petals = 5;
    for (let p = 0; p < petals; p++) {
      const angle = (p / petals) * PI2;
      ctx.beginPath();
      ctx.ellipse(
        x + Math.cos(angle) * size * 0.55,
        y + Math.sin(angle) * size * 0.55,
        size * 0.42, size * 0.25, angle, 0, PI2
      );
      ctx.fillStyle = `hsl(${hue}, 65%, 75%)`;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, size * 0.28, 0, PI2);
    ctx.fillStyle = `hsl(${hue - 20}, 70%, 90%)`;
    ctx.fill();
    ctx.restore();
  }

  let t = 0;
  function draw() {
    t += 0.005;
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.8);
    sky.addColorStop(0, '#E8D8C8');
    sky.addColorStop(1, '#D4C4B4');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

    // Clouds
    clouds.forEach(cl => {
      cl.x += cl.vx;
      if (cl.x > 1.2) cl.x = -0.2;
      const grad = ctx.createRadialGradient(
        cl.x * w, cl.y * h, 0, cl.x * w, cl.y * h, cl.r
      );
      grad.addColorStop(0, cl.color + 'CC');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cl.x * w, cl.y * h, cl.r, 0, PI2); ctx.fill();
    });

    drawHills(ctx, w, h);

    // Sway flowers
    mFlowers.forEach(f => {
      f.sway += f.speed;
      const sway = Math.sin(f.sway) * 5;
      drawSmallFlower(ctx, f.x * w + sway, f.y * h, f.size, f.hue, f.opacity);
    });

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => { resize(); });
  resize(); draw();
})();

/* ── floating petals ── */
(function spawnPetals() {
  const container = $('#floating-petals');
  const COLORS = ['#F5B8C4', '#F0C8D8', '#E8A8B8', '#F5D0D8', '#FCC8D4', '#FFDDEE'];

  function createPetal() {
    const p = document.createElement('div');
    p.className = 'petal';
    const size = rnd(8, 18);
    p.style.cssText = `
      left: ${rnd(0, 100)}%;
      width: ${size}px; height: ${size * 0.7}px;
      background: ${COLORS[Math.floor(rnd(0, COLORS.length))]};
      opacity: ${rnd(0.4, 0.8)};
      animation-duration: ${rnd(6, 14)}s;
      animation-delay: ${rnd(0, 8)}s;
      transform: rotate(${rnd(0, 360)}deg);
      border-radius: ${rnd(40, 60)}% 0 ${rnd(40, 60)}% 0;
    `;
    container.appendChild(p);
    setTimeout(() => p.remove(), 14000);
  }

  for (let i = 0; i < 18; i++) setTimeout(createPetal, i * 400);
  setInterval(createPetal, 900);
})();

/* ── PIN input ── */
(function initPin() {
  const dots   = [0,1,2,3].map(i => document.getElementById('dot-'+i));
  const errEl  = document.getElementById('pin-error');
  const delBtn = document.getElementById('del-btn');

  function updateDots() {
    dots.forEach((d, i) => {
      d.classList.toggle('filled', i < pinBuffer.length);
      d.classList.remove('error');
    });
    errEl.classList.remove('show');
  }

  function ripple(btn) {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 200);
  }

  function shakeError() {
    dots.forEach(d => { d.classList.add('error'); d.classList.remove('filled'); });
    errEl.classList.add('show');
    pinBuffer = '';
    setTimeout(() => {
      dots.forEach(d => d.classList.remove('error'));
    }, 700);
  }

  function checkPin() {
    if (pinBuffer === CORRECT_PIN) {
      // Success — burst then transition
      dots.forEach(d => { d.classList.add('filled'); });
      setTimeout(() => showScreen('intro'), 350);
    } else {
      shakeError();
    }
  }

  document.querySelectorAll('.num-btn[data-n]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (pinBuffer.length >= 4) return;
      ripple(btn);
      pinBuffer += btn.dataset.n;
      updateDots();
      if (pinBuffer.length === 4) setTimeout(checkPin, 80);
    });
  });

  delBtn.addEventListener('click', () => {
    ripple(delBtn);
    pinBuffer = pinBuffer.slice(0, -1);
    updateDots();
  });

  // Keyboard support
  document.addEventListener('keydown', e => {
    if (currentScreen !== 'lock') return;
    if (e.key >= '0' && e.key <= '9' && pinBuffer.length < 4) {
      pinBuffer += e.key;
      updateDots();
      if (pinBuffer.length === 4) setTimeout(checkPin, 80);
    }
    if (e.key === 'Backspace') {
      pinBuffer = pinBuffer.slice(0, -1);
      updateDots();
    }
  });
})();

/* =========================================================
   SCREEN 2  –  INTRO
   ========================================================= */
function startIntro() {
  /* Particle rain on intro canvas */
  (function introParticles() {
    const c = document.getElementById('intro-particles');
    const ctx = c.getContext('2d');

    function resize() { c.width = window.innerWidth; c.height = window.innerHeight; }
    resize();
    window.addEventListener('resize', resize);

    const emojis = ['🌸', '🌹', '✨', '🌺', '💗', '🌷'];
    const particles = Array.from({length: 35}, () => ({
      x: rnd(0, window.innerWidth),
      y: rnd(-200, window.innerHeight),
      vy: rnd(0.6, 2.0),
      vx: rnd(-0.5, 0.5),
      size: rnd(14, 28),
      emoji: emojis[Math.floor(rnd(0, emojis.length))],
      opacity: rnd(0.3, 0.9),
      rot: rnd(0, PI2),
      rotSpeed: rnd(-0.02, 0.02),
    }));

    function draw() {
      ctx.clearRect(0, 0, c.width, c.height);
      particles.forEach(p => {
        p.y += p.vy; p.x += p.vx; p.rot += p.rotSpeed;
        if (p.y > c.height + 40) { p.y = -40; p.x = rnd(0, c.width); }
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.font = `${p.size}px serif`;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillText(p.emoji, -p.size/2, p.size/2);
        ctx.restore();
      });
      if (currentScreen === 'intro') requestAnimationFrame(draw);
    }
    draw();
  })();

  // Click → card
  const introScreen = document.getElementById('screen-intro');
  introScreen.addEventListener('click', () => {
    if (currentScreen === 'intro') showScreen('card');
  }, { once: true });
}

/* =========================================================
   SCREEN 3  –  BOUQUET CARD
   ========================================================= */
function startCard() {
  drawBouquet();
  startConfetti();
  spawnBlooms();
  startCardBg();
}

/* ── animated background ── */
function startCardBg() {
  const c = document.getElementById('card-bg-canvas');
  const ctx = c.getContext('2d');

  function resize() { c.width = c.offsetWidth; c.height = c.offsetHeight; }
  resize();

  const orbs = Array.from({length: 8}, () => ({
    x: rnd(0.1, 0.9), y: rnd(0.1, 0.9),
    r: rnd(100, 250),
    color: ['#F5C0D0', '#FFBCD0', '#F0D0E0', '#FFD0E8', '#ECC0D8'][Math.floor(rnd(0,5))],
    vx: rnd(-0.0003, 0.0003), vy: rnd(-0.0002, 0.0002),
  }));

  function draw() {
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    orbs.forEach(o => {
      o.x += o.vx; o.y += o.vy;
      if (o.x < 0 || o.x > 1) o.vx *= -1;
      if (o.y < 0 || o.y > 1) o.vy *= -1;
      const g = ctx.createRadialGradient(o.x*w, o.y*h, 0, o.x*w, o.y*h, o.r);
      g.addColorStop(0, o.color + '80');
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(o.x*w, o.y*h, o.r, 0, PI2); ctx.fill();
    });
    if (currentScreen === 'card') requestAnimationFrame(draw);
  }
  draw();
}

/* ── bouquet drawing with Canvas ── */
function drawBouquet() {
  const c = document.getElementById('bouquet-canvas');
  const ctx = c.getContext('2d');
  const DPR = window.devicePixelRatio || 1;
  const W = c.offsetWidth, H = c.offsetHeight;
  c.width = W * DPR; c.height = H * DPR;
  ctx.scale(DPR, DPR);

  const cx = W / 2, cy = H / 2;

  // The slot data from the URL (normalised to our canvas)
  const slots = [
    {dx:-1.73, dy:-4.98,  s:1.41, rotation:0,       isHead:true,  flip:false},
    {dx:-18.7, dy:-9.34,  s:1.44, rotation:-28.4,   isHead:true,  flip:false},
    {dx:21.3,  dy:-18.87, s:1.47, rotation:20.87,   isHead:true,  flip:false},
    {dx:19.0,  dy:-2.05,  s:1.10, rotation:-18.31,  isHead:true,  flip:false},
    {dx:-33.3, dy:-27.16, s:1.18, rotation:-1.51,   isHead:true,  flip:false},
    {dx:-1.19, dy:-26.81, s:1.54, rotation:0,       isHead:true,  flip:true},
    {dx:-3.33, dy:-23.99, s:0.82, rotation:0,       isHead:false, flip:false},
    {dx:-22.89,dy:-9.30,  s:0.66, rotation:0,       isHead:false, flip:true},
    {dx:29.5,  dy:-4.65,  s:0.74, rotation:15.0,    isHead:false, flip:false},
    {dx:30.3,  dy:-18.57, s:0.93, rotation:15.93,   isHead:false, flip:false},
    {dx:-27.17,dy:-13.55, s:0.97, rotation:-11.22,  isHead:false, flip:false},
    {dx:-29.63,dy:10.72,  s:0.95, rotation:-26.6,   isHead:false, flip:false},
  ];

  // flower types: 0-8 = pink_rose, 9-11 = white_acacia
  const renderOrder = [6,0,7,10,11,4,1,9,8,2,3,5];
  const flowers = [0,1,2,3,4,5,6,7,8,9,10,11].map(i => i < 9 ? 'rose' : 'acacia');

  const scale = Math.min(W, H) * 0.018;

  // Draw stems / wrap first
  drawWrap(ctx, cx, cy + 60, scale);

  // Draw each flower in render order
  renderOrder.forEach(idx => {
    const sl = slots[idx];
    const type = flowers[idx];
    const x = cx + sl.dx * scale * 1.5;
    const y = cy + sl.dy * scale * 1.5 - 20;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sl.rotation * Math.PI / 180);
    ctx.scale(sl.flip ? -1 : 1, 1);
    if (type === 'rose') drawRose(ctx, 0, 0, 28 * sl.s * scale * 0.55);
    else drawAcacia(ctx, 0, 0, 22 * sl.s * scale * 0.55);
    ctx.restore();
  });

  // Animate gentle sway
  let t = 0;
  function animate() {
    t += 0.012;
    if (currentScreen !== 'card') return;
    ctx.clearRect(0, 0, W, H);

    drawWrap(ctx, cx, cy + 65, scale);

    renderOrder.forEach((idx, order) => {
      const sl = slots[idx];
      const type = flowers[idx];
      const sway = Math.sin(t + idx * 0.7) * 1.8;
      const x = cx + sl.dx * scale * 1.5 + sway;
      const y = cy + sl.dy * scale * 1.5 - 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((sl.rotation + sway * 0.5) * Math.PI / 180);
      ctx.scale(sl.flip ? -1 : 1, 1);
      if (type === 'rose') drawRose(ctx, 0, 0, 28 * sl.s * scale * 0.55);
      else drawAcacia(ctx, 0, 0, 22 * sl.s * scale * 0.55);
      ctx.restore();
    });

    requestAnimationFrame(animate);
  }
  animate();
}

function drawWrap(ctx, cx, cy, scale) {
  // Stems
  ctx.save();
  ctx.strokeStyle = '#7A9A6A';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const stemCount = 8;
  for (let i = 0; i < stemCount; i++) {
    const angle = lerp(-0.6, 0.6, i / (stemCount - 1));
    ctx.beginPath();
    ctx.moveTo(cx, cy + 20 * scale * 0.5);
    ctx.quadraticCurveTo(
      cx + angle * 30 * scale * 0.5,
      cy - 30 * scale * 0.5,
      cx + angle * 60 * scale * 0.5,
      cy - 70 * scale * 0.5
    );
    ctx.stroke();
  }

  // Bouquet wrap ribbon
  const wr = 28 * scale * 0.5;
  const wh = 36 * scale * 0.5;
  const wy = cy + 10 * scale * 0.5;

  // Ribbon gradient
  const rg = ctx.createLinearGradient(cx - wr, wy, cx + wr, wy + wh);
  rg.addColorStop(0, '#E8A8B8');
  rg.addColorStop(0.5, '#F5C0CC');
  rg.addColorStop(1, '#D48898');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.roundRect(cx - wr, wy, wr * 2, wh, 8);
  ctx.fill();

  // ribbon stripes
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  for (let xi = -1; xi <= 1; xi += 0.5) {
    ctx.beginPath();
    ctx.moveTo(cx + xi * wr * 0.8, wy);
    ctx.lineTo(cx + xi * wr * 0.8, wy + wh);
    ctx.stroke();
  }
  ctx.restore();

  // Bow
  ctx.save();
  ctx.strokeStyle = '#D48898';
  ctx.fillStyle = '#F5C0CC';
  ctx.lineWidth = 1.5;
  const bowY = wy - 4;
  const bowW = wr * 0.6, bowH = 10 * scale * 0.5;
  // Left loop
  ctx.beginPath();
  ctx.ellipse(cx - bowW * 0.7, bowY, bowW * 0.65, bowH, -0.4, 0, PI2);
  ctx.fill(); ctx.stroke();
  // Right loop
  ctx.beginPath();
  ctx.ellipse(cx + bowW * 0.7, bowY, bowW * 0.65, bowH, 0.4, 0, PI2);
  ctx.fill(); ctx.stroke();
  // Center knot
  ctx.beginPath();
  ctx.arc(cx, bowY, 5 * scale * 0.2, 0, PI2);
  ctx.fillStyle = '#D48898'; ctx.fill();
  ctx.restore();

  ctx.restore();
}

/* ── draw a pink rose ── */
function drawRose(ctx, x, y, r) {
  const petalCount = 18;
  const layers = 4;

  // Leaves (behind)
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 2; i++) {
    const la = (i === 0 ? -0.8 : 0.8);
    ctx.save();
    ctx.rotate(la);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.3);
    ctx.quadraticCurveTo(r * 0.8 * (i === 0 ? -1 : 1), r * 1.1, 0, r * 2.0);
    ctx.quadraticCurveTo(r * 0.3 * (i === 0 ? -1 : 1), r * 1.2, 0, r * 0.3);
    const lg = ctx.createLinearGradient(0, r * 0.3, 0, r * 2.0);
    lg.addColorStop(0, '#8EC87A');
    lg.addColorStop(1, '#6AAA5A');
    ctx.fillStyle = lg; ctx.fill();
    // midrib
    ctx.strokeStyle = '#5A9A4A'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(0, r * 0.3); ctx.lineTo(0, r * 2.0); ctx.stroke();
    ctx.restore();
  }

  // Petals from outside in
  for (let layer = layers - 1; layer >= 0; layer--) {
    const n = Math.round(petalCount * (0.5 + layer * 0.15));
    const layerR = r * (0.35 + layer * 0.22);
    const openness = 1 - layer * 0.18;

    for (let p = 0; p < n; p++) {
      const baseAngle = (p / n) * PI2;
      ctx.save();
      ctx.rotate(baseAngle);

      // Petal: ellipse leaning outward
      const px = 0, py = -layerR * openness * 0.55;
      const pw = layerR * 0.38, ph = layerR * 0.62 * openness;

      ctx.beginPath();
      ctx.ellipse(px, py, pw, ph, 0, 0, PI2);

      // Pink gradient per layer
      const hue = 345 + layer * 5;
      const light = 78 - layer * 8;
      const pg = ctx.createRadialGradient(px, py - ph * 0.2, 0, px, py, ph);
      pg.addColorStop(0, `hsl(${hue}, 70%, ${light + 8}%)`);
      pg.addColorStop(1, `hsl(${hue - 10}, 65%, ${light - 10}%)`);
      ctx.fillStyle = pg;
      ctx.fill();

      // Petal edge
      ctx.strokeStyle = `hsla(${hue - 20}, 50%, ${light - 20}%, 0.3)`;
      ctx.lineWidth = 0.5;
      ctx.stroke();

      ctx.restore();
    }
  }

  // Center
  const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.22);
  cg.addColorStop(0, '#FFE0E8');
  cg.addColorStop(1, '#F5B0C0');
  ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, PI2);
  ctx.fillStyle = cg; ctx.fill();

  ctx.restore();
}

/* ── draw white acacia / mimosa ── */
function drawAcacia(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);

  // Branch structure
  const branches = [
    {angle: -0.5, len: r * 1.6},
    {angle: 0.1,  len: r * 1.9},
    {angle: 0.7,  len: r * 1.5},
  ];

  branches.forEach(br => {
    ctx.save();
    ctx.rotate(br.angle);

    // Main branch stem
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -br.len);
    ctx.strokeStyle = '#7A9A6A';
    ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.stroke();

    // Small leaves + fluffy flowers
    const clusterCount = 5;
    for (let c = 0; c < clusterCount; c++) {
      const t = (c + 1) / (clusterCount + 1);
      const sy = -br.len * t;
      const side = c % 2 === 0 ? 1 : -1;

      // Tiny sub-branch
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(side * r * 0.5, sy - r * 0.15);
      ctx.strokeStyle = '#8AAA7A'; ctx.lineWidth = 0.8;
      ctx.stroke();

      // Leaf
      ctx.beginPath();
      ctx.ellipse(side * r * 0.4, sy - r * 0.12, r * 0.18, r * 0.08, Math.PI * 0.1 * side, 0, PI2);
      ctx.fillStyle = '#AACA8A'; ctx.fill();

      // Fluffy pompom flowers
      for (let f = 0; f < 4; f++) {
        const fx = side * (r * 0.45 + f * r * 0.12);
        const fy = sy - r * 0.1 - f * r * 0.12;

        // Multi-petal pompom
        for (let p = 0; p < 8; p++) {
          const pa = (p / 8) * PI2;
          ctx.beginPath();
          ctx.arc(
            fx + Math.cos(pa) * r * 0.09,
            fy + Math.sin(pa) * r * 0.09,
            r * 0.07, 0, PI2
          );
          ctx.fillStyle = 'rgba(255,250,245,0.9)'; ctx.fill();
        }
        // Center
        ctx.beginPath(); ctx.arc(fx, fy, r * 0.06, 0, PI2);
        ctx.fillStyle = '#FFEEBB'; ctx.fill();
      }
    }

    ctx.restore();
  });

  ctx.restore();
}

/* ── confetti ── */
function startConfetti() {
  const c = document.getElementById('confetti-canvas');
  const ctx = c.getContext('2d');

  function resize() { c.width = window.innerWidth; c.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);

  const COLORS = ['#F5B8C4','#FFCCDD','#FFD6A5','#D4E8C2','#C2D8F0','#EED6FF','#FFEE99'];
  const SHAPES = ['rect','circle','ribbon'];

  const pieces = Array.from({length: 80}, () => ({
    x: rnd(0, window.innerWidth),
    y: rnd(-300, -10),
    vx: rnd(-1.5, 1.5),
    vy: rnd(1.5, 4.5),
    rotation: rnd(0, PI2),
    rotSpeed: rnd(-0.08, 0.08),
    w: rnd(7, 16), h: rnd(5, 10),
    color: COLORS[Math.floor(rnd(0, COLORS.length))],
    shape: SHAPES[Math.floor(rnd(0, SHAPES.length))],
    opacity: rnd(0.6, 1.0),
    alive: true,
  }));

  let finished = false;

  function draw() {
    ctx.clearRect(0, 0, c.width, c.height);
    let anyAlive = false;

    pieces.forEach(p => {
      if (!p.alive) return;
      p.x += p.vx; p.y += p.vy; p.rotation += p.rotSpeed;
      p.vy += 0.05; // gravity
      p.vx *= 0.999;
      if (p.y > c.height + 40) { p.alive = false; return; }
      anyAlive = true;

      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'rect') {
        ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      } else if (p.shape === 'circle') {
        ctx.beginPath(); ctx.arc(0, 0, p.w/2, 0, PI2); ctx.fill();
      } else {
        // ribbon
        ctx.beginPath();
        ctx.moveTo(-p.w/2, 0);
        ctx.quadraticCurveTo(0, -p.h, p.w/2, 0);
        ctx.quadraticCurveTo(0, p.h, -p.w/2, 0);
        ctx.fill();
      }
      ctx.restore();
    });

    if (anyAlive) requestAnimationFrame(draw);
    else finished = true;
  }

  draw();
}

/* ── floating bloom emojis ── */
function spawnBlooms() {
  const container = document.getElementById('bloom-particles');
  const blooms = ['🌸','🌹','🌺','✨','💗','🌷','🌼','🍃'];

  function spawnOne() {
    if (currentScreen !== 'card') return;
    const el = document.createElement('div');
    el.className = 'bloom';
    el.textContent = blooms[Math.floor(rnd(0, blooms.length))];
    el.style.cssText = `
      left: ${rnd(5, 95)}%;
      font-size: ${rnd(14, 28)}px;
      animation-duration: ${rnd(7, 18)}s;
      animation-delay: ${rnd(0, 3)}s;
    `;
    container.appendChild(el);
    setTimeout(() => el.remove(), 20000);
  }

  for (let i = 0; i < 12; i++) setTimeout(spawnOne, i * 300);
  setInterval(spawnOne, 1500);
}

/* ── replay ── */
document.getElementById('replay-btn').addEventListener('click', (e) => {
  e.preventDefault();
  pinBuffer = '';
  document.querySelectorAll('.dot').forEach(d => {
    d.classList.remove('filled', 'error');
  });
  showScreen('lock');
});

/* ── activate lock screen on load ── */
document.getElementById('screen-lock').classList.add('active');
