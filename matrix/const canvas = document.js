const canvas = document.getElementById('matrixCanvas');
const ctx = canvas.getContext('2d');

// Settings
let text = 'My Love';
let color = '#ff69b4';
let speed = 5;

// Resize canvas
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Setup
const fontSize = 18;
const columns = Math.floor(canvas.width / fontSize);
const drops = Array(columns).fill(0);

// Draw function
function draw() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = color;
  ctx.font = `${fontSize}px monospace`;

  for (let i = 0; i < drops.length; i++) {
    ctx.fillText(text, i * fontSize, drops[i] * fontSize);

    if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
      drops[i] = 0;
    }

    drops[i] += 1 + speed / 10;
  }
}

setInterval(draw, 50);

// Controls
document.getElementById('speed').addEventListener('input', (e) => {
  speed = parseInt(e.target.value);
});
document.getElementById('color').addEventListener('input', (e) => {
  color = e.target.value;
});
document.getElementById('text').addEventListener('input', (e) => {
  text = e.target.value || ' ';
});

window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});