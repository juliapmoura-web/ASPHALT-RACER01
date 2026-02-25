const canvas = document.getElementById('road');
const ctx = canvas.getContext('2d');
const menu = document.getElementById('menu');

canvas.width = 400;
canvas.height = 700;

const diffSettings = {
    easy:   { time: 60, speed: 5, spawnRate: 0.06, bonusTime: 8, gap: 850 },
    normal: { time: 45, speed: 8, spawnRate: 0.08, bonusTime: 6, gap: 650 },
    hard:   { time: 35, speed: 12, spawnRate: 0.12, bonusTime: 4, gap: 450 }
};

let currentDiff = 'easy', gameActive = false, distance = 0, speed = 0;
let timeLeft = 0, bonusVal = 0, coinsCollected = 0, nitroCharges = 0;
let nitroActive = false, enemies = [], lineOffset = 0, playerColor = "#00d2d3", lastSpawnTime = 0;
let animationId;

// Variáveis para controle de toque
let isTouching = false;
let touchStartX = 0;
let carStartX = 0;

const car = { x: 176, y: 550, w: 48, h: 90 };
const lanes = [70, 150, 230, 310];

// --- EVENTOS DE TOQUE (MOBILE) ---
canvas.addEventListener('touchstart', (e) => {
    if (!gameActive) return;
    isTouching = true;
    touchStartX = e.touches[0].clientX;
    carStartX = car.x;
    e.preventDefault(); 
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    if (!gameActive || !isTouching) return;
    let touchCurrentX = e.touches[0].clientX;
    let diffX = touchCurrentX - touchStartX;
    
    // Multiplicador 1.3 para o carro ser levemente mais rápido que o dedo
    let newX = carStartX + (diffX * 1.3);

    if (newX > 55 && newX < 295) car.x = newX;
    e.preventDefault();
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    if (!gameActive) return;
    let touchEndX = e.changedTouches[0].clientX;
    let totalDiff = Math.abs(touchEndX - touchStartX);

    // Se o dedo quase não se moveu, é um clique (Ativa Nitro)
    if (totalDiff < 10) {
        if (nitroCharges > 0 && !nitroActive) activateNitro();
    }
    isTouching = false;
    e.preventDefault();
}, { passive: false });

// Seleção de cores e dificuldade (mantidos)
document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
        document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        playerColor = dot.getAttribute('data-color');
    });
});

document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentDiff = btn.getAttribute('data-diff');
    });
});

// Teclado para PC
const keys = {};
window.addEventListener('keydown', e => { 
    keys[e.code] = true;
    if(e.code === 'Space' && nitroCharges > 0 && !nitroActive && gameActive) activateNitro();
});
window.addEventListener('keyup', e => keys[e.code] = false);

function activateNitro() {
    nitroCharges--; nitroActive = true; speed *= 2.2;
    document.getElementById('nitroCount').innerText = nitroCharges;
    setTimeout(() => { if(gameActive) { nitroActive = false; speed /= 2.2; } }, 2000);
}

function drawVehicle(x, y, color, isPlayer = false) {
    ctx.save();
    ctx.translate(x + 24, y + 45);
    ctx.shadowBlur = 15; ctx.shadowColor = color;
    let bodyGrad = ctx.createLinearGradient(-24, 0, 24, 0);
    bodyGrad.addColorStop(0, "#050505"); bodyGrad.addColorStop(0.5, "#222"); bodyGrad.addColorStop(1, "#050505");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath(); ctx.roundRect(-22, -43, 44, 86, 10); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(-16, -25, 32, 20);
    ctx.fillStyle = isPlayer ? "#ff0000" : color;
    ctx.fillRect(-18, 38, 10, 3); ctx.fillRect(8, 38, 10, 3);
    if(isPlayer && nitroActive) {
        ctx.fillStyle = "#00fbff"; ctx.fillRect(-10, 42, 20, 30 * Math.random());
    }
    ctx.restore();
}

function spawnObject() {
    const currentTime = Date.now();
    if (currentTime - lastSpawnTime < diffSettings[currentDiff].gap) return;
    let laneIndex = Math.floor(Math.random() * 4);
    let rand = Math.random();
    let type = 'enemy', color = `hsl(${Math.random() * 360}, 70%, 50%)`;
    if(rand > 0.94) { type = 'turbo'; color = '#00d2d3'; }
    else if(rand > 0.60) { type = 'coin'; color = '#f1c40f'; } 
    enemies.push({ x: lanes[laneIndex] - 24, y: -100, lane: laneIndex, type, color, s: speed * 0.6 });
    lastSpawnTime = currentTime;
}

function update() {
    if (!gameActive) return;

    ctx.fillStyle = '#010103'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#080810'; ctx.fillRect(50, 0, 300, canvas.height);

    ctx.setLineDash([35, 65]); ctx.lineDashOffset = -lineOffset;
    ctx.strokeStyle = "rgba(0, 210, 211, 0.15)";
    for(let i=1; i<4; i++) { ctx.beginPath(); ctx.moveTo(50 + (i*75), 0); ctx.lineTo(50 + (i*75), canvas.height); ctx.stroke(); }

    // Movimento Teclado (PC)
    if ((keys.ArrowLeft || keys.KeyA) && car.x > 55) car.x -= 8;
    if ((keys.ArrowRight || keys.KeyD) && car.x < 295) car.x += 8;

    drawVehicle(car.x, car.y, playerColor, true);

    lineOffset += speed;
    distance += speed / 40;
    if (!nitroActive) speed += 0.003;
    document.getElementById('dist').innerText = `${Math.floor(distance)}/1200m`;

    if (Math.random() < diffSettings[currentDiff].spawnRate) spawnObject();

    enemies.forEach((obj, i) => {
        obj.y += (obj.type === 'enemy') ? obj.s : speed;
        if (obj.type === 'enemy') {
            drawVehicle(obj.x, obj.y, obj.color);
        } else {
            ctx.save();
            ctx.shadowBlur = 20; ctx.shadowColor = obj.color; ctx.fillStyle = obj.color;
            ctx.beginPath(); ctx.arc(obj.x + 22, obj.y + 20, 15, 0, Math.PI*2); ctx.fill();
            ctx.restore();
        }

        if (car.x < obj.x + 40 && car.x + 45 > obj.x && car.y < obj.y + 80 && car.y + 85 > obj.y) {
            if (obj.type === 'coin') { 
                timeLeft += bonusVal; 
                coinsCollected++; 
                document.getElementById('liveCoins').innerText = coinsCollected;
                enemies.splice(i, 1); 
            }
            else if (obj.type === 'turbo') { nitroCharges++; document.getElementById('nitroCount').innerText = nitroCharges; enemies.splice(i, 1); }
            else if (!nitroActive) gameOver();
        }
        if (obj.y > 800) enemies.splice(i, 1);
    });

    if (distance >= 1200) winGame();
    animationId = requestAnimationFrame(update);
}

setInterval(() => { 
    if (gameActive && !nitroActive) { 
        timeLeft--; 
        document.getElementById('timer').innerText = timeLeft; 
        if (timeLeft <= 0) gameOver(); 
    } 
}, 1000);

function showFinalPanel(isWin) {
    gameActive = false;
    cancelAnimationFrame(animationId);
    const menuTitle = document.getElementById('menuTitle');
    menuTitle.innerText = isWin ? "VITÓRIA" : "DERROTA";
    menuTitle.style.color = isWin ? "#2ecc71" : "#ff4757";
    document.getElementById('resultMsg').innerText = isWin ? "MISSÃO CONCLUÍDA" : "FALHA NO MOTOR";
    document.getElementById('finalDist').innerText = Math.floor(distance);
    document.getElementById('finalCoins').innerText = coinsCollected;
    let rank = isWin ? "S" : (distance > 800 ? "A" : "B");
    document.getElementById('rankGrade').innerText = rank;
    document.getElementById('rankGrade').style.color = isWin ? "#f1c40f" : "#ff4757";
    document.getElementById('setup-section').style.display = 'none';
    document.getElementById('statsBoard').style.display = 'block';
    menu.style.display = 'flex';
    document.getElementById('startBtn').innerText = "JOGAR NOVAMENTE";
}

function gameOver() { showFinalPanel(false); }
function winGame() { showFinalPanel(true); }

document.getElementById('startBtn').addEventListener('click', () => {
    const config = diffSettings[currentDiff];
    gameActive = true;
    distance = 0;
    enemies = [];
    nitroCharges = 0;
    coinsCollected = 0;
    speed = config.speed;
    timeLeft = config.time;
    bonusVal = config.bonusTime;
    car.x = 176;
    document.getElementById('timer').innerText = timeLeft;
    document.getElementById('liveCoins').innerText = "0"; 
    document.getElementById('nitroCount').innerText = "0";
    document.getElementById('statsBoard').style.display = 'none';
    document.getElementById('setup-section').style.display = 'block';
    menu.style.display = 'none';
    update();
});