const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startScreen = document.getElementById("startScreen");
const startButton = document.getElementById("startButton");
const scoreElement = document.getElementById("score");
const healthElement = document.getElementById("health");

const keys = new Set();
const player = { x: 80, y: 220, width: 54, height: 38, speed: 4 };
let crystals = [];
let rocks = [];
let score = 0;
let health = 3;
let running = false;
let lastTime = 0;

function randomPoint(margin = 40) {
  return {
    x: margin + Math.random() * (canvas.width - margin * 2),
    y: margin + Math.random() * (canvas.height - margin * 2)
  };
}

function resetGame() {
  player.x = 80;
  player.y = canvas.height / 2 - player.height / 2;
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
}

function drawCave() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#171321");
  gradient.addColorStop(0.55, "#292136");
  gradient.addColorStop(1, "#151019");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(5, 4, 8, 0.75)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 110);
  ctx.lineTo(90, 65);
  ctx.lineTo(170, 118);
  ctx.lineTo(260, 52);
  ctx.lineTo(350, 100);
  ctx.lineTo(460, 42);
  ctx.lineTo(575, 112);
  ctx.lineTo(680, 48);
  ctx.lineTo(800, 100);
  ctx.lineTo(800, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#0b090e";
  ctx.fillRect(0, 0, canvas.width, 18);
  ctx.fillRect(0, canvas.height - 18, canvas.width, 18);

  ctx.fillStyle = "rgba(226, 174, 92, 0.08)";
  for (let x = 30; x < canvas.width; x += 90) {
    ctx.beginPath();
    ctx.arc(x, canvas.height - 10, 20 + (x % 35), Math.PI, 0);
    ctx.fill();
  }
}

function drawCrystal(crystal) {
  ctx.save();
  ctx.translate(crystal.x, crystal.y);
  ctx.shadowColor = "#7cecff";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#78d8ee";
  ctx.beginPath();
  ctx.moveTo(0, -crystal.size);
  ctx.lineTo(crystal.size * 0.7, 0);
  ctx.lineTo(0, crystal.size);
  ctx.lineTo(-crystal.size * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(rock) {
  ctx.fillStyle = "#55505a";
  ctx.strokeStyle = "#777180";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rock.x - rock.radius, rock.y + rock.radius * 0.4);
  ctx.lineTo(rock.x - rock.radius * 0.5, rock.y - rock.radius);
  ctx.lineTo(rock.x + rock.radius * 0.55, rock.y - rock.radius * 0.7);
  ctx.lineTo(rock.x + rock.radius, rock.y + rock.radius * 0.25);
  ctx.lineTo(rock.x + rock.radius * 0.4, rock.y + rock.radius);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawDragon() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.shadowColor = "#f14b35";
  ctx.shadowBlur = 10;

  ctx.fillStyle = "#b63f32";
  ctx.beginPath();
  ctx.ellipse(22, 20, 25, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#d76243";
  ctx.beginPath();
  ctx.moveTo(42, 10);
  ctx.lineTo(54, 3);
  ctx.lineTo(52, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e0a94c";
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.lineTo(22, -6);
  ctx.lineTo(29, 8);
  ctx.fill();

  ctx.fillStyle = "#7a251f";
  ctx.beginPath();
  ctx.moveTo(5, 28);
  ctx.lineTo(-12, 38);
  ctx.lineTo(8, 20);
  ctx.fill();

  ctx.fillStyle = "#f5cf67";
  ctx.beginPath();
  ctx.arc(45, 12, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function overlaps(a, b) {
  return a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
}

function update() {
  if (keys.has("w") || keys.has("arrowup")) player.y -= player.speed;
  if (keys.has("s") || keys.has("arrowdown")) player.y += player.speed;
  if (keys.has("a") || keys.has("arrowleft")) player.x -= player.speed;
  if (keys.has("d") || keys.has("arrowright")) player.x += player.speed;

  player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
  player.y = Math.max(18, Math.min(canvas.height - player.height - 18, player.y));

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
    if (Math.hypot(dx, dy) < rock.radius + 20) {
      health -= 1;
      healthElement.textContent = Math.max(0, health);
      player.x = 80;
      player.y = canvas.height / 2 - player.height / 2;
      rock.x = randomPoint(60).x;
      rock.y = randomPoint(60).y;

      if (health <= 0) endGame();
    }
  });
}

function draw() {
  drawCave();
  crystals.forEach(drawCrystal);
  rocks.forEach(drawRock);
  drawDragon();
}

function loop(time) {
  if (!running) return;
  const elapsed = time - lastTime;
  if (elapsed > 12) {
    update();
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
