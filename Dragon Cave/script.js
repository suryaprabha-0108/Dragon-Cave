const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startScreen = document.getElementById("startScreen");
const startButton = document.getElementById("startButton");
const scoreElement = document.getElementById("score");
const healthElement = document.getElementById("health");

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
let score = 0;
let health = 3;
let running = false;
let lastTime = 0;
let rockContactCooldown = 0;

const fixedObstacles = [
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

function resetGame() {
  player.x = 80;
  player.y = canvas.height / 2 - player.height / 2;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.wingPhase = 0;
  score = 0;
  health = 3;
  scoreElement.textContent = "0";
  healthElement.textContent = "3";
  crystals = Array.from({ length: 6 }, () => ({ ...randomPoint(30), size: 13 }));
  rocks = [
    { ...randomPoint(60), radius: 24 },
    { ...randomPoint(60), radius: 30 },
    { ...randomPoint(60), radius: 22 },
    { ...randomPoint(60), radius: 26 }
  ];
  rockContactCooldown = 0;
}

function drawCave() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#090810");
  gradient.addColorStop(0.18, "#191220");
  gradient.addColorStop(0.58, "#211729");
  gradient.addColorStop(1, "#0d0a10");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cavernGlow = ctx.createRadialGradient(400, 250, 20, 400, 250, 360);
  cavernGlow.addColorStop(0, "rgba(145, 91, 151, 0.24)");
  cavernGlow.addColorStop(0.48, "rgba(88, 54, 103, 0.12)");
  cavernGlow.addColorStop(0.75, "rgba(30, 20, 38, 0.08)");
  cavernGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = cavernGlow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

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
  const x = 640;
  const y = 374;
  const breath = Math.sin(performance.now() * 0.0022) * 2.2;
  const tailCurl = Math.sin(performance.now() * 0.0014) * 3;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.beginPath();
  ctx.ellipse(0, 48, 96, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = "#9a4038";
  ctx.shadowBlur = 10;

  ctx.fillStyle = "#742d2d";
  ctx.beginPath();
  ctx.moveTo(-75, 39);
  ctx.quadraticCurveTo(-60, -18 - breath, -8, -10 - breath);
  ctx.quadraticCurveTo(34, -5 - breath, 67, 24);
  ctx.quadraticCurveTo(80, 45, 52, 48);
  ctx.quadraticCurveTo(-12, 52, -75, 39);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#642729";
  ctx.beginPath();
  ctx.moveTo(-48, 34);
  ctx.bezierCurveTo(-78, 38, -104, 25 + tailCurl, -112, 46);
  ctx.bezierCurveTo(-93, 58, -58, 55, -28, 43);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(204, 112, 79, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-48, 38);
  ctx.bezierCurveTo(-74, 44, -94, 34 + tailCurl, -108, 43);
  ctx.stroke();

  ctx.fillStyle = "#7f3031";
  ctx.beginPath();
  ctx.moveTo(-112, 39);
  ctx.lineTo(-128, 31);
  ctx.lineTo(-119, 49);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#5a2021";
  ctx.beginPath();
  ctx.moveTo(-54, 26);
  ctx.quadraticCurveTo(-28, 44, 16, 42);
  ctx.quadraticCurveTo(40, 40, 54, 28);
  ctx.quadraticCurveTo(15, 37, -54, 26);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(225, 128, 82, 0.42)";
  ctx.lineWidth = 1.5;
  [-42, -25, -8, 9, 26].forEach((scaleX, index) => {
    ctx.beginPath();
    ctx.arc(scaleX, 31 + (index % 2) * 4, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  });

  ctx.fillStyle = "#48201f";
  ctx.beginPath();
  ctx.moveTo(-28, 17 - breath);
  ctx.quadraticCurveTo(-55, 2 - breath, -63, 25);
  ctx.quadraticCurveTo(-44, 34, -26, 25);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(172, 91, 69, 0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-48, 10 - breath);
  ctx.quadraticCurveTo(-62, 18 - breath, -55, 29);
  ctx.stroke();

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

  ctx.strokeStyle = "#f1bb72";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(71, 23);
  ctx.quadraticCurveTo(76, 27, 81, 21);
  ctx.stroke();

  ctx.strokeStyle = "rgba(194, 222, 226, 0.75)";
  ctx.lineWidth = 1.5;
  ctx.fillStyle = "rgba(194, 222, 226, 0.7)";
  ctx.font = "bold 15px Georgia";
  ctx.fillText("Z", 87, -22 - breath);
  ctx.font = "bold 11px Georgia";
  ctx.fillText("z", 101, -33 - breath);

  ctx.restore();
}

function drawCrystal(crystal) {
  ctx.save();
  ctx.translate(crystal.x, crystal.y);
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
  const wingFlap = Math.sin(player.wingPhase) * (7 + Math.min(speed * 0.025, 8));
  const tailMotion = Math.sin(player.wingPhase * 0.72) * (2 + Math.min(speed * 0.012, 4));
  const breathMotion = Math.sin(player.wingPhase * 0.58) * 1.2;
  const tilt = Math.max(-0.12, Math.min(0.12, player.vy / player.maxSpeed * 0.28));
  ctx.translate(player.facing === 1 ? 27 : -27, 19);
  ctx.rotate(tilt * player.facing);
  ctx.translate(player.facing === 1 ? -27 : 27, -19);

  ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
  ctx.beginPath();
  ctx.ellipse(22, 38, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = "#f14b35";
  ctx.shadowBlur = 10 + speed * 0.025;

  ctx.fillStyle = "#71262a";
  ctx.beginPath();
  ctx.moveTo(8, 25);
  ctx.bezierCurveTo(-18, 24 + tailMotion, -30, 43 + tailMotion, -48, 36);
  ctx.bezierCurveTo(-32, 28 + tailMotion, -16, 30, 4, 17);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#bd5841";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(6, 23);
  ctx.bezierCurveTo(-16, 27 + tailMotion, -29, 39 + tailMotion, -43, 36);
  ctx.stroke();

  ctx.fillStyle = "#8d332d";
  ctx.beginPath();
  ctx.moveTo(-46, 34);
  ctx.lineTo(-57, 26 + tailMotion);
  ctx.lineTo(-51, 40);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(12, 15);
  ctx.rotate(-0.32 - wingFlap * 0.012);
  ctx.fillStyle = "#3e1c31";
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(-5, -34 - wingFlap);
  ctx.lineTo(8, -25);
  ctx.lineTo(18, -46 - wingFlap);
  ctx.lineTo(27, -22);
  ctx.lineTo(42, -31 - wingFlap * 0.5);
  ctx.quadraticCurveTo(44, 4, 8, 13);
  ctx.closePath();
  ctx.fill();

  const wingGradient = ctx.createLinearGradient(-2, -38, 35, 8);
  wingGradient.addColorStop(0, "#9d493d");
  wingGradient.addColorStop(0.5, "#6d2f3a");
  wingGradient.addColorStop(1, "#35172b");
  ctx.fillStyle = wingGradient;
  ctx.beginPath();
  ctx.moveTo(2, 2);
  ctx.lineTo(-3, -27 - wingFlap);
  ctx.lineTo(11, -21);
  ctx.lineTo(18, -38 - wingFlap);
  ctx.lineTo(27, -17);
  ctx.lineTo(38, -24 - wingFlap * 0.35);
  ctx.quadraticCurveTo(37, 1, 5, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#c26a4e";
  ctx.lineWidth = 1.5;
  [[2, 1, 11, -21], [5, 4, 18, -38], [8, 7, 27, -17], [10, 9, 38, -24]]
    .forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
  ctx.restore();

  ctx.fillStyle = "#63221f";
  ctx.beginPath();
  ctx.moveTo(13, 22);
  ctx.quadraticCurveTo(-12, 33 + wingFlap, -23, 12);
  ctx.quadraticCurveTo(-10, 2 - wingFlap, 10, 12);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#a94a3a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(7, 17);
  ctx.quadraticCurveTo(-7, 20 + wingFlap, -17, 13);
  ctx.stroke();

  const bodyGradient = ctx.createLinearGradient(0, 8, 40, 34);
  bodyGradient.addColorStop(0, "#da6a45");
  bodyGradient.addColorStop(0.42, "#b83d32");
  bodyGradient.addColorStop(1, "#762629");
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.moveTo(-2, 19);
  ctx.quadraticCurveTo(5, 4, 25, 5);
  ctx.quadraticCurveTo(47, 7, 49, 23);
  ctx.quadraticCurveTo(44, 37, 18, 35);
  ctx.quadraticCurveTo(-1, 33, -2, 19);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(240, 148, 92, 0.22)";
  ctx.beginPath();
  ctx.ellipse(23, 22, 14 + breathMotion * 0.4, 9 + breathMotion * 0.25, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 190, 126, 0.18)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(8 + i * 7, 27);
    ctx.quadraticCurveTo(10 + i * 7, 22 + breathMotion, 17 + i * 6, 17);
    ctx.stroke();
  }

  ctx.fillStyle = "#cf573b";
  ctx.beginPath();
  ctx.moveTo(39, 8);
  ctx.quadraticCurveTo(54, 3, 58, 12);
  ctx.quadraticCurveTo(59, 22, 48, 24);
  ctx.quadraticCurveTo(42, 20, 39, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e79a52";
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.lineTo(20, -10);
  ctx.lineTo(29, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#efb66a";
  ctx.beginPath();
  ctx.moveTo(20, 12);
  ctx.lineTo(27, -4);
  ctx.lineTo(33, 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#8d3328";
  ctx.beginPath();
  ctx.moveTo(9, 31);
  ctx.quadraticCurveTo(2, 42, -13, 44);
  ctx.quadraticCurveTo(-6, 34, 5, 26);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#6d211e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(17, 34);
  ctx.quadraticCurveTo(13, 43, 20, 47);
  ctx.moveTo(37, 33);
  ctx.quadraticCurveTo(34, 42, 41, 46);
  ctx.stroke();

  ctx.fillStyle = "#ffd66f";
  ctx.shadowColor = "#ffb84a";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(48, 13, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#3b1112";
  ctx.beginPath();
  ctx.arc(49, 13, 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(210, 225, 218, 0.22)";
  ctx.beginPath();
  ctx.arc(57, 18 + breathMotion, 2.5 + Math.abs(breathMotion) * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 178, 106, 0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(54, 20);
  ctx.quadraticCurveTo(47, 24, 39, 21);
  ctx.stroke();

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
          rockContactCooldown = 90;
          if (health <= 0) endGame();
        }
        return;
      }
    }
  }
}

function update(deltaSeconds) {
  if (rockContactCooldown > 0) rockContactCooldown -= 1;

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
  if (speed > player.maxSpeed) {
    player.vx = player.vx / speed * player.maxSpeed;
    player.vy = player.vy / speed * player.maxSpeed;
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
  resolveFixedObstacles(previousX, previousY);

  crystals = crystals.filter((crystal) => {
    const hit = {
      x: crystal.x - crystal.size,
      y: crystal.y - crystal.size,
      width: crystal.size * 2,
      height: crystal.size * 2
    };
    if (overlaps(player, hit)) {
      score += 10;
      scoreElement.textContent = score;
      return false;
    }
    return true;
  });

  if (crystals.length === 0) {
    crystals = Array.from({ length: 6 }, () => ({ ...randomPoint(30), size: 13 }));
  }

  rocks.forEach((rock) => {
    const dx = player.x + player.width / 2 - rock.x;
    const dy = player.y + player.height / 2 - rock.y;
    if (rockContactCooldown === 0 && Math.hypot(dx, dy) < rock.radius + 20) {
      health -= 1;
      healthElement.textContent = Math.max(0, health);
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

function draw() {
  drawCave();
  drawSleepingDragon();
  drawFixedObstacles();
  crystals.forEach(drawCrystal);
  rocks.forEach(drawRock);
  drawDragon();
}

function loop(time) {
  if (!running) return;
  const elapsed = time - lastTime;
  if (elapsed >= 8) {
    const deltaSeconds = Math.min((elapsed || 16) / 1000, 0.05);
    update(deltaSeconds);
    draw();
    lastTime = time;
  }
  if (running) requestAnimationFrame(loop);
}

function endGame() {
  running = false;
  startScreen.classList.remove("hidden");
  startScreen.querySelector("h2").textContent = "The cave wins!";
  startScreen.querySelector("p").textContent = `Final score: ${score}`;
  startButton.textContent = "Try Again";
}

startButton.addEventListener("click", () => {
  resetGame();
  startScreen.classList.add("hidden");
  startScreen.querySelector("h2").textContent = "Enter the Dragon Cave";
  startScreen.querySelector("p").textContent = "Collect crystals and dodge the cave rocks.";
  startButton.textContent = "Start Adventure";
  running = true;
  lastTime = performance.now();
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

resetGame();
draw();
