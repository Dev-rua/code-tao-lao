// ================================================
// FLOWER BLOOMING CLONE - MAIN JS
// ================================================

// State
let pinInput = '';
const CORRECT_PIN = '4826';
let currentScreen = 'lock';
let isPlaying = false;
let mapRevealed = false;
let mapScale = 1;
let petalsInterval = null;
let waveInterval = null;

// ================================================
// BOUQUET FLOWER DATA (from original site config)
// ================================================
const bouquetFlowers = [
  'pink_rose', 'pink_rose', 'pink_rose', 'pink_rose', 'pink_rose',
  'pink_rose', 'pink_rose', 'pink_rose', 'pink_rose',
  'white_acacia', 'white_acacia', 'white_acacia'
];

const bouquetSlots = [
  { dx: -1.73,  dy: -4.98,  s: 1.41,  rotation: 0,      flip: false, isHead: true },
  { dx: -18.71, dy: -9.34,  s: 1.44,  rotation: -28.40,  flip: false, isHead: true },
  { dx: 21.31,  dy: -18.87, s: 1.47,  rotation: 20.87,   flip: false, isHead: true },
  { dx: 19.00,  dy: -2.05,  s: 1.10,  rotation: -18.31,  flip: false, isHead: true },
  { dx: -33.34, dy: -27.16, s: 1.18,  rotation: -1.51,   flip: false, isHead: true },
  { dx: -1.19,  dy: -26.81, s: 1.54,  rotation: 0,       flip: true,  isHead: true },
  { dx: -3.33,  dy: -23.99, s: 0.82,  rotation: 0,       flip: false, isHead: false },
  { dx: -22.89, dy: -9.30,  s: 0.66,  rotation: 0,       flip: true,  isHead: false },
  { dx: 29.51,  dy: -4.65,  s: 0.74,  rotation: 15.00,   flip: false, isHead: false },
  { dx: 30.31,  dy: -18.57, s: 0.93,  rotation: 15.93,   flip: false, isHead: false },
  { dx: -27.17, dy: -13.55, s: 0.97,  rotation: -11.22,  flip: false, isHead: false },
  { dx: -29.63, dy: 10.72,  s: 0.95,  rotation: -26.60,  flip: false, isHead: false }
];

// Render order: back-to-front layering
const bouquetRenderOrder = [6, 0, 7, 10, 11, 4, 1, 9, 8, 2, 3, 5];

// Base flower image size (px) in the bouquet container
const FLOWER_BASE_SIZE = 80;

// PIN data for memory map
const mapPins = [
  {
    date: 'APRIL 12',
    title: 'Our first adventure together',
    location: 'Hoan Kiem, Hanoi',
    emoji: '🌸'
  },
  {
    date: 'MAY 02',
    title: 'That rainy afternoon in Paris',
    location: 'Paris, France',
    emoji: '🌹'
  },
  {
    date: 'JUNE 15',
    title: 'Tokyo at night',
    location: 'Shibuya, Tokyo',
    emoji: '🌺'
  }
];

// ================================================
// SCREEN TRANSITIONS
// ================================================
function goToScreen(screenId) {
  const screens = document.querySelectorAll('.screen');
  screens.forEach(s => {
    if (s.classList.contains('active')) {
      s.classList.remove('active');
      s.classList.add('slide-out-up');
      setTimeout(() => s.classList.remove('slide-out-up'), 900);
    }
  });

  setTimeout(() => {
    const next = document.getElementById('screen-' + screenId);
    if (!next) return;
    next.classList.add('active');
    currentScreen = screenId;

    if (screenId === 'intro') onIntroEnter();
    if (screenId === 'card') onCardEnter();
    if (screenId === 'details') onDetailsEnter();
  }, 200);
}

// ================================================
// SCREEN 1: LOCK SCREEN
// ================================================
document.addEventListener('DOMContentLoaded', () => {
  // Keypad clicks
  document.querySelectorAll('.key-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-val');
      if (val === null) return;
      handleKeyPress(val);
    });
  });

  document.getElementById('key-del').addEventListener('click', handleDelete);

  // Keyboard support
  document.addEventListener('keydown', e => {
    if (currentScreen !== 'lock') return;
    if (e.key >= '0' && e.key <= '9') handleKeyPress(e.key);
    if (e.key === 'Backspace') handleDelete();
  });

  // Start petals layer
  createPetalsLayer();

  // Animate floating elements with slight randomness
  randomizeFloaters();
});

function handleKeyPress(val) {
  if (pinInput.length >= 4) return;

  pinInput += val;
  updateDots();

  if (pinInput.length === 4) {
    setTimeout(checkPin, 200);
  }
}

function handleDelete() {
  if (pinInput.length === 0) return;
  pinInput = pinInput.slice(0, -1);
  updateDots();
  clearError();
}

function updateDots() {
  for (let i = 0; i < 4; i++) {
    const dot = document.getElementById('dot-' + i);
    if (i < pinInput.length) {
      dot.classList.add('filled');
      dot.classList.remove('error');
    } else {
      dot.classList.remove('filled', 'error');
    }
  }
}

function checkPin() {
  if (pinInput === CORRECT_PIN) {
    // Success! flash dots then unlock
    for (let i = 0; i < 4; i++) {
      document.getElementById('dot-' + i).style.background = '#66bb6a';
      document.getElementById('dot-' + i).style.borderColor = '#66bb6a';
    }
    setTimeout(() => {
      goToScreen('intro');
    }, 600);
  } else {
    showError();
    for (let i = 0; i < 4; i++) {
      document.getElementById('dot-' + i).classList.add('error');
    }
    setTimeout(() => {
      pinInput = '';
      updateDots();
      clearError();
    }, 1000);
  }
}

function showError() {
  document.getElementById('lock-error').classList.add('show');
}

function clearError() {
  document.getElementById('lock-error').classList.remove('show');
}

function randomizeFloaters() {
  document.querySelectorAll('.float-el').forEach(el => {
    const delay = Math.random() * 3;
    const duration = 3 + Math.random() * 3;
    el.style.animationDelay = delay + 's';
    el.style.animationDuration = duration + 's';
  });
}

// ================================================
// SCREEN 2: INTRO SCREEN
// ================================================
function onIntroEnter() {
  // Animate flowers sliding in from sides
  setTimeout(() => {
    document.querySelector('.intro-flowers-left').classList.add('entered');
    document.querySelector('.intro-flowers-right').classList.add('entered');
  }, 100);
}

function openEnvelope() {
  const wrap = document.getElementById('envelope-wrap');
  wrap.classList.add('opening');
  wrap.style.pointerEvents = 'none';

  setTimeout(() => {
    goToScreen('card');
  }, 700);
}

// ================================================
// SCREEN 3: CARD / INDIVIDUAL FLOWER BOUQUET
// ================================================
function onCardEnter() {
  renderBouquet();
  const overlay = document.getElementById('card-overlay');
  overlay.addEventListener('click', revealCard, { once: true });
}

// Render individual flower images into the bouquet container
function renderBouquet() {
  const container = document.getElementById('bouquet-container');
  container.innerHTML = '';

  // Scale factor to convert the slot dx/dy (which are in ~percentage-like units) to pixels
  const scaleFactor = 2.5;

  bouquetRenderOrder.forEach((slotIndex, renderIndex) => {
    const slot = bouquetSlots[slotIndex];
    const flowerType = bouquetFlowers[slotIndex];
    const imgSrc = flowerType === 'pink_rose' ? 'pink_rose.png' : 'white_acacia.png';

    const img = document.createElement('img');
    img.src = imgSrc;
    img.className = 'bouquet-flower';
    img.alt = flowerType.replace('_', ' ');
    img.draggable = false;

    // Set the flower size based on whether it's a head (large) or accent (smaller)
    const baseSize = slot.isHead ? FLOWER_BASE_SIZE : FLOWER_BASE_SIZE * 0.7;
    img.style.width = baseSize + 'px';
    img.style.height = baseSize + 'px';
    img.style.objectFit = 'contain';

    // CSS custom properties for animation
    img.style.setProperty('--dx', (slot.dx * scaleFactor) + 'px');
    img.style.setProperty('--dy', (slot.dy * scaleFactor) + 'px');
    img.style.setProperty('--s', slot.s);
    img.style.setProperty('--rot', slot.rotation + 'deg');
    img.style.setProperty('--float-delay', (renderIndex * 0.3) + 's');

    // Handle flipped flowers
    if (slot.flip) {
      // We need to include scaleX(-1) in the transform
      img.dataset.flip = 'true';
    }

    // Z-index based on render order
    img.style.zIndex = renderIndex;

    // Store renderIndex for staggered animation
    img.dataset.renderIndex = renderIndex;

    container.appendChild(img);
  });
}

function revealCard() {
  const overlay = document.getElementById('card-overlay');
  const label = document.getElementById('tap-reveal-label');

  label.classList.add('hidden');

  // Bloom each flower one by one with staggered timing
  const flowers = document.querySelectorAll('.bouquet-flower');
  const staggerDelay = 120; // ms between each flower

  flowers.forEach((flower, i) => {
    setTimeout(() => {
      flower.classList.add('bloom');

      // After bloom animation completes, switch to gentle floating
      flower.addEventListener('animationend', function handler() {
        flower.removeEventListener('animationend', handler);
        flower.classList.remove('bloom');
        flower.classList.add('bloomed');
      });
    }, i * staggerDelay);
  });

  // After all flowers have bloomed, create the burst and transition
  const totalBloomTime = flowers.length * staggerDelay + 800;

  setTimeout(() => {
    createFlowerBurst();
  }, totalBloomTime * 0.6);

  setTimeout(() => {
    overlay.classList.add('revealed');
    setTimeout(() => {
      goToScreen('details');
    }, 1200);
  }, totalBloomTime + 400);
}

function createFlowerBurst() {
  const emojis = ['🌸', '🌺', '🌹', '🌷', '💐', '✨', '🌼'];
  for (let i = 0; i < 25; i++) {
    const el = document.createElement('div');
    const angle = Math.random() * 360;
    const dist = 60 + Math.random() * 140;
    const rot = Math.random() * 720 - 360;

    el.style.setProperty('--x', Math.cos(angle * Math.PI / 180) * dist + 'px');
    el.style.setProperty('--y', Math.sin(angle * Math.PI / 180) * dist + 'px');
    el.style.setProperty('--rot', rot + 'deg');

    el.style.cssText += `
      position: fixed;
      left: 50%;
      top: 50%;
      font-size: ${16 + Math.random() * 28}px;
      pointer-events: none;
      z-index: 999;
      animation: burstOut ${0.8 + Math.random() * 0.6}s ease-out forwards;
    `;
    // Re-apply CSS variables after cssText override
    el.style.setProperty('--x', Math.cos(angle * Math.PI / 180) * dist + 'px');
    el.style.setProperty('--y', Math.sin(angle * Math.PI / 180) * dist + 'px');
    el.style.setProperty('--rot', rot + 'deg');

    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }

  // Inject burst keyframe once
  if (!document.getElementById('burst-style')) {
    const style = document.createElement('style');
    style.id = 'burst-style';
    style.textContent = `
      @keyframes burstOut {
        0%   { transform: translate(-50%, -50%) scale(0) rotate(0deg); opacity: 1; }
        50%  { transform: translate(calc(-50% + var(--x) * 0.7), calc(-50% + var(--y) * 0.7)) scale(1.3) rotate(calc(var(--rot) * 0.5)); opacity: 0.9; }
        100% { transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(0.6) rotate(var(--rot)); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
}

// ================================================
// SCREEN 4: DETAILS
// ================================================
function onDetailsEnter() {
  startPetalRain();

  // Animate bouquet in
  const bouquet = document.getElementById('bouquet-img');
  if (bouquet) {
    bouquet.style.opacity = '0';
    bouquet.style.transform = 'translateY(30px) scale(0.9)';
    setTimeout(() => {
      bouquet.style.transition = 'all 1s cubic-bezier(0.22, 1, 0.36, 1)';
      bouquet.style.opacity = '1';
      bouquet.style.transform = '';
    }, 200);
  }

  // Animate flower cards
  document.querySelectorAll('.flower-card').forEach((card, i) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    setTimeout(() => {
      card.style.transition = 'all 0.6s ease';
      card.style.opacity = '1';
      card.style.transform = '';
    }, 600 + i * 150);
  });

  // Map drag support
  initMapDrag();
}

function startPetalRain() {
  if (petalsInterval) return;
  const emojis = ['🌸', '🌺', '🌷', '🌼', '✿'];
  petalsInterval = setInterval(() => {
    if (currentScreen !== 'details') {
      clearInterval(petalsInterval);
      petalsInterval = null;
      return;
    }
    const el = document.createElement('div');
    el.className = 'petal';
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left = Math.random() * 100 + 'vw';
    el.style.fontSize = (12 + Math.random() * 16) + 'px';
    el.style.animationDuration = (5 + Math.random() * 6) + 's';
    el.style.animationDelay = '0s';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 12000);
  }, 1200);
}

// ================================================
// MAP
// ================================================
function revealMap() {
  const overlay = document.getElementById('map-tap-overlay');
  const pins = document.getElementById('map-pins');
  overlay.classList.add('hidden');
  pins.style.display = 'block';
  mapRevealed = true;

  // Animate pins appearing
  document.querySelectorAll('.map-pin').forEach((pin, i) => {
    pin.style.opacity = '0';
    pin.style.transform = 'translate(-50%, -50%) scale(0)';
    setTimeout(() => {
      pin.style.transition = 'all 0.5s cubic-bezier(0.22, 1, 0.36, 1)';
      pin.style.opacity = '1';
      pin.style.transform = 'translate(-50%, -50%) scale(1)';
    }, i * 200);
  });
}

function mapZoom(dir) {
  mapScale = Math.max(0.5, Math.min(2.5, mapScale + dir * 0.2));
  const bg = document.getElementById('map-bg');
  bg.style.transform = `scale(${mapScale})`;
}

function initMapDrag() {
  const wrap = document.getElementById('map-canvas-wrap');
  const bg = document.getElementById('map-bg');
  let isDragging = false;
  let startX, startY, originX = 0, originY = 0;

  wrap.addEventListener('mousedown', e => {
    isDragging = true;
    startX = e.clientX - originX;
    startY = e.clientY - originY;
  });

  document.addEventListener('mousemove', e => {
    if (!isDragging) return;
    originX = e.clientX - startX;
    originY = e.clientY - startY;
    bg.style.transform = `scale(${mapScale}) translate(${originX / mapScale}px, ${originY / mapScale}px)`;
  });

  document.addEventListener('mouseup', () => isDragging = false);

  // Touch support
  wrap.addEventListener('touchstart', e => {
    isDragging = true;
    startX = e.touches[0].clientX - originX;
    startY = e.touches[0].clientY - originY;
  }, { passive: true });

  wrap.addEventListener('touchmove', e => {
    if (!isDragging) return;
    originX = e.touches[0].clientX - startX;
    originY = e.touches[0].clientY - startY;
    bg.style.transform = `scale(${mapScale}) translate(${originX / mapScale}px, ${originY / mapScale}px)`;
  }, { passive: true });

  wrap.addEventListener('touchend', () => isDragging = false);
}

function openPin(index) {
  const pin = mapPins[index];
  document.getElementById('modal-date').textContent = pin.date;
  document.getElementById('modal-title').textContent = pin.title;
  document.getElementById('modal-location').textContent = '📍 ' + pin.location;
  document.getElementById('modal-photo').textContent = pin.emoji;
  document.getElementById('modal-photo').style.fontSize = '60px';
  document.getElementById('pin-modal').classList.add('show');
  document.getElementById('modal-backdrop').classList.add('show');
}

function closePin() {
  document.getElementById('pin-modal').classList.remove('show');
  document.getElementById('modal-backdrop').classList.remove('show');
}

// ================================================
// VOICE NOTE PLAYER (simulated)
// ================================================
function togglePlay() {
  const btn = document.getElementById('play-btn');
  isPlaying = !isPlaying;

  if (isPlaying) {
    btn.classList.add('playing');
    animateWave();
  } else {
    btn.classList.remove('playing');
    stopWave();
  }
}

function animateWave() {
  if (waveInterval) clearInterval(waveInterval);
  waveInterval = setInterval(() => {
    document.querySelectorAll('.wave-bar').forEach(bar => {
      const h = 5 + Math.random() * 22;
      bar.style.height = h + 'px';
      bar.style.background = Math.random() > 0.5 ? 'var(--green-dark)' : 'rgba(27,67,50,0.3)';
    });
  }, 150);
}

function stopWave() {
  if (waveInterval) clearInterval(waveInterval);
  waveInterval = null;
  document.querySelectorAll('.wave-bar').forEach((bar, i) => {
    const heights = [8, 16, 10, 20, 12, 18, 8, 14, 22, 10];
    bar.style.height = (heights[i] || 12) + 'px';
    bar.style.background = 'rgba(27,67,50,0.25)';
  });
}

// ================================================
// PETALS LAYER (global)
// ================================================
function createPetalsLayer() {
  const layer = document.createElement('div');
  layer.id = 'petals-layer';
  document.body.appendChild(layer);
}

// ================================================
// KEYBOARD SHORTCUT (DEV: press 'U' to skip to a screen)
// ================================================
document.addEventListener('keydown', e => {
  // Alt+1 = lock, Alt+2 = intro, Alt+3 = card, Alt+4 = details
  if (e.altKey) {
    if (e.key === '1') goToScreen('lock');
    if (e.key === '2') goToScreen('intro');
    if (e.key === '3') goToScreen('card');
    if (e.key === '4') goToScreen('details');
  }
});
