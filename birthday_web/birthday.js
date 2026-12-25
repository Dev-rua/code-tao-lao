const CONFETTI_COLORS = ["#ffcdd2", "#f8bbd0", "#ffe082", "#ffffff", "#ff80ab"];
const IMAGE_SOURCES = ["1.jpg", "2.jpg", "3.jpg", "4.jpg", "5.jpg", "6.jpg", "7.jpg"];
const CELEBRATION_DELAY_MS = 8000;

const candleBtn = document.getElementById("candleBtn");
const wishHint = document.getElementById("wishHint");
const replayBtn = document.getElementById("replayBtn");
const zoomOverlay = document.getElementById("zoomOverlay");
const zoomImage = document.getElementById("zoomImage");
const zoomCloseBtn = document.getElementById("zoomCloseBtn");

let isCandleLit = false;
let lastFocusedElement = null;

function createConfetti(originX = null, originY = null) {
  const confetti = document.createElement("div");
  confetti.className = "confetti";

  const size = Math.random() * 10 + 6;
  const duration = Math.random() * 2.5 + 3;

  confetti.style.width = `${size}px`;
  confetti.style.height = `${size}px`;
  confetti.style.backgroundColor = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
  confetti.style.left = originX !== null ? `${originX + (Math.random() * 120 - 60)}px` : `${Math.random() * 100}vw`;
  if (originY !== null) {
    confetti.style.top = `${originY}px`;
  }
  confetti.style.opacity = size < 9 ? "0.65" : "0.95";
  confetti.style.animationDuration = `${duration}s`;

  document.body.appendChild(confetti);
  setTimeout(() => confetti.remove(), duration * 1000);
}

function burstConfetti(x, y, count = 28) {
  for (let i = 0; i < count; i++) {
    createConfetti(x, y);
  }
}

function openZoomModal(src) {
  lastFocusedElement = document.activeElement;
  zoomImage.src = src;
  zoomOverlay.hidden = false;
  zoomCloseBtn.focus();
}

function closeZoomModal() {
  if (zoomOverlay.hidden) return;
  zoomOverlay.hidden = true;
  zoomImage.src = "";
  lastFocusedElement?.focus();
}

function createFallingPhoto() {
  if (!IMAGE_SOURCES.length) return;

  const src = IMAGE_SOURCES[Math.floor(Math.random() * IMAGE_SOURCES.length)];
  const photo = document.createElement("img");
  const size = Math.random() * 44 + 56;
  const duration = Math.random() * 4 + 6;

  photo.className = "falling-photo";
  photo.src = src;
  photo.alt = "Kỷ niệm sinh nhật";
  photo.style.left = `${Math.random() * 86 + 2}vw`;
  photo.style.width = `${size}px`;
  photo.style.height = `${size}px`;
  photo.style.animationDuration = `${duration}s`;

  // Xóa âm thầm nếu chưa có file ảnh thật trong thư mục
  photo.onerror = () => photo.remove();

  photo.addEventListener("click", (e) => {
    e.stopPropagation();
    openZoomModal(src);
  });

  document.body.appendChild(photo);
  setTimeout(() => photo.remove(), duration * 1000);
}

function blowOutCandle() {
  if (!isCandleLit) return;
  isCandleLit = false;

  candleBtn.classList.add("blown-out");
  candleBtn.setAttribute("aria-label", "Nến đã được thổi tắt");
  wishHint.textContent = "Điều ước đã được gửi đi! 🎉";

  const rect = candleBtn.getBoundingClientRect();
  burstConfetti(rect.left + rect.width / 2, rect.top, 36);
}

candleBtn.addEventListener("click", blowOutCandle);
replayBtn.addEventListener("click", () => window.location.reload());
zoomCloseBtn.addEventListener("click", closeZoomModal);
zoomOverlay.addEventListener("click", (e) => {
  if (e.target === zoomOverlay) closeZoomModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeZoomModal();
  }
});

setTimeout(() => {
  isCandleLit = true;
  setInterval(() => createConfetti(), 140);
  setInterval(createFallingPhoto, 700);
}, CELEBRATION_DELAY_MS);