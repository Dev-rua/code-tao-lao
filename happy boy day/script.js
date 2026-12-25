const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let particles = [];
// Danh sách các câu chúc giống trong video
const textList = [
    "HAPPY\nINTERNATIONAL MEN'S DAY !!!",
    "CHÚC MỪNG\nQUỐC TẾ ĐÀN ÔNG !!!",
    "CHÚC ANH\nLUÔN TƯƠI CƯỜI !!!",
    "VÔ TƯ\nMẠNH MẼ VÀ THÀNH CÔNG"
];

let textIndex = 0;
let particleSize = 3; // Kích thước hạt
let mouse = { x: null, y: null };

// Xử lý resize màn hình
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    init();
});

class Particle {
    constructor(x, y, color) {
        this.x = Math.random() * canvas.width; // Xuất phát ngẫu nhiên chiều ngang
        this.y = canvas.height + Math.random() * 100; // Xuất phát từ dưới đáy
        this.targetX = x; // Vị trí đích (chữ)
        this.targetY = y;
        this.color = color;
        this.size = particleSize;
        
        // Tốc độ di chuyển về đích
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2;
        
        // Trạng thái: true = đang tụ lại thành chữ, false = đang bay đi
        this.assembling = true;
        
        // Độ trễ ngẫu nhiên để các hạt không bay cùng lúc
        this.delay = Math.random() * 50; 
        this.timer = 0;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
    }

    update() {
        this.timer++;
        
        if (this.assembling) {
            // Logic tụ lại thành chữ
            if (this.timer < this.delay) return; // Chờ delay

            let dx = this.targetX - this.x;
            let dy = this.targetY - this.y;
            
            // Hiệu ứng "easing" để hạt bay mượt
            this.x += dx * 0.08;
            this.y += dy * 0.08;
        } else {
            // Logic nổ tung/bay đi
            this.x += this.vx * 5; // Tăng tốc độ bay đi
            this.y += this.vy * 5;
            this.size *= 0.96; // Nhỏ dần
        }
    }
}

function getTextCoordinates(text) {
    // Tạo một canvas ảo để vẽ chữ và lấy dữ liệu pixel
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d');
    offCanvas.width = canvas.width;
    offCanvas.height = canvas.height;

    offCtx.font = 'bold 50px Arial'; // Font chữ to, đậm
    offCtx.fillStyle = 'white';
    offCtx.textAlign = 'center';
    offCtx.textBaseline = 'middle';

    // Xử lý xuống dòng (nếu chuỗi có \n)
    const lines = text.split('\n');
    const lineHeight = 60;
    const startY = (canvas.height - (lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, index) => {
        offCtx.fillText(line, canvas.width / 2, startY + index * lineHeight);
    });

    const imageData = offCtx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const coordinates = [];

    // Quét pixel (bước nhảy 4 để giảm số lượng hạt, tránh lag)
    for (let y = 0; y < canvas.height; y += 5) {
        for (let x = 0; x < canvas.width; x += 5) {
            const index = (y * canvas.width + x) * 4;
            const alpha = data[index + 3];
            
            if (alpha > 128) { // Nếu pixel không trong suốt (là phần của chữ)
                // Tạo màu ngẫu nhiên (hoặc theo video là 7 sắc cầu vồng)
                const color = `hsl(${Math.random() * 360}, 100%, 50%)`;
                coordinates.push({ x, y, color });
            }
        }
    }
    return coordinates;
}

function init() {
    particles = [];
    const coordinates = getTextCoordinates(textList[textIndex]);
    
    coordinates.forEach(coord => {
        particles.push(new Particle(coord.x, coord.y, coord.color));
    });
}

function animate() {
    // Tạo hiệu ứng mờ đuôi (trail effect)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)'; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    particles.forEach(particle => {
        particle.update();
        particle.draw();
    });

    requestAnimationFrame(animate);
}

// Logic chuyển đổi chữ
function switchText() {
    // 1. Chờ hạt tụ lại (khoảng 3 giây đầu)
    setTimeout(() => {
        // 2. Cho hạt nổ tung
        particles.forEach(p => {
            p.assembling = false; 
            // Gán vận tốc ngẫu nhiên để bay tứ tung
            p.vx = (Math.random() - 0.5) * 10;
            p.vy = (Math.random() - 0.5) * 10;
        });

        // 3. Chờ bay đi hết rồi chuyển chữ mới
        setTimeout(() => {
            textIndex++;
            if (textIndex >= textList.length) textIndex = 0; // Quay lại đầu
            init(); // Tạo hạt cho chữ mới
            switchText(); // Gọi lại hàm đệ quy
        }, 1500); // Thời gian chờ hạt bay đi hết

    }, 3000); // Thời gian chữ hiển thị rõ
}

// Bắt đầu
init();
animate();
switchText();