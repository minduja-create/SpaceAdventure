
"use strict";

// ==========================================
// ASTRODASH - 100 LEVEL SPACE ADVENTURE
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelText = document.getElementById("level");
const starsText = document.getElementById("stars");
const scoreText = document.getElementById("score");
const progressBar = document.getElementById("progressBar");
const goalText = document.getElementById("goalText");
const requiredStarsText = document.getElementById("requiredStars");

const restartBtn = document.getElementById("restartBtn");
const nextBtn = document.getElementById("nextBtn");

const WIDTH = 360;
const HEIGHT = 600;
const TOTAL_LEVELS = 100;
const STORAGE_KEY = "astrodash_unlocked_level";

const SHIP_COLORS = [
    "#00e5ff", "#ff4d9d", "#ffbe0b", "#a855f7",
    "#39ff88", "#ff7043", "#ffffff", "#448aff"
];

const ASTEROID_COLORS = [
    "#aeb8c5", "#bd70ff", "#ff4d4d", "#45e68a",
    "#ff9f43", "#38bdf8", "#ffcc33", "#e879f9"
];

const ENVIRONMENTS = [
    ["#071b3d", "#102c60"],
    ["#260747", "#5b2185"],
    ["#390b19", "#851d35"],
    ["#073d32", "#116b50"],
    ["#54220a", "#a84a13"],
    ["#071d4c", "#164b8e"],
    ["#160d29", "#3c245d"],
    ["#073d42", "#087c80"]
];

let level = 1;
let unlockedLevel = loadProgress();

let player;
let asteroids = [];
let stars = [];
let backgroundStars = [];

let collectedStars = 0;
let score = 0;
let requiredStars = 5;

let gameOver = false;
let levelComplete = false;

let asteroidTimer = 0;
let starTimer = 0;
let lastTime = 0;

let environment;
let shipColor = "#00e5ff";
let shipWingStyle = 0;

let moveLeft = false;
let moveRight = false;
let pointerActive = false;

// ==========================================
// SAVE AND LOAD PROGRESS
// ==========================================

function loadProgress() {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(saved)
        ? Math.max(1, Math.min(TOTAL_LEVELS, saved || 1))
        : 1;
}

function saveProgress() {
    localStorage.setItem(STORAGE_KEY, String(unlockedLevel));
}

// ==========================================
// LEVEL DIFFICULTY
// ==========================================

function getRequiredStars(levelNumber) {
    // Stars increase gradually as levels become harder.
    return Math.min(30, 5 + Math.floor((levelNumber - 1) / 3));
}

function getAsteroidSettings(levelNumber) {
    return {
        // Asteroids become larger in later levels.
        minSize: 13 + Math.min(12, levelNumber * 0.12),
        maxSize: 23 + Math.min(20, levelNumber * 0.20),

        // Asteroids fall faster in later levels.
        minSpeed: 100 + levelNumber * 3,
        maxSpeed: 170 + levelNumber * 4,

        // Shorter intervals mean more asteroids.
        spawnInterval: Math.max(300, 1250 - levelNumber * 9),

        // A few levels introduce extra asteroids per wave.
        waveSize: Math.min(4, 1 + Math.floor((levelNumber - 1) / 25))
    };
}

// ==========================================
// RANDOM ENVIRONMENT
// ==========================================

function createEnvironment(levelNumber) {
    const palette = ENVIRONMENTS[(levelNumber - 1) % ENVIRONMENTS.length];

    environment = {
        top: palette[0],
        bottom: palette[1],
        planets: [],
        stars: []
    };

    const planetCount = 1 + (levelNumber % 3);

    for (let i = 0; i < planetCount; i++) {
        environment.planets.push({
            x: 35 + Math.random() * 290,
            y: 60 + Math.random() * 330,
            radius: 15 + Math.random() * 35,
            color: SHIP_COLORS[Math.floor(Math.random() * SHIP_COLORS.length)],
            ring: Math.random() > 0.5
        });
    }

    for (let i = 0; i < 65; i++) {
        environment.stars.push({
            x: Math.random() * WIDTH,
            y: Math.random() * HEIGHT,
            size: Math.random() * 2 + 0.5,
            speed: 10 + Math.random() * 25
        });
    }
}

function createRandomSpaceship() {
    shipColor = SHIP_COLORS[
        Math.floor(Math.random() * SHIP_COLORS.length)
    ];

    shipWingStyle = Math.floor(Math.random() * 4);
}

// ==========================================
// PLAYER
// ==========================================

function createPlayer() {
    player = {
        x: WIDTH / 2,
        y: HEIGHT - 75,
        width: 34,
        height: 46,
        speed: 270
    };
}

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Engine flame
    ctx.fillStyle = "#ff8c00";
    ctx.beginPath();
    ctx.moveTo(-7, 17);
    ctx.lineTo(0, 34 + Math.random() * 5);
    ctx.lineTo(7, 17);
    ctx.fill();

    ctx.fillStyle = "#fff176";
    ctx.beginPath();
    ctx.moveTo(-3, 17);
    ctx.lineTo(0, 26 + Math.random() * 4);
    ctx.lineTo(3, 17);
    ctx.fill();

    // Wings
    ctx.fillStyle = shipColor;

    if (shipWingStyle === 0) {
        ctx.beginPath();
        ctx.moveTo(-8, 5);
        ctx.lineTo(-24, 19);
        ctx.lineTo(-12, 17);
        ctx.lineTo(0, 7);
        ctx.lineTo(12, 17);
        ctx.lineTo(24, 19);
        ctx.lineTo(8, 5);
        ctx.fill();
    } else if (shipWingStyle === 1) {
        ctx.fillRect(-25, 5, 17, 13);
        ctx.fillRect(8, 5, 17, 13);
    } else if (shipWingStyle === 2) {
        ctx.beginPath();
        ctx.moveTo(-8, 7);
        ctx.lineTo(-28, 22);
        ctx.lineTo(-8, 15);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(8, 7);
        ctx.lineTo(28, 22);
        ctx.lineTo(8, 15);
        ctx.fill();
    } else {
        ctx.beginPath();
        ctx.moveTo(-8, 5);
        ctx.lineTo(-22, 22);
        ctx.lineTo(-7, 15);
        ctx.lineTo(0, 8);
        ctx.lineTo(7, 15);
        ctx.lineTo(22, 22);
        ctx.lineTo(8, 5);
        ctx.fill();
    }

    // Main spaceship body
    ctx.fillStyle = shipColor;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(13, 15);
    ctx.lineTo(0, 10);
    ctx.lineTo(-13, 15);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(0, -7, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// ==========================================
// BACKGROUND
// ==========================================

function drawBackground(delta) {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, environment.top);
    gradient.addColorStop(1, environment.bottom);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Planets
    environment.planets.forEach(planet => {
        ctx.save();

        ctx.globalAlpha = 0.45;
        ctx.fillStyle = planet.color;
        ctx.beginPath();
        ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
        ctx.fill();

        if (planet.ring) {
            ctx.strokeStyle = planet.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(
                planet.x,
                planet.y,
                planet.radius * 1.7,
                planet.radius * 0.45,
                -0.3,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        }

        ctx.restore();
    });

    // Moving background stars
    environment.stars.forEach(star => {
        star.y += star.speed * delta;

        if (star.y > HEIGHT) {
            star.y = 0;
            star.x = Math.random() * WIDTH;
        }

        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.fillRect(star.x, star.y, star.size, star.size);
    });
}

// ==========================================
// ASTEROIDS
// ==========================================

function createAsteroid() {
    const settings = getAsteroidSettings(level);

    const radius =
        settings.minSize +
        Math.random() * (settings.maxSize - settings.minSize);

    asteroids.push({
        x: radius + Math.random() * (WIDTH - radius * 2),
        y: -radius,
        radius,
        speed:
            settings.minSpeed +
            Math.random() * (settings.maxSpeed - settings.minSpeed),
        color: ASTEROID_COLORS[
            Math.floor(Math.random() * ASTEROID_COLORS.length)
        ],
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 2
    });
}

function drawAsteroid(asteroid) {
    ctx.save();

    ctx.translate(asteroid.x, asteroid.y);
    ctx.rotate(asteroid.rotation);

    ctx.shadowBlur = 12;
    ctx.shadowColor = asteroid.color;
    ctx.fillStyle = asteroid.color;

    ctx.beginPath();

    for (let i = 0; i < 9; i++) {
        const angle = (Math.PI * 2 * i) / 9;
        const variation = i % 2 === 0 ? 1 : 0.78;
        const radius = asteroid.radius * variation;

        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }

    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    ctx.arc(-asteroid.radius * 0.25, 0, asteroid.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// ==========================================
// COLLECTIBLE STARS
// ==========================================

function createStar() {
    stars.push({
        x: 20 + Math.random() * (WIDTH - 40),
        y: -20,
        radius: 10,
        speed: 100 + level * 1.5,
        rotation: 0
    });
}

function drawStar(star) {
    ctx.save();

    ctx.translate(star.x, star.y);
    ctx.rotate(star.rotation);

    ctx.fillStyle = "#ffeb3b";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ffcc00";

    ctx.beginPath();

    for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        const radius = i % 2 === 0 ? star.radius : star.radius * 0.45;

        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }

    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// ==========================================
// COLLISION DETECTION
// ==========================================

function isColliding(a, b, distance) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;

    return Math.sqrt(dx * dx + dy * dy) < distance;
}

// ==========================================
// UPDATE GAME
// ==========================================

function update(delta) {
    if (gameOver || levelComplete) return;

    // Player movement
    if (moveLeft) {
        player.x -= player.speed * delta;
    }

    if (moveRight) {
        player.x += player.speed * delta;
    }

    player.x = Math.max(25, Math.min(WIDTH - 25, player.x));

    const settings = getAsteroidSettings(level);

    // Spawn asteroid waves
    asteroidTimer += delta * 1000;

    if (asteroidTimer >= settings.spawnInterval) {
        asteroidTimer = 0;

        for (let i = 0; i < settings.waveSize; i++) {
            createAsteroid();
        }
    }

    // Spawn collectible stars
    starTimer += delta * 1000;

    if (starTimer >= 1200) {
        starTimer = 0;

        // Avoid creating unnecessary stars after the target is reached.
        if (collectedStars < requiredStars) {
            createStar();
        }
    }

    // Update asteroids
    asteroids.forEach(asteroid => {
        asteroid.y += asteroid.speed * delta;
        asteroid.rotation += asteroid.rotationSpeed * delta;

        if (
            isColliding(
                player,
                asteroid,
                asteroid.radius + 13
            )
        ) {
            endGame();
        }
    });

    asteroids = asteroids.filter(
        asteroid => asteroid.y < HEIGHT + asteroid.radius
    );

    // Update collectible stars
    stars.forEach(star => {
        star.y += star.speed * delta;
        star.rotation += 2 * delta;

        if (isColliding(player, star, star.radius + 15)) {
            star.collected = true;
            collectedStars++;
            score += 10;

            updateDisplay();

            if (collectedStars >= requiredStars) {
                completeLevel();
            }
        }
    });

    stars = stars.filter(
        star => !star.collected && star.y < HEIGHT + 30
    );
}

// ==========================================
// DISPLAY INFORMATION ON WEBPAGE
// ==========================================

function updateDisplay() {
    levelText.textContent = level;
    starsText.textContent = collectedStars;
    scoreText.textContent = score;

    // Show the required number of stars clearly.
    if (requiredStarsText) {
        requiredStarsText.textContent =
            `Stars needed: ${requiredStars}`;
    }

    if (goalText) {
        goalText.textContent =
            `Collect ${requiredStars} stars to complete this level`;
    }

    if (progressBar) {
        const percentage = Math.min(
            100,
            (collectedStars / requiredStars) * 100
        );

        progressBar.style.width = percentage + "%";
    }
}

// ==========================================
// GAME OVER
// ==========================================

function endGame() {
    if (gameOver || levelComplete) return;

    gameOver = true;
    nextBtn.style.display = "none";

    drawOverlay(
        "GAME OVER!",
        "You hit an asteroid!",
        "Press Restart to try again"
    );
}

// ==========================================
// LEVEL COMPLETED
// ==========================================

function completeLevel() {
    if (levelComplete) return;

    levelComplete = true;

    if (level < TOTAL_LEVELS) {
        unlockedLevel = Math.max(unlockedLevel, level + 1);
        saveProgress();

        nextBtn.textContent = "Next Level";
        nextBtn.style.display = "inline-block";
    } else {
        nextBtn.textContent = "Play Again";
        nextBtn.style.display = "inline-block";
    }

    drawOverlay(
        "LEVEL COMPLETED!",
        `You collected ${collectedStars} stars!`,
        level === TOTAL_LEVELS
            ? "Congratulations! You completed all 100 levels!"
            : "Get ready for the next challenge!"
    );
}

// ==========================================
// GAME OVER / COMPLETION MESSAGE
// ==========================================

function drawOverlay(title, message, instruction) {
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.textAlign = "center";

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 25px Arial";
    ctx.fillText(title, WIDTH / 2, HEIGHT / 2 - 55);

    ctx.font = "16px Arial";
    ctx.fillText(message, WIDTH / 2, HEIGHT / 2 - 15);

    ctx.font = "13px Arial";
    ctx.fillText(instruction, WIDTH / 2, HEIGHT / 2 + 20);

    ctx.textAlign = "left";
}

// ==========================================
// DRAW GAME
// ==========================================

function draw(delta) {
    drawBackground(delta);

    asteroids.forEach(drawAsteroid);
    stars.forEach(drawStar);

    drawPlayer();

    if (gameOver) {
        drawOverlay(
            "GAME OVER!",
            "You hit an asteroid!",
            "Press Restart to try again"
        );
    }

    if (levelComplete) {
        drawOverlay(
            "LEVEL COMPLETED!",
            `You collected ${collectedStars} stars!`,
            level === TOTAL_LEVELS
                ? "You completed all 100 levels!"
                : "Press Next Level to continue"
        );
    }
}

// ==========================================
// GAME LOOP
// ==========================================

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;

    const delta = Math.min((timestamp - lastTime) / 1000, 0.04);
    lastTime = timestamp;

    update(delta);
    draw(delta);

    requestAnimationFrame(gameLoop);
}

// ==========================================
// START / RESTART LEVEL
// ==========================================

function startGame(selectedLevel) {
    level = Math.max(1, Math.min(TOTAL_LEVELS, selectedLevel));

    collectedStars = 0;
    score = 0;

    requiredStars = getRequiredStars(level);

    asteroids = [];
    stars = [];

    asteroidTimer = 0;
    starTimer = 0;

    gameOver = false;
    levelComplete = false;

    moveLeft = false;
    moveRight = false;
    pointerActive = false;

    createPlayer();
    createEnvironment(level);
    createRandomSpaceship();

    nextBtn.style.display = "none";

    updateDisplay();
}

// ==========================================
// BUTTONS
// ==========================================

restartBtn.addEventListener("click", () => {
    startGame(level);
});

nextBtn.addEventListener("click", () => {
    if (level < TOTAL_LEVELS) {
        startGame(level + 1);
    } else {
        startGame(1);
    }
});

// ==========================================
// MOUSE AND TOUCH CONTROLS
// ==========================================

function movePlayerToPointer(event) {
    if (gameOver || levelComplete) return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = WIDTH / rect.width;
    const pointerX = (event.clientX - rect.left) * scaleX;

    player.x = Math.max(25, Math.min(WIDTH - 25, pointerX));
}

canvas.addEventListener("pointerdown", event => {
    if (gameOver || levelComplete) return;

    pointerActive = true;

    if (canvas.setPointerCapture) {
        canvas.setPointerCapture(event.pointerId);
    }

    movePlayerToPointer(event);
});

canvas.addEventListener("pointermove", event => {
    if (pointerActive) {
        movePlayerToPointer(event);
    }
});

canvas.addEventListener("pointerup", () => {
    pointerActive = false;
});

canvas.addEventListener("pointercancel", () => {
    pointerActive = false;
});

// ==========================================
// KEYBOARD CONTROLS
// ==========================================

document.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        moveLeft = true;
        event.preventDefault();
    }

    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        moveRight = true;
        event.preventDefault();
    }
});

document.addEventListener("keyup", event => {
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        moveLeft = false;
    }

    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        moveRight = false;
    }
});

// ==========================================
// START GAME
// ==========================================

startGame(unlockedLevel);
requestAnimationFrame(gameLoop);
