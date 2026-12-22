const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startScreen = document.getElementById("startScreen");
const startButton = document.getElementById("startButton");
const scoreElement = document.getElementById("score");
const healthElement = document.getElementById("health");
const missionText = document.getElementById("missionText");
const mainMenu = document.getElementById("mainMenu");
const levelsMenu = document.getElementById("levelsMenu");
const settingsMenu = document.getElementById("settingsMenu");
const pauseMenu = document.getElementById("pauseMenu");
const exitMenu = document.getElementById("exitMenu");
const victoryScreen = document.getElementById("victoryScreen");
const level3VictoryScreen = document.getElementById("level3VictoryScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const levelGrid = document.getElementById("levelGrid");

const keys = new Set();
const player = {
  x: 80,
  y: 220,
  width: 54,
  height: 38,
  vx: 0,
  vy: 0,
  acceleration: 1250,
  maxSpeed: 210,
  friction: 8,
  facing: 1,
  wingPhase: 0
};
let crystals = [];
let rocks = [];
let movingObstacles = [];
let movingForestTrees = [];
let forestTraps = [];
let lavaPools = [];
let fireTraps = [];
let lavaPlatforms = [];
let fallingRocks = [];
let lairShadows = [];
let lairTraps = [];
let score = 0;
let health = 3;
let running = false;
let lastTime = 0;
let rockContactCooldown = 0;
let paused = false;
let selectedLevel = 1;
let levelObjective = 30;
let levelCompleted = false;
let collectedCrystals = 0;
const levelExit = { x: 742, y: 54, width: 46, height: 74 };
const caveDragon = {
  x: 640,
  y: 374,
  homeX: 640,
  homeY: 374,
  vx: 0,
  vy: 0,
  facing: -1,
  chaseDistance: 180,
  wakeDistance: 260,
  chasing: false,
  warning: false,
  attackTimer: 0,
  attacking: false,
  bossMode: false,
  attackCooldown: 0,
  fireCooldown: 0,
  attackPhase: 0,
  breathTimer: 0
};
const escapeTrails = [];
let musicEnabled = true;
let musicVolume = 0.35;
let effectsVolume = 0.55;
let audioContext = null;
let musicNodes = [];
let musicMaster = null;

const levels = [
  { name: "Crystal Hollow", objective: 60, crystals: 12, rocks: 4, health: 3 },
  { name: "Obsidian Pass", objective: 40, crystals: 8, rocks: 6, health: 3 },
  { name: "Spiked Depths", objective: 50, crystals: 10, rocks: 7, health: 3 },
  { name: "Ashen Gallery", objective: 60, crystals: 12, rocks: 9, health: 3 },
  { name: "Dragon's Heart", objective: 140, crystals: 14, rocks: 12, health: 3 }
];

function loadSavedProgress() {
  let stored = { unlocked: 1, completed: [] };
  try {
    stored = JSON.parse(localStorage.getItem("dragonCaveProgress") || '{"unlocked":1,"completed":[]}');
  } catch (_) {
    stored = { unlocked: 1, completed: [] };
  }

  const completed = Array.isArray(stored.completed)
    ? [...new Set(stored.completed)]
      .map((level) => Number(level))
      .filter((level) => Number.isInteger(level) && level >= 1 && level <= 5)
      .sort((a, b) => a - b)
    : [];

  let unlocked = 1;
  for (let level = 1; level < 5; level += 1) {
    if (!completed.includes(level)) break;
    unlocked = level + 1;
  }

  return { unlocked, completed };
}

function saveProgress() {
  localStorage.setItem("dragonCaveProgress", JSON.stringify(savedProgress));
}

const savedProgress = loadSavedProgress();
saveProgress();

let fixedObstacles = [
  { type: "boulder", x: 270, y: 185, radius: 34 },
  { type: "boulder", x: 480, y: 285, radius: 28 },
  { type: "spikes", x: 210, y: 388, width: 86, height: 34 },
  { type: "spikes", x: 510, y: 105, width: 76, height: 30 }
];

const ambientMotes = [
  { x: 118, y: 155, radius: 1.2, phase: 0.2 },
  { x: 206, y: 386, radius: 1.5, phase: 1.4 },
  { x: 332, y: 118, radius: 1.1, phase: 2.7 },
  { x: 470, y: 328, radius: 1.4, phase: 0.8 },
  { x: 592, y: 182, radius: 1.1, phase: 3.2 },
  { x: 704, y: 402, radius: 1.6, phase: 2.0 },
  { x: 745, y: 92, radius: 1.2, phase: 4.1 }
];

function randomPoint(margin = 40) {
  return {
    x: margin + Math.random() * (canvas.width - margin * 2),
    y: margin + Math.random() * (canvas.height - margin * 2)
  };
}

function createLevelCrystals() {
  const count = levels[selectedLevel - 1].crystals;
  if (selectedLevel === 1) {
    return [
      { x: 135, y: 145, size: 13 },
      { x: 205, y: 310, size: 13 },
      { x: 310, y: 125, size: 13 },
      { x: 385, y: 252, size: 13 },
      { x: 445, y: 410, size: 13 },
      { x: 548, y: 175, size: 13 },
      { x: 575, y: 340, size: 13 },
      { x: 690, y: 125, size: 13 },
      { x: 728, y: 275, size: 13 },
      { x: 655, y: 455, size: 13 },
      { x: 115, y: 430, size: 13 },
      { x: 505, y: 215, size: 13 }
    ];
  }
  if (selectedLevel === 2) {
    return [
      { x: 115, y: 170, size: 14, hidden: false },
      { x: 220, y: 105, size: 14, hidden: false },
      { x: 340, y: 175, size: 14, hidden: true },
      { x: 430, y: 105, size: 14, hidden: true },
      { x: 560, y: 155, size: 14, hidden: false },
      { x: 710, y: 190, size: 14, hidden: true },
      { x: 670, y: 410, size: 14, hidden: false },
      { x: 510, y: 435, size: 14, hidden: true }
    ];
  }
  if (selectedLevel === 3) {
    return [
      { x: 125, y: 135, size: 14, hidden: false },
      { x: 235, y: 220, size: 14, hidden: true },
      { x: 330, y: 115, size: 14, hidden: false },
      { x: 420, y: 260, size: 14, hidden: true },
      { x: 515, y: 150, size: 14, hidden: false },
      { x: 615, y: 225, size: 14, hidden: true },
      { x: 710, y: 125, size: 14, hidden: false },
      { x: 680, y: 390, size: 14, hidden: true },
      { x: 470, y: 420, size: 14, hidden: false },
      { x: 175, y: 430, size: 14, hidden: false }
    ];
  }
  if (selectedLevel === 4) {
    return [
      { x: 120, y: 150, size: 15 },
      { x: 220, y: 105, size: 15 },
      { x: 330, y: 210, size: 15 },
      { x: 410, y: 115, size: 15 },
      { x: 520, y: 180, size: 15 },
      { x: 620, y: 105, size: 15 },
      { x: 710, y: 220, size: 15 },
      { x: 680, y: 420, size: 15 },
      { x: 550, y: 390, size: 15 },
      { x: 420, y: 455, size: 15 },
      { x: 270, y: 390, size: 15 },
      { x: 150, y: 330, size: 15 }
    ];
  }
  if (selectedLevel === 5) {
    return [
      { x: 105, y: 145, size: 16, rare: true },
      { x: 210, y: 105, size: 16, rare: false },
      { x: 320, y: 185, size: 16, rare: true },
      { x: 420, y: 115, size: 16, rare: false },
      { x: 535, y: 165, size: 16, rare: true },
      { x: 650, y: 125, size: 16, rare: false },
      { x: 720, y: 250, size: 16, rare: true },
      { x: 690, y: 420, size: 16, rare: false },
      { x: 575, y: 455, size: 16, rare: true },
      { x: 455, y: 390, size: 16, rare: false },
      { x: 330, y: 455, size: 16, rare: true },
      { x: 205, y: 400, size: 16, rare: false },
      { x: 115, y: 300, size: 16, rare: true },
      { x: 405, y: 250, size: 16, rare: true }
    ];
  }
  return Array.from({ length: count }, () => ({ ...randomPoint(30), size: 13 }));
}

function resetGame() {
  player.x = 80;
  player.y = canvas.height / 2 - player.height / 2;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.wingPhase = 0;
  score = 0;
  collectedCrystals = 0;
  levelObjective = levels[selectedLevel - 1].objective;
  levelCompleted = false;
  health = levels[selectedLevel - 1].health;
  scoreElement.textContent = "0";
  healthElement.textContent = String(health);
  crystals = createLevelCrystals();
  if (selectedLevel === 2) {
    fixedObstacles = [
      { type: "boulder", x: 185, y: 265, radius: 38 },
      { type: "boulder", x: 365, y: 330, radius: 32 },
      { type: "boulder", x: 575, y: 245, radius: 36 },
      { type: "spikes", x: 280, y: 105, width: 92, height: 38 },
      { type: "spikes", x: 610, y: 355, width: 104, height: 38 },
      { type: "spikes", x: 455, y: 455, width: 82, height: 32 }
    ];
  } else if (selectedLevel === 3) {
    fixedObstacles = [
      { type: "boulder", x: 250, y: 175, radius: 32 },
      { type: "boulder", x: 420, y: 330, radius: 38 },
      { type: "boulder", x: 610, y: 170, radius: 34 },
      { type: "spikes", x: 155, y: 330, width: 96, height: 36 },
      { type: "spikes", x: 530, y: 105, width: 88, height: 34 },
      { type: "spikes", x: 360, y: 455, width: 112, height: 34 }
    ];
  } else if (selectedLevel === 4) {
    fixedObstacles = [
      { type: "boulder", x: 275, y: 170, radius: 36 },
      { type: "boulder", x: 470, y: 300, radius: 42 },
      { type: "boulder", x: 650, y: 150, radius: 34 },
      { type: "spikes", x: 150, y: 420, width: 100, height: 38 },
      { type: "spikes", x: 520, y: 430, width: 112, height: 38 }
    ];
  } else if (selectedLevel === 5) {
    fixedObstacles = [
      { type: "boulder", x: 210, y: 180, radius: 40 },
      { type: "boulder", x: 390, y: 325, radius: 44 },
      { type: "boulder", x: 610, y: 190, radius: 38 },
      { type: "boulder", x: 700, y: 360, radius: 32 },
      { type: "spikes", x: 125, y: 350, width: 108, height: 40 },
      { type: "spikes", x: 470, y: 105, width: 100, height: 38 },
      { type: "spikes", x: 330, y: 455, width: 118, height: 36 }
    ];
  } else {
    fixedObstacles = [
      { type: "boulder", x: 270, y: 185, radius: 34 },
      { type: "boulder", x: 480, y: 285, radius: 28 },
      { type: "spikes", x: 210, y: 388, width: 86, height: 34 },
      { type: "spikes", x: 510, y: 105, width: 76, height: 30 }
    ];
  }
  rocks = Array.from({ length: levels[selectedLevel - 1].rocks }, (_, index) => ({
    ...randomPoint(60),
    radius: 21 + (index % 4) * 3
  }));
  movingObstacles = selectedLevel === 2
    ? [
        { type: "saw", axis: "x", baseX: 295, baseY: 220, range: 72, speed: 1.05, radius: 18, phase: 0 },
        { type: "saw", axis: "y", baseX: 520, baseY: 310, range: 64, speed: 0.82, radius: 17, phase: 1.4 },
        { type: "boulder", axis: "x", baseX: 410, baseY: 385, range: 92, speed: 0.68, radius: 24, phase: 2.1 }
      ]
    : selectedLevel === 3
      ? [
          { type: "saw", axis: "x", baseX: 270, baseY: 275, range: 88, speed: 1.18, radius: 16, phase: 0.4 },
          { type: "boulder", axis: "y", baseX: 510, baseY: 250, range: 70, speed: 0.92, radius: 22, phase: 1.8 },
          { type: "saw", axis: "x", baseX: 580, baseY: 420, range: 82, speed: 1.28, radius: 15, phase: 2.6 }
        ]
      : selectedLevel === 4
        ? [
            { type: "saw", axis: "x", baseX: 330, baseY: 280, range: 105, speed: 1.32, radius: 19, phase: 0.2 },
            { type: "boulder", axis: "y", baseX: 540, baseY: 330, range: 82, speed: 0.98, radius: 25, phase: 1.5 },
            { type: "saw", axis: "x", baseX: 650, baseY: 410, range: 72, speed: 1.48, radius: 17, phase: 2.4 }
          ]
        : selectedLevel === 5
          ? [
              { type: "saw", axis: "x", baseX: 300, baseY: 260, range: 110, speed: 1.5, radius: 20, phase: 0.1 },
              { type: "boulder", axis: "y", baseX: 520, baseY: 330, range: 92, speed: 1.12, radius: 28, phase: 1.3 },
              { type: "saw", axis: "x", baseX: 620, baseY: 410, range: 88, speed: 1.65, radius: 18, phase: 2.1 }
            ]
          : [];
  movingForestTrees = selectedLevel === 3
    ? [
        { axis: "x", baseX: 300, baseY: 92, range: 55, speed: 0.42, radius: 24, phase: 0.2 },
        { axis: "y", baseX: 545, baseY: 365, range: 48, speed: 0.38, radius: 26, phase: 1.6 }
      ]
    : [];
  forestTraps = selectedLevel === 3
    ? [
        { x: 205, y: 300, width: 64, height: 30, cooldown: 0 },
        { x: 390, y: 390, width: 72, height: 30, cooldown: 0 },
        { x: 650, y: 290, width: 58, height: 28, cooldown: 0 }
      ]
    : [];
  lavaPools = selectedLevel === 4
    ? [
        { x: 205, y: 250, width: 150, height: 42, phase: 0.2 },
        { x: 385, y: 205, width: 120, height: 36, phase: 1.1 },
        { x: 580, y: 315, width: 160, height: 46, phase: 2.3 }
      ]
    : [];
  fireTraps = selectedLevel === 4
    ? [
        { x: 180, y: 365, width: 72, height: 34, phase: 0.4 },
        { x: 420, y: 385, width: 74, height: 34, phase: 1.7 },
        { x: 700, y: 345, width: 68, height: 32, phase: 2.8 }
      ]
    : [];
  lavaPlatforms = selectedLevel === 4
    ? [
        { axis: "x", baseX: 355, baseY: 330, range: 55, speed: 0.55, width: 96, height: 18, phase: 0.3 },
        { axis: "y", baseX: 610, baseY: 230, range: 42, speed: 0.48, width: 88, height: 18, phase: 1.2 }
      ]
    : [];
  fallingRocks = selectedLevel === 4
    ? [
        { x: 265, phase: 0.0, radius: 17 },
        { x: 490, phase: 1.4, radius: 20 },
        { x: 685, phase: 2.7, radius: 16 }
      ]
    : selectedLevel === 5
      ? [
          { x: 180, phase: 0.2, radius: 20 },
          { x: 360, phase: 1.1, radius: 22 },
          { x: 560, phase: 2.0, radius: 19 },
          { x: 720, phase: 2.8, radius: 21 }
        ]
      : [];
  lairTraps = selectedLevel === 5
      ? [
          { x: 170, y: 250, width: 82, height: 34, phase: 0.3 },
          { x: 420, y: 180, width: 72, height: 32, phase: 1.4 },
          { x: 580, y: 390, width: 96, height: 36, phase: 2.2 }
        ]
      : [];
  rockContactCooldown = 0;
  caveDragon.x = caveDragon.homeX;
  caveDragon.y = caveDragon.homeY;
  caveDragon.vx = 0;
  caveDragon.vy = 0;
  caveDragon.facing = -1;
  caveDragon.chasing = false;
  caveDragon.warning = false;
  caveDragon.attacking = false;
  caveDragon.warning = false;
  caveDragon.attackTimer = 0;
  caveDragon.bossMode = selectedLevel === 3 || selectedLevel === 4 || selectedLevel === 5;
  caveDragon.attackCooldown = 0;
  caveDragon.fireCooldown = 0;
  caveDragon.attackPhase = 0;
  caveDragon.breathTimer = 0;
  escapeTrails.length = 0;
  updateMissionText();
}

function ensureAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === "suspended") audioContext.resume();
}

function playTone(frequency, duration, type = "sine", volume = 0.12, delay = 0) {
  if (!audioContext || effectsVolume <= 0) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime + delay);
  gain.gain.setValueAtTime(volume * effectsVolume, audioContext.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + delay + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(audioContext.currentTime + delay);
  oscillator.stop(audioContext.currentTime + delay + duration);
}

function playCollectSound() {
  playTone(660, 0.12, "sine", 0.18);
  playTone(880, 0.18, "triangle", 0.12, 0.08);
}

function playDamageSound() {
  playTone(110, 0.28, "sawtooth", 0.16);
}

function startMusic() {
  ensureAudio();
  if (!musicEnabled || musicNodes.length) return;
  musicMaster = audioContext.createGain();
  musicMaster.gain.value = musicVolume * 0.12;
  musicMaster.connect(audioContext.destination);

  [110, 164.81, 220].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = index === 0 ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.value = index === 0 ? 0.5 : 0.16;
    oscillator.connect(gain);
    gain.connect(musicMaster);
    oscillator.start();
    musicNodes.push(oscillator, gain);
  });
  musicNodes.push(musicMaster);
}

function stopMusic() {
  musicNodes.forEach((node) => {
    if (typeof node.stop === "function") node.stop();
  });
  musicNodes = [];
}

function drawCave() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  if (selectedLevel === 5) {
    gradient.addColorStop(0, "#05040a");
    gradient.addColorStop(0.18, "#100816");
    gradient.addColorStop(0.58, "#24102f");
    gradient.addColorStop(1, "#07050a");
  } else if (selectedLevel === 4) {
    gradient.addColorStop(0, "#160907");
    gradient.addColorStop(0.18, "#30110b");
    gradient.addColorStop(0.58, "#4a1910");
    gradient.addColorStop(1, "#160807");
  } else if (selectedLevel === 3) {
    gradient.addColorStop(0, "#050c0a");
    gradient.addColorStop(0.18, "#0c1a13");
    gradient.addColorStop(0.58, "#183124");
    gradient.addColorStop(1, "#07100c");
  } else if (selectedLevel === 2) {
    gradient.addColorStop(0, "#071216");
    gradient.addColorStop(0.18, "#10252a");
    gradient.addColorStop(0.58, "#17343a");
    gradient.addColorStop(1, "#071015");
  } else {
    gradient.addColorStop(0, "#090810");
    gradient.addColorStop(0.18, "#191220");
    gradient.addColorStop(0.58, "#211729");
    gradient.addColorStop(1, "#0d0a10");
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (selectedLevel === 5) {
    ctx.save();
    const lairGlow = ctx.createRadialGradient(400, 260, 20, 400, 260, 330);
    lairGlow.addColorStop(0, "rgba(128, 67, 170, 0.24)");
    lairGlow.addColorStop(0.55, "rgba(70, 34, 94, 0.12)");
    lairGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lairGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(147, 87, 181, 0.28)";
    ctx.lineWidth = 4;
    for (let x = 70; x < canvas.width; x += 150) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x - 50, 90, x + 40, 150, x - 20, 230);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(4, 3, 7, 0.62)";
    [[55, 370, 70], [175, 310, 48], [340, 400, 64], [625, 330, 72], [745, 380, 58]]
      .forEach(([x, y, height]) => {
        ctx.beginPath();
        ctx.moveTo(x - 24, y);
        ctx.quadraticCurveTo(x - 32, y - height, x, y - height - 30);
        ctx.quadraticCurveTo(x + 34, y - height, x + 24, y);
        ctx.closePath();
        ctx.fill();
      });
    ctx.restore();
  }

  const cavernGlow = ctx.createRadialGradient(400, 250, 20, 400, 250, 360);
  cavernGlow.addColorStop(0, "rgba(145, 91, 151, 0.24)");
  cavernGlow.addColorStop(0.48, "rgba(88, 54, 103, 0.12)");
  cavernGlow.addColorStop(0.75, "rgba(30, 20, 38, 0.08)");
  cavernGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = cavernGlow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (selectedLevel === 3) {
    ctx.save();
    const trunks = [
      [30, 390, 36], [105, 330, 28], [180, 410, 42], [330, 280, 30],
      [455, 360, 38], [555, 310, 31], [655, 390, 44], [760, 330, 34]
    ];
    trunks.forEach(([x, heightTop, width]) => {
      const trunkGradient = ctx.createLinearGradient(x - width, 0, x + width, 0);
      trunkGradient.addColorStop(0, "#071009");
      trunkGradient.addColorStop(0.5, "#18301f");
      trunkGradient.addColorStop(1, "#050a07");
      ctx.fillStyle = trunkGradient;
      ctx.beginPath();
      ctx.moveTo(x - width * 0.45, canvas.height);
      ctx.quadraticCurveTo(x - width * 0.7, heightTop + 80, x - width * 0.28, heightTop);
      ctx.quadraticCurveTo(x, heightTop - 20, x + width * 0.32, heightTop);
      ctx.quadraticCurveTo(x + width * 0.68, heightTop + 90, x + width * 0.44, canvas.height);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(94, 130, 91, 0.18)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 4, canvas.height);
      ctx.quadraticCurveTo(x + 12, heightTop + 180, x - 2, heightTop);
      ctx.stroke();
    });

    ctx.strokeStyle = "rgba(55, 111, 71, 0.44)";
    ctx.lineWidth = 3;
    for (let x = 60; x < canvas.width; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x - 30, 55, x + 20, 95, x - 12, 150);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.fillStyle = "#050407";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 144);
  ctx.bezierCurveTo(28, 118, 45, 76, 84, 98);
  ctx.bezierCurveTo(120, 118, 128, 75, 170, 66);
  ctx.bezierCurveTo(208, 58, 230, 126, 264, 93);
  ctx.bezierCurveTo(298, 62, 335, 118, 372, 68);
  ctx.bezierCurveTo(410, 20, 458, 126, 496, 82);
  ctx.bezierCurveTo(536, 38, 580, 118, 620, 72);
  ctx.bezierCurveTo(662, 30, 715, 108, 748, 68);
  ctx.bezierCurveTo(770, 42, 786, 52, 800, 82);
  ctx.lineTo(800, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#08060a";
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.lineTo(0, 458);
  ctx.bezierCurveTo(42, 438, 84, 470, 128, 446);
  ctx.bezierCurveTo(174, 422, 218, 472, 264, 450);
  ctx.bezierCurveTo(318, 424, 360, 478, 416, 444);
  ctx.bezierCurveTo(468, 412, 524, 468, 578, 442);
  ctx.bezierCurveTo(632, 416, 680, 474, 732, 438);
  ctx.bezierCurveTo(764, 416, 786, 432, 800, 448);
  ctx.lineTo(800, 500);
  ctx.closePath();
  ctx.fill();

  const stalactites = [
    [38, 112, 18], [94, 92, 28], [180, 118, 21], [252, 96, 34],
    [365, 108, 24], [438, 88, 38], [548, 116, 20], [632, 104, 31],
    [710, 126, 22], [770, 94, 29]
  ];
  stalactites.forEach(([x, tipY, width]) => {
    const rockGradient = ctx.createLinearGradient(x - width, 0, x + width, 0);
    rockGradient.addColorStop(0, "#14101a");
    rockGradient.addColorStop(0.55, "#2a2231");
    rockGradient.addColorStop(1, "#0c0a10");
    ctx.fillStyle = rockGradient;
    ctx.beginPath();
    ctx.moveTo(x - width, 0);
    ctx.lineTo(x + width, 0);
    ctx.lineTo(x + width * 0.35, tipY - 18);
    ctx.lineTo(x, tipY);
    ctx.lineTo(x - width * 0.38, tipY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(155, 128, 168, 0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  ctx.strokeStyle = "rgba(130, 104, 143, 0.11)";
  ctx.lineWidth = 1;
  [[82, 138, 110, 188], [314, 126, 292, 204], [622, 150, 650, 224],
   [162, 280, 145, 330], [520, 220, 548, 302], [718, 196, 700, 260],
   [390, 354, 418, 412], [76, 360, 98, 414]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo((x1 + x2) / 2, (y1 + y2) / 2 - 10);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  ctx.fillStyle = "rgba(221, 177, 93, 0.055)";
  for (let x = 20; x < canvas.width; x += 82) {
    ctx.beginPath();
    ctx.arc(x, 493, 28 + (x % 31), Math.PI, 0);
    ctx.fill();
  }

  const time = performance.now() * 0.001;
  ambientMotes.forEach((mote) => {
    const y = mote.y + Math.sin(time + mote.phase) * 5;
    ctx.fillStyle = "rgba(194, 164, 220, 0.42)";
    ctx.shadowColor = "#b98fd2";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(mote.x, y, mote.radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(139, 112, 153, 0.08)";
  ctx.lineWidth = 2;
  for (let x = 20; x < canvas.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 430);
    ctx.lineTo(x + 18, 398);
    ctx.lineTo(x + 7, 363);
    ctx.stroke();
  }
}

function drawSleepingDragon() {
  const x = caveDragon.x;
  const y = caveDragon.y;
  const breath = Math.sin(performance.now() * 0.0021) * 2.8;
  const tailCurl = Math.sin(performance.now() * 0.0013) * 4;
  const wingLift = Math.sin(performance.now() * 0.0015) * 1.4;

  ctx.save();
  ctx.translate(x, y);
  if (selectedLevel === 3) ctx.scale(1.18, 1.18);
  if (selectedLevel === 4) ctx.scale(1.28, 1.28);
  if (selectedLevel === 5) ctx.scale(1.38, 1.38);

  if (selectedLevel === 4) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.strokeStyle = "rgba(255, 105, 43, 0.58)";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#ff551e";
    ctx.shadowBlur = 18;
    for (let i = 0; i < 5; i += 1) {
      const flicker = Math.sin(performance.now() * 0.009 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(-55 + i * 22, 38);
      ctx.quadraticCurveTo(-48 + i * 20, 20 + flicker, -42 + i * 20, 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  if ((selectedLevel === 3 || selectedLevel === 4) && caveDragon.chasing) {
    ctx.save();
    ctx.strokeStyle = caveDragon.attackCooldown < 50 ? "rgba(255, 214, 92, 0.85)" : "rgba(255, 87, 61, 0.42)";
    ctx.lineWidth = caveDragon.attackCooldown < 50 ? 5 : 3;
    ctx.setLineDash(caveDragon.attackCooldown < 50 ? [8, 6] : []);
    ctx.beginPath();
    ctx.arc(0, 2, 118 + Math.sin(performance.now() * 0.01) * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (caveDragon.bossMode && caveDragon.attacking) {
    ctx.save();
    const flameTime = performance.now() * 0.012;
    const direction = caveDragon.facing === -1 ? 1 : -1;
    ctx.scale(direction, 1);
    ctx.translate(70, 18);
    const fireLength = selectedLevel === 4 ? 1.22 : 1;
    ctx.globalCompositeOperation = "screen";
    ctx.shadowColor = "#ff4d24";
    ctx.shadowBlur = 28;
    ctx.fillStyle = "rgba(255, 87, 31, 0.78)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(58 * fireLength, -34 - Math.sin(flameTime) * 12, 118 * fireLength, -18, 146 * fireLength, 8);
    ctx.bezierCurveTo(106 * fireLength, 38 + Math.sin(flameTime) * 10, 48 * fireLength, 34, 0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255, 214, 92, 0.92)";
    ctx.beginPath();
    ctx.moveTo(4, 3);
    ctx.bezierCurveTo(48, -16, 82, -6, 108, 7);
    ctx.bezierCurveTo(76, 20, 38, 22, 4, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (caveDragon.warning) {
    ctx.save();
    ctx.globalAlpha = 0.24 + Math.sin(performance.now() * 0.008) * 0.08;
    ctx.strokeStyle = "#eeb75e";
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 12]);
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "rgba(126, 88, 38, 0.82)";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";
    ctx.fillText("WARNING - DRAGON WAKING", canvas.width / 2, 32);
    ctx.restore();
  }

  if (caveDragon.chasing) {
    ctx.strokeStyle = "rgba(255, 87, 61, 0.38)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 118 + Math.sin(performance.now() * 0.006) * 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (caveDragon.attacking) {
    ctx.save();
    ctx.translate(80, 20);
    ctx.scale(caveDragon.facing === 1 ? -1 : 1, 1);
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = "#ff9a3d";
    ctx.shadowColor = "#ff4f2d";
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(48, -28 - Math.sin(performance.now() * 0.03) * 12, 96, 6);
    ctx.quadraticCurveTo(44, 30, 0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff1a1";
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.quadraticCurveTo(38, -10, 70, 5);
    ctx.quadraticCurveTo(34, 16, 6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.beginPath();
  ctx.ellipse(-2, 52, 116, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = "rgba(226, 87, 47, 0.34)";
  ctx.shadowBlur = 18;

  const wingGradient = ctx.createLinearGradient(-118, -20, -40, 38);
  wingGradient.addColorStop(0, "#1b1930");
  wingGradient.addColorStop(0.45, "#55304a");
  wingGradient.addColorStop(1, "#b44e43");
  ctx.fillStyle = wingGradient;
  ctx.beginPath();
  ctx.moveTo(-44, 18);
  ctx.quadraticCurveTo(-94, -24 - wingLift, -136, -52 - wingLift);
  ctx.lineTo(-124, 4);
  ctx.lineTo(-108, 26);
  ctx.quadraticCurveTo(-78, 20, -44, 34);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#aa5d55";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-45, 24);
  ctx.lineTo(-130, -48 - wingLift);
  ctx.moveTo(-55, 25);
  ctx.lineTo(-118, 4);
  ctx.moveTo(-70, 23);
  ctx.lineTo(-108, 26);
  ctx.stroke();

  ctx.shadowBlur = 8;
  const bodyGradient = ctx.createLinearGradient(-70, -20, 80, 48);
  bodyGradient.addColorStop(0, "#7f2f32");
  bodyGradient.addColorStop(0.38, "#b64b3c");
  bodyGradient.addColorStop(0.72, "#70292f");
  bodyGradient.addColorStop(1, "#371820");
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.moveTo(-86, 38);
  ctx.bezierCurveTo(-94, 2 - breath, -55, -38 - breath, 3, -31 - breath);
  ctx.bezierCurveTo(58, -25 - breath, 94, 5, 80, 38);
  ctx.quadraticCurveTo(17, 58, -86, 38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#8e3434";
  ctx.beginPath();
  ctx.moveTo(-70, 16);
  ctx.quadraticCurveTo(-30, 44, 27, 40);
  ctx.quadraticCurveTo(61, 38, 76, 24);
  ctx.quadraticCurveTo(28, 47, -70, 16);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(238, 154, 95, 0.5)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-54 + i * 14, 25 - Math.abs(i - 3) * 2);
    ctx.quadraticCurveTo(-48 + i * 14, 36 + breath * 0.25, -38 + i * 14, 43);
    ctx.stroke();
  }

  ctx.fillStyle = "#61222a";
  ctx.beginPath();
  ctx.moveTo(-82, 35);
  ctx.bezierCurveTo(-116, 38, -135, 24 + tailCurl, -150, 43);
  ctx.bezierCurveTo(-126, 58, -92, 55, -58, 43);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#c76650";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-84, 38);
  ctx.bezierCurveTo(-112, 41, -130, 31 + tailCurl, -146, 42);
  ctx.stroke();

  ctx.fillStyle = "#8d3433";
  ctx.beginPath();
  ctx.moveTo(-151, 38);
  ctx.lineTo(-166, 27 + tailCurl);
  ctx.lineTo(-156, 48);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#b54d3e";
  ctx.beginPath();
  ctx.moveTo(-8, -8 - breath);
  ctx.quadraticCurveTo(12, -28 - breath, 42, -14 - breath);
  ctx.quadraticCurveTo(70, -2 - breath, 74, 24);
  ctx.quadraticCurveTo(48, 40, 25, 19);
  ctx.quadraticCurveTo(8, 4 - breath, -8, -8 - breath);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#d06b4d";
  ctx.beginPath();
  ctx.moveTo(50, -12 - breath);
  ctx.lineTo(68, -25 - breath);
  ctx.lineTo(72, 2 - breath);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#6e2928";
  ctx.beginPath();
  ctx.moveTo(66, 26);
  ctx.quadraticCurveTo(94, 13, 104, 33);
  ctx.quadraticCurveTo(80, 38, 66, 32);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#7a2422";
  ctx.beginPath();
  ctx.moveTo(4, 8 - breath);
  ctx.lineTo(17, -15 - breath);
  ctx.lineTo(31, 10 - breath);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#32191b";
  ctx.beginPath();
  ctx.ellipse(61, 13 - breath, 9, 4, 0, 0, Math.PI);
  ctx.fill();

  if (caveDragon.chasing) {
    ctx.fillStyle = "#ff8a55";
    ctx.shadowColor = "#ff5a35";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.ellipse(61, 13 - breath, 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "#f1bb72";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(71, 23);
  ctx.quadraticCurveTo(76, 27, 81, 21);
  ctx.stroke();

  if (!caveDragon.chasing) {
    ctx.strokeStyle = "rgba(194, 222, 226, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.fillStyle = "rgba(194, 222, 226, 0.7)";
    ctx.font = "bold 15px Georgia";
    ctx.fillText("Z", 87, -22 - breath);
    ctx.font = "bold 11px Georgia";
    ctx.fillText("z", 101, -33 - breath);
  }

  ctx.restore();
}

function drawCrystal(crystal) {
  if (crystal.hidden && !crystal.discovered) {
    const dx = player.x + player.width / 2 - crystal.x;
    const dy = player.y + player.height / 2 - crystal.y;
    if (Math.hypot(dx, dy) > 92) return;
  }
  ctx.save();
  ctx.translate(crystal.x, crystal.y);
  if (selectedLevel === 5 && crystal.rare) {
    ctx.save();
    ctx.rotate(performance.now() * 0.001);
    ctx.strokeStyle = "rgba(206, 156, 255, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, crystal.size * 1.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const pulse = 18 + Math.sin(performance.now() * 0.004 + crystal.x) * 4;
  ctx.shadowColor = "#65edff";
  ctx.shadowBlur = pulse;

  ctx.fillStyle = "rgba(90, 218, 241, 0.12)";
  ctx.beginPath();
  ctx.arc(0, 0, crystal.size * 2.2, 0, Math.PI * 2);
  ctx.fill();

  const crystalGradient = ctx.createLinearGradient(-9, -14, 9, 14);
  crystalGradient.addColorStop(0, "#eaffff");
  crystalGradient.addColorStop(0.22, "#a5eff6");
  crystalGradient.addColorStop(0.48, "#54bcd2");
  crystalGradient.addColorStop(0.75, "#2a7d9d");
  crystalGradient.addColorStop(1, "#173e62");
  ctx.fillStyle = crystalGradient;
  ctx.strokeStyle = "#baf8ff";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -crystal.size);
  ctx.lineTo(crystal.size * 0.7, 0);
  ctx.lineTo(0, crystal.size);
  ctx.lineTo(-crystal.size * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.beginPath();
  ctx.moveTo(-1, -crystal.size + 3);
  ctx.lineTo(crystal.size * 0.25, -1);
  ctx.lineTo(-1, crystal.size * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(rock) {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 8;
  const rockGradient = ctx.createRadialGradient(
    rock.x - rock.radius * 0.35,
    rock.y - rock.radius * 0.4,
    2,
    rock.x,
    rock.y,
    rock.radius
  );
  rockGradient.addColorStop(0, "#777181");
  rockGradient.addColorStop(0.45, "#514b58");
  rockGradient.addColorStop(1, "#29252f");
  ctx.fillStyle = rockGradient;
  ctx.strokeStyle = "#918796";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rock.x - rock.radius, rock.y + rock.radius * 0.4);
  ctx.lineTo(rock.x - rock.radius * 0.5, rock.y - rock.radius);
  ctx.lineTo(rock.x + rock.radius * 0.55, rock.y - rock.radius * 0.7);
  ctx.lineTo(rock.x + rock.radius, rock.y + rock.radius * 0.25);
  ctx.lineTo(rock.x + rock.radius * 0.4, rock.y + rock.radius);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = "rgba(177, 168, 184, 0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rock.x - rock.radius * 0.45, rock.y - rock.radius * 0.72);
  ctx.lineTo(rock.x, rock.y - rock.radius * 0.15);
  ctx.lineTo(rock.x + rock.radius * 0.38, rock.y - rock.radius * 0.48);
  ctx.stroke();
}

function drawExit() {
  if (selectedLevel !== 1 && selectedLevel !== 3 && selectedLevel !== 4 && selectedLevel !== 5) return;
  const ready = crystals.length === 0;
  const pulse = 1 + Math.sin(performance.now() * 0.004) * 0.08;

  if (ready) {
    ctx.save();
    ctx.strokeStyle = "rgba(118, 232, 163, 0.42)";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.lineDashOffset = -performance.now() * 0.02;
    ctx.beginPath();
    ctx.moveTo(player.x + player.width / 2, player.y + player.height / 2);
    ctx.quadraticCurveTo(720, 250, levelExit.x + levelExit.width / 2, levelExit.y + levelExit.height / 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(levelExit.x + levelExit.width / 2, levelExit.y + levelExit.height / 2);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = ready ? "#85e7a1" : "#b88c54";
  ctx.shadowBlur = ready ? 24 : 10;

  ctx.fillStyle = "rgba(7, 8, 12, 0.92)";
  ctx.beginPath();
  ctx.moveTo(-20, 34);
  ctx.quadraticCurveTo(-22, -28, 0, -38);
  ctx.quadraticCurveTo(22, -28, 20, 34);
  ctx.closePath();
  ctx.fill();

  const portal = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
  portal.addColorStop(0, ready ? "#dffff0" : "#7a6248");
  portal.addColorStop(0.35, ready ? "#65c995" : "#4c4338");
  portal.addColorStop(1, ready ? "rgba(28, 92, 67, 0.2)" : "rgba(24, 20, 17, 0.2)");
  ctx.fillStyle = portal;
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 29, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ready ? "#9af5bb" : "#a99068";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-20, 34);
  ctx.quadraticCurveTo(-22, -28, 0, -38);
  ctx.quadraticCurveTo(22, -28, 20, 34);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = ready ? "#a9efbd" : "#d1bd94";
  ctx.font = "bold 11px Arial";
  ctx.textAlign = "center";
  ctx.fillText(ready ? "EXIT" : "LOCKED", levelExit.x + levelExit.width / 2, levelExit.y - 8);
  ctx.restore();
}

function getMovingObstaclePosition(obstacle, time = performance.now() * 0.001) {
  const offset = Math.sin(time * obstacle.speed + obstacle.phase) * obstacle.range;
  if (obstacle.axis === "y") {
    return { x: obstacle.baseX, y: obstacle.baseY + offset };
  }
  return { x: obstacle.baseX + offset, y: obstacle.baseY };
}

function getForestTreePosition(tree) {
  const time = performance.now() * 0.001;
  const offset = Math.sin(time * tree.speed + tree.phase) * tree.range;
  return tree.axis === "y"
    ? { x: tree.baseX, y: tree.baseY + offset }
    : { x: tree.baseX + offset, y: tree.baseY };
}

function drawForestTraps() {
  if (selectedLevel !== 3) return;
  forestTraps.forEach((trap) => {
    const active = Math.sin(performance.now() * 0.004 + trap.x) > 0.18;
    ctx.save();
    ctx.shadowColor = active ? "#8deca8" : "#3b5e48";
    ctx.shadowBlur = active ? 12 : 4;
    ctx.fillStyle = active ? "rgba(92, 174, 112, 0.34)" : "rgba(42, 72, 51, 0.26)";
    ctx.strokeStyle = active ? "#9fe6af" : "#587160";
    ctx.lineWidth = 2;
    ctx.fillRect(trap.x, trap.y, trap.width, trap.height);
    ctx.strokeRect(trap.x, trap.y, trap.width, trap.height);
    ctx.fillStyle = active ? "#c8ffd5" : "#6d9277";
    for (let x = trap.x + 8; x < trap.x + trap.width; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, trap.y + trap.height);
      ctx.lineTo(x + 7, trap.y + 4);
      ctx.lineTo(x + 14, trap.y + trap.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawLavaPools() {
  if (selectedLevel !== 4) return;
  lavaPools.forEach((pool) => {
    ctx.save();
    ctx.translate(pool.x, pool.y);
    const pulse = Math.sin(performance.now() * 0.003 + pool.phase);
    ctx.shadowColor = "#ff5a22";
    ctx.shadowBlur = 18;
    const lava = ctx.createLinearGradient(0, 0, pool.width, pool.height);
    lava.addColorStop(0, "#751909");
    lava.addColorStop(0.35, "#dc3f12");
    lava.addColorStop(0.65, "#ff7a1a");
    lava.addColorStop(1, "#7e1b09");
    ctx.fillStyle = lava;
    ctx.beginPath();
    ctx.moveTo(0, pool.height * 0.68);
    ctx.bezierCurveTo(pool.width * 0.12, pool.height * (0.15 + pulse * 0.04), pool.width * 0.27, pool.height * 0.92, pool.width * 0.43, pool.height * 0.48);
    ctx.bezierCurveTo(pool.width * 0.58, pool.height * 0.08, pool.width * 0.78, pool.height * 0.82, pool.width, pool.height * 0.42);
    ctx.lineTo(pool.width, pool.height);
    ctx.lineTo(0, pool.height);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 198, 78, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pool.width * 0.12, pool.height * 0.52);
    ctx.bezierCurveTo(pool.width * 0.35, pool.height * (0.2 + pulse * 0.06), pool.width * 0.62, pool.height * 0.8, pool.width * 0.88, pool.height * 0.45);
    ctx.stroke();
    ctx.restore();
  });
}

function getLavaPlatformPosition(platform) {
  const time = performance.now() * 0.001;
  const offset = Math.sin(time * platform.speed + platform.phase) * platform.range;
  return platform.axis === "y"
    ? { x: platform.baseX, y: platform.baseY + offset }
    : { x: platform.baseX + offset, y: platform.baseY };
}

function drawLairTraps() {
  if (selectedLevel !== 5) return;
  lairTraps.forEach((trap) => {
    const active = Math.sin(performance.now() * 0.0048 + trap.phase) > -0.05;
    ctx.save();
    ctx.translate(trap.x, trap.y);
    ctx.shadowColor = active ? "#ad72dc" : "#50305f";
    ctx.shadowBlur = active ? 18 : 5;
    ctx.fillStyle = active ? "rgba(123, 69, 153, 0.52)" : "rgba(54, 39, 67, 0.38)";
    ctx.strokeStyle = active ? "#cf9ae9" : "#72547e";
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, trap.width, trap.height);
    ctx.strokeRect(0, 0, trap.width, trap.height);
    ctx.fillStyle = active ? "#eed1ff" : "#80658d";
    for (let x = 8; x < trap.width; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x - 6, trap.height);
      ctx.lineTo(x + 2, 4);
      ctx.lineTo(x + 10, trap.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawLavaPlatforms() {
  if (selectedLevel !== 4) return;
  lavaPlatforms.forEach((platform) => {
    const position = getLavaPlatformPosition(platform);
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.shadowColor = "#ff8a38";
    ctx.shadowBlur = 12;
    const stone = ctx.createLinearGradient(0, 0, 0, platform.height);
    stone.addColorStop(0, "#9b5b3d");
    stone.addColorStop(0.45, "#4d342d");
    stone.addColorStop(1, "#261b1a");
    ctx.fillStyle = stone;
    ctx.strokeStyle = "#c47a50";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-platform.width / 2, -platform.height / 2, platform.width, platform.height, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff9b35";
    ctx.fillRect(-platform.width * 0.34, platform.height * 0.22, platform.width * 0.68, 3);
    ctx.restore();
  });
}

function drawFallingRocks() {
  if (selectedLevel !== 4 && selectedLevel !== 5) return;
  const time = performance.now() * 0.001;
  fallingRocks.forEach((rock) => {
    const cycle = (time * 0.52 + rock.phase) % 3.2;
    const progress = Math.min(1, cycle / 2.1);
    const rockY = 70 + progress * 350;
    const impact = cycle > 2.1;

    ctx.save();
    ctx.fillStyle = "rgba(255, 111, 50, 0.32)";
    ctx.beginPath();
    ctx.ellipse(rock.x, 430, 24 + progress * 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.setLineDash([5, 7]);
    ctx.strokeStyle = impact ? "rgba(255, 210, 104, 0.15)" : "rgba(255, 92, 48, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rock.x, 72);
    ctx.lineTo(rock.x, 430);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!impact) {
      ctx.translate(rock.x, rockY);
      ctx.rotate(progress * 2);
      ctx.fillStyle = "#5b504d";
      ctx.strokeStyle = "#9f7662";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-rock.radius, rock.radius * 0.35);
      ctx.lineTo(-rock.radius * 0.55, -rock.radius);
      ctx.lineTo(rock.radius * 0.55, -rock.radius * 0.72);
      ctx.lineTo(rock.radius, rock.radius * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(255, 173, 72, 0.5)";
      ctx.beginPath();
      ctx.arc(rock.x, 430, 15 + (cycle - 2.1) * 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawFireTraps() {
  if (selectedLevel !== 4) return;
  fireTraps.forEach((trap) => {
    const active = Math.sin(performance.now() * 0.0045 + trap.phase) > -0.15;
    ctx.save();
    ctx.translate(trap.x, trap.y);
    ctx.fillStyle = "rgba(69, 43, 36, 0.82)";
    ctx.fillRect(0, trap.height - 8, trap.width, 8);

    if (active) {
      ctx.shadowColor = "#ff4d18";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#d83b12";
      ctx.beginPath();
      ctx.moveTo(0, trap.height);
      ctx.quadraticCurveTo(trap.width * 0.12, trap.height * 0.15, trap.width * 0.22, trap.height);
      ctx.quadraticCurveTo(trap.width * 0.38, trap.height * 0.05, trap.width * 0.48, trap.height);
      ctx.quadraticCurveTo(trap.width * 0.62, -trap.height * 0.12, trap.width * 0.72, trap.height);
      ctx.quadraticCurveTo(trap.width * 0.86, trap.height * 0.18, trap.width, trap.height);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffd267";
      ctx.beginPath();
      ctx.moveTo(trap.width * 0.25, trap.height);
      ctx.quadraticCurveTo(trap.width * 0.42, trap.height * 0.35, trap.width * 0.52, trap.height);
      ctx.quadraticCurveTo(trap.width * 0.68, trap.height * 0.28, trap.width * 0.78, trap.height);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "#60402f";
      ctx.fillRect(trap.width * 0.2, trap.height - 4, trap.width * 0.6, 4);
    }
    ctx.restore();
  });
}

function drawMovingForestTrees() {
  if (selectedLevel !== 3) return;
  movingForestTrees.forEach((tree) => {
    const position = getForestTreePosition(tree);
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(0, 28, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const bark = ctx.createLinearGradient(-22, 0, 22, 0);
    bark.addColorStop(0, "#07110a");
    bark.addColorStop(0.5, "#31543a");
    bark.addColorStop(1, "#09140c");
    ctx.fillStyle = bark;
    ctx.strokeStyle = "rgba(126, 161, 123, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 24);
    ctx.quadraticCurveTo(-14, -18, -8, -48);
    ctx.quadraticCurveTo(0, -58, 9, -47);
    ctx.quadraticCurveTo(16, -12, 19, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1d5a35";
    ctx.beginPath();
    ctx.arc(-14, -48, 20, 0, Math.PI * 2);
    ctx.arc(10, -52, 23, 0, Math.PI * 2);
    ctx.arc(2, -68, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawMovingObstacles() {
  if (selectedLevel !== 2 && selectedLevel !== 3 && selectedLevel !== 4 && selectedLevel !== 5) return;
  movingObstacles.forEach((obstacle) => {
    const position = getMovingObstaclePosition(obstacle);
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.shadowColor = obstacle.type === "saw" ? "#ef6a4f" : "rgba(0, 0, 0, 0.9)";
    ctx.shadowBlur = obstacle.type === "saw" ? 16 : 12;

    if (obstacle.type === "saw") {
      ctx.rotate(performance.now() * 0.004);
      ctx.fillStyle = "#74717d";
      ctx.strokeStyle = "#c1aa91";
      ctx.lineWidth = 2;
      ctx.beginPath();
      const teeth = 12;
      for (let i = 0; i < teeth * 2; i += 1) {
        const radius = i % 2 === 0 ? obstacle.radius : obstacle.radius * 0.58;
        const angle = (i / (teeth * 2)) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#332e39";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const gradient = ctx.createRadialGradient(-8, -10, 2, 0, 0, obstacle.radius);
      gradient.addColorStop(0, "#9b96a4");
      gradient.addColorStop(0.45, "#5d5965");
      gradient.addColorStop(1, "#302d36");
      ctx.fillStyle = gradient;
      ctx.strokeStyle = "#aaa4b0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, obstacle.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });
}

function drawFixedObstacles() {
  fixedObstacles.forEach((obstacle) => {
    if (obstacle.type === "boulder") {
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 8;

      const gradient = ctx.createRadialGradient(
        obstacle.x - obstacle.radius * 0.4,
        obstacle.y - obstacle.radius * 0.45,
        3,
        obstacle.x,
        obstacle.y,
        obstacle.radius
      );
      gradient.addColorStop(0, "#81798a");
      gradient.addColorStop(0.5, "#514c58");
      gradient.addColorStop(1, "#29252f");

      ctx.fillStyle = gradient;
      ctx.strokeStyle = "#9b929f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(obstacle.x - obstacle.radius * 0.75, obstacle.y + obstacle.radius * 0.55);
      ctx.lineTo(obstacle.x - obstacle.radius * 0.9, obstacle.y - obstacle.radius * 0.15);
      ctx.lineTo(obstacle.x - obstacle.radius * 0.42, obstacle.y - obstacle.radius);
      ctx.lineTo(obstacle.x + obstacle.radius * 0.28, obstacle.y - obstacle.radius * 0.82);
      ctx.lineTo(obstacle.x + obstacle.radius, obstacle.y - obstacle.radius * 0.12);
      ctx.lineTo(obstacle.x + obstacle.radius * 0.72, obstacle.y + obstacle.radius * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "rgba(204, 194, 207, 0.24)";
      ctx.beginPath();
      ctx.moveTo(obstacle.x - obstacle.radius * 0.38, obstacle.y - obstacle.radius * 0.72);
      ctx.lineTo(obstacle.x - obstacle.radius * 0.05, obstacle.y - obstacle.radius * 0.12);
      ctx.lineTo(obstacle.x + obstacle.radius * 0.48, obstacle.y - obstacle.radius * 0.5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.shadowColor = "#9c5f4c";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#7a3f35";
    ctx.strokeStyle = "#b66a54";
    ctx.lineWidth = 1.5;

    const count = Math.max(3, Math.floor(obstacle.width / 18));
    const spikeWidth = obstacle.width / count;
    for (let i = 0; i < count; i += 1) {
      const left = obstacle.x + i * spikeWidth;
      ctx.beginPath();
      ctx.moveTo(left, obstacle.y + obstacle.height);
      ctx.lineTo(left + spikeWidth * 0.5, obstacle.y);
      ctx.lineTo(left + spikeWidth, obstacle.y + obstacle.height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(203, 108, 76, 0.18)";
    ctx.fillRect(obstacle.x - 4, obstacle.y + obstacle.height - 4, obstacle.width + 8, 8);
    ctx.restore();
  });
}

function drawDragon() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.scale(player.facing, 1);

  const speed = Math.hypot(player.vx, player.vy);
  const walk = Math.sin(player.wingPhase * 1.35);
  const bodyBob = speed > 8 ? Math.abs(walk) * 1.2 : Math.sin(player.wingPhase * 0.45) * 0.45;

  ctx.translate(27, 19 - bodyBob);

  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.ellipse(0, 24, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  const legSwing = speed > 8 ? walk * 4 : 0;
  ctx.strokeStyle = "#29263a";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-7, 10);
  ctx.lineTo(-9 - legSwing, 20);
  ctx.lineTo(-13 - legSwing, 27);
  ctx.moveTo(7, 10);
  ctx.lineTo(9 + legSwing, 20);
  ctx.lineTo(13 + legSwing, 27);
  ctx.stroke();

  ctx.fillStyle = "#b66e42";
  ctx.beginPath();
  ctx.ellipse(-13 - legSwing, 28, 7, 3.5, -0.15, 0, Math.PI * 2);
  ctx.ellipse(13 + legSwing, 28, 7, 3.5, 0.15, 0, Math.PI * 2);
  ctx.fill();

  const cloakGradient = ctx.createLinearGradient(-16, -4, 17, 18);
  cloakGradient.addColorStop(0, "#3e6072");
  cloakGradient.addColorStop(0.55, "#254b60");
  cloakGradient.addColorStop(1, "#183244");
  ctx.fillStyle = cloakGradient;
  ctx.strokeStyle = "#86a3a8";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-15, -7);
  ctx.quadraticCurveTo(-20, 8, -13, 21);
  ctx.quadraticCurveTo(0, 16, 15, 21);
  ctx.quadraticCurveTo(20, 7, 14, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#d2b38a";
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.quadraticCurveTo(-16, 4, -12, 13);
  ctx.quadraticCurveTo(-5, 9, -4, -2);
  ctx.closePath();
  ctx.moveTo(12, -5);
  ctx.quadraticCurveTo(16, 4, 12, 13);
  ctx.quadraticCurveTo(5, 9, 4, -2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#8e5f3f";
  ctx.beginPath();
  ctx.roundRect(-9, 8, 18, 9, 3);
  ctx.fill();

  ctx.fillStyle = "#c2a27a";
  ctx.beginPath();
  ctx.ellipse(0, -10, 10, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#59372b";
  ctx.beginPath();
  ctx.moveTo(-11, -13);
  ctx.quadraticCurveTo(-9, -25, 1, -23);
  ctx.quadraticCurveTo(12, -24, 12, -12);
  ctx.quadraticCurveTo(6, -19, -2, -17);
  ctx.quadraticCurveTo(-7, -20, -11, -13);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e0bd91";
  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.quadraticCurveTo(-12, -20, -7, -23);
  ctx.quadraticCurveTo(-4, -28, 3, -26);
  ctx.quadraticCurveTo(11, -25, 12, -17);
  ctx.quadraticCurveTo(7, -20, 2, -18);
  ctx.quadraticCurveTo(-5, -21, -10, -14);
  ctx.fill();

  ctx.fillStyle = "#5a392a";
  ctx.beginPath();
  ctx.moveTo(-10, -19);
  ctx.quadraticCurveTo(-16, -17, -15, -9);
  ctx.quadraticCurveTo(-11, -13, -8, -14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#26313c";
  ctx.beginPath();
  ctx.arc(-4, -11, 1.4, 0, Math.PI * 2);
  ctx.arc(4, -11, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#9f6b5a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-2, -7);
  ctx.quadraticCurveTo(0, -6, 2, -7);
  ctx.stroke();

  ctx.fillStyle = "#d7ba69";
  ctx.beginPath();
  ctx.moveTo(-10, 1);
  ctx.lineTo(-14, -7);
  ctx.lineTo(-5, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#b78b54";
  ctx.fillRect(-2, -1, 4, 7);

  ctx.strokeStyle = "#dfc485";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(19, 10);
  ctx.stroke();
  ctx.fillStyle = "#9f7d45";
  ctx.beginPath();
  ctx.moveTo(17, 8);
  ctx.lineTo(25, 13);
  ctx.lineTo(20, 16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#6f3f2c";
  ctx.beginPath();
  ctx.roundRect(-17, 7, 5, 10, 2);
  ctx.roundRect(12, 7, 5, 10, 2);
  ctx.fill();

  ctx.restore();
}

function overlaps(a, b) {
  return a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
}

function resolveFixedObstacles(previousX, previousY) {
  for (const obstacle of fixedObstacles) {
    if (obstacle.type === "boulder") {
      const closestX = Math.max(obstacle.x - obstacle.radius, Math.min(player.x + player.width / 2, obstacle.x + obstacle.radius));
      const closestY = Math.max(obstacle.y - obstacle.radius, Math.min(player.y + player.height / 2, obstacle.y + obstacle.radius));
      const dx = player.x + player.width / 2 - closestX;
      const dy = player.y + player.height / 2 - closestY;
      if (dx * dx + dy * dy < 18 * 18) {
        player.x = previousX;
        player.y = previousY;
        player.vx *= -0.18;
        player.vy *= -0.18;
        return;
      }
    } else {
      const playerBox = {
        x: player.x + 7,
        y: player.y + 7,
        width: player.width - 14,
        height: player.height - 14
      };
      if (
        playerBox.x < obstacle.x + obstacle.width &&
        playerBox.x + playerBox.width > obstacle.x &&
        playerBox.y < obstacle.y + obstacle.height &&
        playerBox.y + playerBox.height > obstacle.y
      ) {
        player.x = previousX;
        player.y = previousY;
        player.vx *= -0.18;
        player.vy *= -0.18;
        if (rockContactCooldown === 0) {
          health -= 1;
          healthElement.textContent = Math.max(0, health);
          playDamageSound();
          rockContactCooldown = 90;
          if (health <= 0) endGame();
        }
        return;
      }
    }

  }
}

function resolveMovingObstacleCollisions(previousX, previousY) {
  if (selectedLevel !== 2 && selectedLevel !== 3 && selectedLevel !== 4 && selectedLevel !== 5) return;

  movingObstacles.forEach((obstacle) => {
    const position = getMovingObstaclePosition(obstacle);
    const dx = player.x + player.width / 2 - position.x;
    const dy = player.y + player.height / 2 - position.y;
    if (Math.hypot(dx, dy) < obstacle.radius + 16 && rockContactCooldown === 0) {
      health -= 1;
      healthElement.textContent = Math.max(0, health);
      playDamageSound();
      rockContactCooldown = 90;
      caveDragon.attacking = true;
      caveDragon.attackTimer = 30;
      player.x = previousX;
      player.y = previousY;
      player.vx = dx >= 0 ? 210 : -210;
      player.vy = dy >= 0 ? 150 : -150;
      if (health <= 0) endGame();
    }
  });
}

function resolveFallingAndPlatformHazards(previousX, previousY) {
  if (selectedLevel !== 4 && selectedLevel !== 5) return;

  lavaPlatforms.forEach((platform) => {
    const position = getLavaPlatformPosition(platform);
    if (
      player.x + player.width > position.x - platform.width / 2 &&
      player.x < position.x + platform.width / 2 &&
      player.y + player.height > position.y - platform.height / 2 &&
      player.y + player.height < position.y + platform.height
    ) {
      player.y = position.y - platform.height / 2 - player.height;
      const platformVelocity = Math.cos(performance.now() * 0.001 * platform.speed + platform.phase) * platform.range * platform.speed;
      player.x += platformVelocity * 0.012;
    }
  });

  const time = performance.now() * 0.001;
  fallingRocks.forEach((rock) => {
    const cycle = (time * 0.52 + rock.phase) % 3.2;
    if (cycle <= 2.1) {
      const progress = Math.min(1, cycle / 2.1);
      const rockY = 70 + progress * 350;
      const dx = player.x + player.width / 2 - rock.x;
      const dy = player.y + player.height / 2 - rockY;
      if (Math.hypot(dx, dy) < rock.radius + 18 && rockContactCooldown === 0) {
        health -= 1;
        healthElement.textContent = Math.max(0, health);
        playDamageSound();
        rockContactCooldown = 115;
        player.x = previousX;
        player.y = previousY;
        player.vx = dx >= 0 ? 220 : -220;
        player.vy = dy >= 0 ? 180 : -180;
        if (health <= 0) endGame();
      }
    }
  });
}

function resolveLairTraps(previousX, previousY) {
  if (selectedLevel !== 5) return;
  lairTraps.forEach((trap) => {
    const active = Math.sin(performance.now() * 0.0048 + trap.phase) > -0.05;
    const playerBox = {
      x: player.x + 7,
      y: player.y + 7,
      width: player.width - 14,
      height: player.height - 14
    };
    if (
      active &&
      playerBox.x < trap.x + trap.width &&
      playerBox.x + playerBox.width > trap.x &&
      playerBox.y < trap.y + trap.height &&
      playerBox.y + playerBox.height > trap.y &&
      rockContactCooldown === 0
    ) {
      health -= 1;
      healthElement.textContent = Math.max(0, health);
      playDamageSound();
      rockContactCooldown = 120;
      player.x = previousX;
      player.y = previousY;
      player.vx = 0;
      player.vy = 0;
      if (health <= 0) endGame();
    }
  });
}

function resolveLavaHazards(previousX, previousY) {
  if (selectedLevel !== 4) return;
  const playerBox = {
    x: player.x + 8,
    y: player.y + 8,
    width: player.width - 16,
    height: player.height - 16
  };

  const inLava = lavaPools.some((pool) =>
    playerBox.x < pool.x + pool.width &&
    playerBox.x + playerBox.width > pool.x &&
    playerBox.y < pool.y + pool.height &&
    playerBox.y + playerBox.height > pool.y
  );

  const inFire = fireTraps.some((trap) => {
    const active = Math.sin(performance.now() * 0.0045 + trap.phase) > -0.15;
    return active &&
      playerBox.x < trap.x + trap.width &&
      playerBox.x + playerBox.width > trap.x &&
      playerBox.y < trap.y + trap.height &&
      playerBox.y + playerBox.height > trap.y;
  });

  if ((inLava || inFire) && rockContactCooldown === 0) {
    health -= 1;
    healthElement.textContent = Math.max(0, health);
    playDamageSound();
    rockContactCooldown = 105;
    player.x = previousX;
    player.y = previousY;
    player.vx *= -0.45;
    player.vy *= -0.45;
    if (health <= 0) endGame();
  }
}

function resolveForestHazards(previousX, previousY) {
  if (selectedLevel !== 3) return;

  movingForestTrees.forEach((tree) => {
    const position = getForestTreePosition(tree);
    const dx = player.x + player.width / 2 - position.x;
    const dy = player.y + player.height / 2 - position.y;
    if (Math.hypot(dx, dy) < tree.radius + 18) {
      player.x = previousX;
      player.y = previousY;
      player.vx = dx >= 0 ? 185 : -185;
      player.vy = dy >= 0 ? 120 : -120;
      if (rockContactCooldown === 0) {
        health -= 1;
        healthElement.textContent = Math.max(0, health);
        playDamageSound();
        rockContactCooldown = 110;
        if (health <= 0) endGame();
      }
    }
  });

  forestTraps.forEach((trap) => {
    const active = Math.sin(performance.now() * 0.004 + trap.x) > 0.18;
    const playerBox = {
      x: player.x + 7,
      y: player.y + 7,
      width: player.width - 14,
      height: player.height - 14
    };
    if (
      active &&
      playerBox.x < trap.x + trap.width &&
      playerBox.x + playerBox.width > trap.x &&
      playerBox.y < trap.y + trap.height &&
      playerBox.y + playerBox.height > trap.y &&
      rockContactCooldown === 0
    ) {
      health -= 1;
      healthElement.textContent = Math.max(0, health);
      playDamageSound();
      rockContactCooldown = 100;
      player.x = previousX;
      player.y = previousY;
      player.vx = 0;
      player.vy = 0;
      if (health <= 0) endGame();
    }
  });
}

function resolveDragonCollision(previousX, previousY) {
  const dragonHitbox = {
    x: caveDragon.x - ((selectedLevel >= 3) ? 145 : 130),
    y: caveDragon.y - ((selectedLevel >= 3) ? 58 : 42),
    width: (selectedLevel >= 3) ? 290 : 260,
    height: (selectedLevel >= 3) ? 170 : 150
  };
  const playerHitbox = {
    x: player.x + 8,
    y: player.y + 8,
    width: player.width - 16,
    height: player.height - 16
  };

  if (
    playerHitbox.x < dragonHitbox.x + dragonHitbox.width &&
    playerHitbox.x + playerHitbox.width > dragonHitbox.x &&
    playerHitbox.y < dragonHitbox.y + dragonHitbox.height &&
    playerHitbox.y + playerHitbox.height > dragonHitbox.y &&
    rockContactCooldown === 0
  ) {
    health -= 1;
    healthElement.textContent = Math.max(0, health);
    playDamageSound();
    rockContactCooldown = selectedLevel >= 3 ? 150 : 120;
    caveDragon.attacking = true;
    caveDragon.attackTimer = 45;
    const bossKnockback = selectedLevel >= 3 ? 360 : 280;
    player.vx = (player.x + player.width / 2 < caveDragon.x ? -1 : 1) * bossKnockback;
    player.vy = (player.y + player.height / 2 < caveDragon.y ? -1 : 1) * (selectedLevel === 3 ? 280 : 220);
    for (let i = 0; i < 16; i += 1) {
      escapeTrails.push({
        x: player.x + player.width / 2,
        y: player.y + player.height / 2,
        vx: (Math.random() - 0.5) * 170,
        vy: (Math.random() - 0.5) * 170,
        life: 28 + Math.random() * 18
      });
    }
    player.x = previousX;
    player.y = previousY;
    player.vx = -player.vx * 0.45;
    player.vy = -player.vy * 0.45;
    if (health <= 0) endGame();
  }
}

function updateCaveDragon(deltaSeconds) {
  if (selectedLevel < 1 || selectedLevel > 5) {
    caveDragon.x = caveDragon.homeX;
    caveDragon.y = caveDragon.homeY;
    caveDragon.chasing = false;
    caveDragon.warning = false;
    caveDragon.attacking = false;
    return;
  }

  if (caveDragon.attackTimer > 0) {
    caveDragon.attackTimer -= 1;
  } else {
    caveDragon.attacking = false;
  }

  if (caveDragon.attackCooldown > 0) {
    caveDragon.attackCooldown -= 1;
  }
  if (caveDragon.fireCooldown > 0) {
    caveDragon.fireCooldown -= 1;
  }

  const playerCenterX = player.x + player.width / 2;
  const playerCenterY = player.y + player.height / 2;
  const dragonCenterX = caveDragon.x;
  const dragonCenterY = caveDragon.y;
  const dx = playerCenterX - dragonCenterX;
  const dy = playerCenterY - dragonCenterY;
  const distance = Math.hypot(dx, dy);

  const levelChaseRange =
    selectedLevel === 5 ? 250 :
    selectedLevel === 4 ? 220 :
    selectedLevel === 3 ? 230 :
    selectedLevel === 2 ? 210 :
    caveDragon.chaseDistance;
  caveDragon.chasing =
    collectedCrystals > 0 &&
    distance < levelChaseRange;
  caveDragon.warning =
    collectedCrystals > 0 &&
    distance >= levelChaseRange &&
    distance < (
      selectedLevel === 5 ? 330 :
      selectedLevel === 4 ? 300 :
      selectedLevel === 3 ? 310 :
      selectedLevel === 2 ? 280 :
      caveDragon.wakeDistance
    );

  if (caveDragon.chasing) {
    const length = Math.max(distance, 1);
    const chaseSpeed = distance < 110
      ? (selectedLevel === 5 ? 68 : selectedLevel === 4 ? 62 : selectedLevel === 3 ? 58 : selectedLevel === 1 ? 42 : 50)
      : (selectedLevel === 5 ? 104 : selectedLevel === 4 ? 88 : selectedLevel === 3 ? 96 : selectedLevel === 1 ? 68 : 82);
    caveDragon.vx += (dx / length * chaseSpeed - caveDragon.vx) * Math.min(1, deltaSeconds * 2.8);
    caveDragon.vy += (dy / length * chaseSpeed - caveDragon.vy) * Math.min(1, deltaSeconds * 2.8);
    caveDragon.facing = dx < 0 ? 1 : -1;

    if ((selectedLevel === 3 || selectedLevel === 4 || selectedLevel === 5) && distance < 155 && caveDragon.attackCooldown <= 0) {
      caveDragon.attacking = true;
      caveDragon.attackTimer = 54;
      caveDragon.attackCooldown = selectedLevel === 5 ? 150 : 180;
      caveDragon.attackPhase = (caveDragon.attackPhase + 1) % 2;
      playTone(75, 0.42, "sawtooth", 0.08);
    }

    if (
      (selectedLevel === 4 || selectedLevel === 5) &&
      caveDragon.attacking &&
      distance < 138 &&
      caveDragon.fireCooldown <= 0 &&
      rockContactCooldown === 0
    ) {
      health -= 1;
      healthElement.textContent = Math.max(0, health);
      playDamageSound();
      rockContactCooldown = 150;
      caveDragon.fireCooldown = 150;
      player.vx = dx >= 0 ? 300 : -300;
      player.vy = dy >= 0 ? 220 : -220;
      if (health <= 0) endGame();
    }
  } else {
    const homeDx = caveDragon.homeX - caveDragon.x;
    const homeDy = caveDragon.homeY - caveDragon.y;
    caveDragon.vx += homeDx * deltaSeconds * 1.2;
    caveDragon.vy += homeDy * deltaSeconds * 1.2;
    caveDragon.vx *= Math.exp(-3 * deltaSeconds);
    caveDragon.vy *= Math.exp(-3 * deltaSeconds);
  }

  caveDragon.x = Math.max(510, Math.min(720, caveDragon.x + caveDragon.vx * deltaSeconds));
  caveDragon.y = Math.max(300, Math.min(430, caveDragon.y + caveDragon.vy * deltaSeconds));
}

function update(deltaSeconds) {
  if (rockContactCooldown > 0) rockContactCooldown -= 1;

  for (let i = escapeTrails.length - 1; i >= 0; i -= 1) {
    const particle = escapeTrails[i];
    particle.x += particle.vx * deltaSeconds;
    particle.y += particle.vy * deltaSeconds;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    particle.life -= 1;
    if (particle.life <= 0) escapeTrails.splice(i, 1);
  }

  let horizontal = 0;
  let vertical = 0;
  if (keys.has("a") || keys.has("arrowleft")) horizontal -= 1;
  if (keys.has("d") || keys.has("arrowright")) horizontal += 1;
  if (keys.has("w") || keys.has("arrowup")) vertical -= 1;
  if (keys.has("s") || keys.has("arrowdown")) vertical += 1;

  if (horizontal !== 0 || vertical !== 0) {
    const length = Math.hypot(horizontal, vertical);
    horizontal /= length;
    vertical /= length;
  }

  player.vx += horizontal * player.acceleration * deltaSeconds;
  player.vy += vertical * player.acceleration * deltaSeconds;

  if (horizontal === 0) player.vx *= Math.exp(-player.friction * deltaSeconds);
  if (vertical === 0) player.vy *= Math.exp(-player.friction * deltaSeconds);

  const speed = Math.hypot(player.vx, player.vy);
  const effectiveMaxSpeed = selectedLevel === 1 ? 250 : player.maxSpeed;
  if (speed > effectiveMaxSpeed) {
    player.vx = player.vx / speed * effectiveMaxSpeed;
    player.vy = player.vy / speed * effectiveMaxSpeed;
  }

  if (Math.abs(player.vx) < 0.5 && horizontal === 0) player.vx = 0;
  if (Math.abs(player.vy) < 0.5 && vertical === 0) player.vy = 0;
  if (horizontal !== 0) player.facing = horizontal < 0 ? -1 : 1;

  player.wingPhase += (speed * 0.055 + 3) * deltaSeconds;
  const previousX = player.x;
  const previousY = player.y;
  player.x += player.vx * deltaSeconds;
  player.y += player.vy * deltaSeconds;

  player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
  player.y = Math.max(18, Math.min(canvas.height - player.height - 18, player.y));
  updateCaveDragon(deltaSeconds);
  resolveFixedObstacles(previousX, previousY);
  resolveMovingObstacleCollisions(previousX, previousY);
  resolveForestHazards(previousX, previousY);
  resolveLavaHazards(previousX, previousY);
  resolveFallingAndPlatformHazards(previousX, previousY);
  resolveLairTraps(previousX, previousY);
  resolveDragonCollision(previousX, previousY);

  crystals = crystals.filter((crystal) => {
    if (crystal.hidden && !crystal.discovered) {
      const revealDx = player.x + player.width / 2 - crystal.x;
      const revealDy = player.y + player.height / 2 - crystal.y;
      if (Math.hypot(revealDx, revealDy) <= 92) crystal.discovered = true;
    }
    const collectionPadding = selectedLevel === 1 ? 12 : 0;
    const hit = {
      x: crystal.x - crystal.size - collectionPadding,
      y: crystal.y - crystal.size - collectionPadding,
      width: crystal.size * 2 + collectionPadding * 2,
      height: crystal.size * 2 + collectionPadding * 2
    };
    if (overlaps(player, hit)) {
      score += 10;
      collectedCrystals += 1;
      scoreElement.textContent = score;
      playCollectSound();
      updateMissionText();
      return false;
    }
    return true;
  });

  if (crystals.length === 0 && selectedLevel !== 1 && selectedLevel !== 3 && selectedLevel !== 4 && selectedLevel !== 5) {
    crystals = createLevelCrystals();
  }
  updateMissionText();
  checkLevelExit();

  rocks.forEach((rock) => {
    const dx = player.x + player.width / 2 - rock.x;
    const dy = player.y + player.height / 2 - rock.y;
    if (rockContactCooldown === 0 && Math.hypot(dx, dy) < rock.radius + 20) {
      health -= 1;
      healthElement.textContent = Math.max(0, health);
      playDamageSound();
      rockContactCooldown = 90;
      player.x = 80;
      player.y = canvas.height / 2 - player.height / 2;
      player.vx = 0;
      player.vy = 0;
      rock.x = randomPoint(60).x;
      rock.y = randomPoint(60).y;

      if (health <= 0) endGame();
    }
  });
}

function drawEscapeEffects() {
  escapeTrails.forEach((particle) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, particle.life / 18);
    ctx.fillStyle = "#ffe9a3";
    ctx.shadowColor = "#72d6ff";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  if (caveDragon.chasing) {
    const pulse = 0.45 + Math.sin(performance.now() * 0.012) * 0.18;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = "#ff5b48";
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "rgba(123, 18, 20, 0.72)";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";
    ctx.fillText("RUN - DRAGON CHASE", canvas.width / 2, 32);
    ctx.restore();
  }

  if (rockContactCooldown > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55 + Math.sin(performance.now() * 0.04) * 0.25;
    ctx.strokeStyle = "#ffb27a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      player.x + player.width / 2,
      player.y + player.height / 2,
      31 + Math.sin(performance.now() * 0.015) * 3,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }
}

function draw() {
  drawCave();
  drawSleepingDragon();
  drawExit();
  drawLavaPools();
  drawFireTraps();
  drawLairTraps();
  drawLavaPlatforms();
  drawFallingRocks();
  drawFixedObstacles();
  drawMovingObstacles();
  drawMovingForestTrees();
  drawForestTraps();
  crystals.forEach(drawCrystal);
  rocks.forEach(drawRock);
  drawEscapeEffects();
  drawDragon();
}

function loop(time) {
  if (!running) return;
  if (paused) {
    requestAnimationFrame(loop);
    return;
  }
  const elapsed = time - lastTime;
  if (elapsed >= 8) {
    const deltaSeconds = Math.min((elapsed || 16) / 1000, 0.05);
    update(deltaSeconds);
    draw();
    lastTime = time;
  }
  if (running) requestAnimationFrame(loop);
}

function updateMissionText() {
  if (selectedLevel === 1 || selectedLevel === 3 || selectedLevel === 4 || selectedLevel === 5) {
    const required = levels[selectedLevel - 1].crystals;
    if (selectedLevel === 5 && crystals.length > 0) {
      if (caveDragon.attacking) {
        missionText.textContent = `FINAL BOSS ATTACK - ${collectedCrystals}/${required} rare crystals`;
      } else if (caveDragon.chasing) {
        missionText.textContent = `FINAL CHASE - ${collectedCrystals}/${required} rare crystals`;
      } else if (caveDragon.warning) {
        missionText.textContent = `BOSS WARNING - Collect rare crystals ${collectedCrystals}/${required}`;
      } else {
        missionText.textContent = `Mission: Collect rare crystals ${collectedCrystals}/${required}`;
      }
    } else if (selectedLevel === 5 && crystals.length === 0) {
      missionText.textContent = "Dragon Lair exit revealed - Defeat the final run";
    } else if (selectedLevel === 4 && crystals.length > 0) {
      if (caveDragon.attacking) {
        missionText.textContent = `FIRE BREATH - ${collectedCrystals}/${required} crystals`;
      } else if (caveDragon.chasing) {
        missionText.textContent = `FIRE DRAGON CHASE - ${collectedCrystals}/${required}`;
      } else if (caveDragon.warning) {
        missionText.textContent = `HEAT WARNING - Collect crystals ${collectedCrystals}/${required}`;
      } else {
        missionText.textContent = `Mission: Collect crystals ${collectedCrystals}/${required}`;
      }
    } else if (selectedLevel === 4 && crystals.length === 0) {
      missionText.textContent = "Lava exit revealed - Reach the glowing portal";
    } else if (selectedLevel === 3 && crystals.length > 0) {
      if (caveDragon.attacking) {
        missionText.textContent = `BOSS ATTACK - ${collectedCrystals}/${required} crystals`;
      } else if (caveDragon.chasing) {
        missionText.textContent = `BOSS CHASE - ${collectedCrystals}/${required} crystals`;
      } else if (caveDragon.warning) {
        missionText.textContent = `WARNING - Collect crystals ${collectedCrystals}/${required}`;
      } else {
        missionText.textContent = `Mission: Collect crystals ${collectedCrystals}/${required}`;
      }
    } else if (selectedLevel === 3 && crystals.length === 0) {
      missionText.textContent = "Forest exit revealed - Reach the glowing portal";
    } else if (caveDragon.chasing) {
      missionText.textContent = "DANGER: Dragon is chasing!";
    } else if (caveDragon.warning) {
      missionText.textContent = "WARNING: Dragon is approaching!";
    } else if (crystals.length > 0) {
      missionText.textContent = `Mission: Collect crystals ${collectedCrystals}/${required}`;
    } else {
      missionText.textContent = "Exit revealed: Reach the glowing portal";
    }
  } else {
    if (selectedLevel === 3 && caveDragon.attacking) {
      missionText.textContent = "BOSS ATTACK - ESCAPE NOW!";
    } else if (selectedLevel === 3 && caveDragon.chasing) {
      missionText.textContent = "BOSS CHASE - Keep moving!";
    } else if (selectedLevel === 3 && caveDragon.warning) {
      missionText.textContent = "WARNING - Dragon Boss awakening";
    } else {
      missionText.textContent = `Level ${selectedLevel}: ${score}/${levelObjective} points`;
    }
  }
}

function checkLevelExit() {
  if ((selectedLevel !== 1 && selectedLevel !== 3 && selectedLevel !== 4 && selectedLevel !== 5) || levelCompleted || crystals.length !== 0) return;

  const playerCenterX = player.x + player.width / 2;
  const playerCenterY = player.y + player.height / 2;
  if (
    playerCenterX > levelExit.x &&
    playerCenterX < levelExit.x + levelExit.width &&
    playerCenterY > levelExit.y &&
    playerCenterY < levelExit.y + levelExit.height
  ) {
    completeLevel();
  }
}

function completeLevel() {
  if (levelCompleted) return;
  levelCompleted = true;
  running = false;
  playTone(523, 0.16, "triangle", 0.18);
  playTone(659, 0.16, "triangle", 0.18, 0.12);
  playTone(784, 0.28, "triangle", 0.18, 0.24);

  if (!savedProgress.completed.includes(selectedLevel)) savedProgress.completed.push(selectedLevel);
  let unlocked = 1;
  for (let level = 1; level < 5; level += 1) {
    if (!savedProgress.completed.includes(level)) break;
    unlocked = level + 1;
  }
  savedProgress.unlocked = unlocked;
  saveProgress();
  updateLevelGrid();

  if (selectedLevel === 1) {
    startScreen.classList.add("hidden");
    document.getElementById("victoryScore").textContent =
      `Score: ${score}  |  Crystals: ${collectedCrystals}/${levels[0].crystals}`;
    document.getElementById("victoryUnlock").textContent =
      savedProgress.unlocked >= 2 ? "Level 2 unlocked" : "Level 2 unlocked";
    victoryScreen.classList.remove("hidden");
    missionText.textContent = "Level 1 complete";
    return;
  }

  if (selectedLevel === 3) {
    startScreen.classList.add("hidden");
    document.getElementById("level3VictoryScore").textContent =
      `Score: ${score}  |  Crystals: ${collectedCrystals}/${levels[2].crystals}`;
    document.getElementById("level3VictoryUnlock").textContent =
      savedProgress.unlocked >= 4 ? "Level 4 unlocked" : "Level 4 unlocked";
    level3VictoryScreen.classList.remove("hidden");
    missionText.textContent = "Level 3 complete";
    return;
  }

  startScreen.classList.remove("hidden");
  startScreen.querySelector("h2").textContent = "Level Complete!";
  startScreen.querySelector("p").textContent = `${levels[selectedLevel - 1].name} cleared - Score: ${score}`;
  startButton.textContent = selectedLevel < 5 ? "Next Level" : "Play Again";
}

function endGame() {
  running = false;
  if (selectedLevel === 3) {
    startScreen.classList.add("hidden");
    document.getElementById("gameOverScore").textContent = `Score: ${score}`;
    gameOverScreen.classList.remove("hidden");
    missionText.textContent = "Game Over";
    return;
  }
  startScreen.classList.remove("hidden");
  startScreen.querySelector("h2").textContent = "Game Over";
  startScreen.querySelector("p").textContent = `The dragon caught you - Score: ${score}`;
  startButton.textContent = "Try Again";
}

startButton.addEventListener("click", () => {
  if (levelCompleted && selectedLevel < 5) selectedLevel += 1;
  resetGame();
  startScreen.classList.add("hidden");
  startScreen.querySelector("h2").textContent = "Enter the Dragon Cave";
  startScreen.querySelector("p").textContent = "Collect crystals and dodge the cave rocks.";
  startButton.textContent = "Start Adventure";
  running = true;
  paused = false;
  lastTime = performance.now();
  ensureAudio();
  startMusic();
  playTone(392, 0.12, "triangle", 0.12);
  requestAnimationFrame(loop);
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    event.preventDefault();
    keys.add(key);
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

function hideMenuPanels() {
  [
    mainMenu,
    levelsMenu,
    settingsMenu,
    pauseMenu,
    exitMenu,
    victoryScreen,
    level3VictoryScreen,
    gameOverScreen
  ].forEach((panel) => panel.classList.add("hidden"));
}

function updateLevelGrid() {
  levelGrid.innerHTML = "";
  levels.forEach((level, index) => {
    const levelNumber = index + 1;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "level-card";
    if (levelNumber > savedProgress.unlocked) card.classList.add("locked");
    if (savedProgress.completed.includes(levelNumber)) card.classList.add("completed");
    card.innerHTML = `
      <strong>${levelNumber}</strong>
      <span>${level.name}</span>
      <small>${levelNumber > savedProgress.unlocked ? "Locked" : `${level.objective} points`}</small>
    `;
    card.disabled = levelNumber > savedProgress.unlocked;
    card.addEventListener("click", () => startLevel(levelNumber));
    levelGrid.appendChild(card);
  });
  document.getElementById("menuBest").textContent =
    savedProgress.unlocked >= 5
      ? "All levels unlocked"
      : `Level ${savedProgress.unlocked} unlocked`;
}

function startLevel(levelNumber) {
  ensureAudio();
  if (levelNumber > savedProgress.unlocked) return;
  selectedLevel = levelNumber;
  levelCompleted = false;
  hideMenuPanels();
  startScreen.classList.add("hidden");
  resetGame();
  running = true;
  paused = false;
  lastTime = performance.now();
  startMusic();
  playTone(392, 0.12, "triangle", 0.12);
  playTone(523, 0.18, "triangle", 0.12, 0.1);
  requestAnimationFrame(loop);
}

function showPauseMenu() {
  if (!running) return;
  paused = true;
  pauseMenu.classList.remove("hidden");
  keys.clear();
}

function resumeGame() {
  paused = false;
  pauseMenu.classList.add("hidden");
  lastTime = performance.now();
  ensureAudio();
  playTone(440, 0.08, "sine", 0.1);
}

document.getElementById("playButton").addEventListener("click", () => startLevel(selectedLevel));
document.getElementById("levelsButton").addEventListener("click", () => {
  updateLevelGrid();
  mainMenu.classList.add("hidden");
  levelsMenu.classList.remove("hidden");
});
document.getElementById("levelsBack").addEventListener("click", () => {
  levelsMenu.classList.add("hidden");
  mainMenu.classList.remove("hidden");
});
document.getElementById("settingsButton").addEventListener("click", () => {
  mainMenu.classList.add("hidden");
  settingsMenu.classList.remove("hidden");
});
document.getElementById("settingsBack").addEventListener("click", () => {
  settingsMenu.classList.add("hidden");
  mainMenu.classList.remove("hidden");
});
document.getElementById("pauseSettingsButton").addEventListener("click", () => {
  pauseMenu.classList.add("hidden");
  settingsMenu.classList.remove("hidden");
});
document.getElementById("resumeButton").addEventListener("click", resumeGame);
document.getElementById("victoryNextButton").addEventListener("click", () => startLevel(2));
document.getElementById("level3NextButton").addEventListener("click", () => startLevel(4));
document.getElementById("gameOverRetryButton").addEventListener("click", () => startLevel(selectedLevel));
document.getElementById("level3VictoryMenuButton").addEventListener("click", () => {
  level3VictoryScreen.classList.add("hidden");
  mainMenu.classList.remove("hidden");
  running = false;
  paused = false;
  resetGame();
  draw();
});
document.getElementById("gameOverMenuButton").addEventListener("click", () => {
  gameOverScreen.classList.add("hidden");
  mainMenu.classList.remove("hidden");
  running = false;
  paused = false;
  resetGame();
  draw();
});
document.getElementById("victoryMenuButton").addEventListener("click", () => {
  victoryScreen.classList.add("hidden");
  mainMenu.classList.remove("hidden");
  running = false;
  paused = false;
  resetGame();
  draw();
});
document.getElementById("pauseMenuButton").addEventListener("click", () => {
  running = false;
  paused = false;
  hideMenuPanels();
  mainMenu.classList.remove("hidden");
  stopMusic();
  resetGame();
  draw();
});
document.getElementById("pauseButton").addEventListener("click", showPauseMenu);
document.getElementById("exitButton").addEventListener("click", () => {
  mainMenu.classList.add("hidden");
  exitMenu.classList.remove("hidden");
});
document.getElementById("exitCancel").addEventListener("click", () => {
  exitMenu.classList.add("hidden");
  mainMenu.classList.remove("hidden");
});
document.getElementById("exitConfirm").addEventListener("click", () => {
  stopMusic();
  try {
    window.close();
  } catch (_) {
    // Browsers may block closing a directly opened tab.
  }
  hideMenuPanels();
  mainMenu.classList.remove("hidden");
});

document.getElementById("musicVolume").addEventListener("input", (event) => {
  musicVolume = Number(event.target.value) / 100;
  if (musicMaster) musicMaster.gain.value = musicVolume * 0.12;
});
document.getElementById("effectsVolume").addEventListener("input", (event) => {
  effectsVolume = Number(event.target.value) / 100;
});
document.getElementById("musicToggle").addEventListener("click", (event) => {
  musicEnabled = !musicEnabled;
  event.target.textContent = `Music: ${musicEnabled ? "On" : "Off"}`;
  if (musicEnabled) startMusic();
  else stopMusic();
});

window.addEventListener("keydown", (event) => {
  if ((event.key === "Escape" || event.key.toLowerCase() === "p") && running) {
    event.preventDefault();
    paused ? resumeGame() : showPauseMenu();
  }
});

resetGame();
updateLevelGrid();
mainMenu.classList.remove("hidden");
startScreen.classList.add("hidden");
draw();
