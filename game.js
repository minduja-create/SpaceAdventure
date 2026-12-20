
"use strict";

// ==========================================
// ASTRODASH - 100 LEVEL SPACE ADVENTURE GAME
// ==========================================

// Canvas and HTML elements
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelText = document.getElementById("level");
const starsText = document.getElementById("stars");
const scoreText = document.getElementById("score");

const progressBar = document.getElementById("progressBar");
const goalText = document.getElementById("goalText");

const restartBtn = document.getElementById("restartBtn");
const nextBtn = document.getElementById("nextBtn");
const gameButtons = document.getElementById("gameButtons");

// Game settings
const WIDTH = 360;
const HEIGHT = 600;
const TOTAL_LEVELS = 100;

const STORAGE_KEY = "astrodash_unlocked_level";

// Colours
const SHIP_COLORS = [
    "#00e5ff", "#ff4d9d", "#ffbe0b",
    "#a855f7", "#39ff88", "#ff7043",
    "#ffffff", "#448aff", "#ff3d3d",
    "#e0ff4f"
];

const ASTEROID_COLORS = [
    "#aeb8c5", "#bd70ff", "#ff4d4d",
    "#45e68a", "#ff9f43", "#38bdf8",
    "#ffcc33", "#e879f9", "#ff4fa3"
];

const ENVIRONMENT_COLORS = [
    "#071b3d", "#102c60", "#260747",
    "#5b2185", "#390b19", "#851d35",
    "#073d32", "#116b50", "#54220a",
    "#a84a13", "#071d4c", "#164b8e",
    "#10203d", "#405080", "#160d29",
    "#3c245d", "#073d42", "#087c80",
    "#21052f", "#800d45"
];

// ==========================================
// GAME VARIABLES
// ==========================================

let level = 1;
let unlockedLevel = loadProgress();

let starsCollected = 0;
let score = 0;
let targetStars = 5;

let asteroids = [];
let stars = [];

let environment = null;
let spaceship = null;

let gameOver = false;
let levelComplete = false;

let animationId = null;
let lastTime = 0;
let asteroidTimer = 0;

let pointerActive = false;

const player = {
    x: WIDTH / 2,
    y: HEIGHT - 75,
    width: 34,
    height: 42,
    speed: 6
};

const keys = {
    left: false,
    right: false
};

// ==========================================
// LOAD AND SAVE PROGRESS
// ==========================================

function loadProgress() {
    const saved = Number(localStorage.getItem(STORAGE_KEY)) || 1;

    return Math.max(1, Math.min(TOTAL_LEVELS, saved));
}

function saveProgress() {
    localStorage.setItem(STORAGE_KEY, unlockedLevel);
}

// ==========================================
// RANDOM NUMBER GENERATOR
// ==========================================

function random(min, max) {
    return Math.random() * (max - min) + min;
}

function randomInteger(min, max) {
    return Math.floor(random(min, max + 1));
}

// ==========================================
// CREATE UNIQUE ENVIRONMENT FOR EACH LEVEL
// ==========================================

function createEnvironment(levelNumber) {

    const paletteIndex = (levelNumber - 1) % ENVIRONMENT_COLORS.length;

    const baseColor = ENVIRONMENT_COLORS[paletteIndex];

    const planetCount = 1 + (levelNumber % 3);

    const planets = [];

    for (let i = 0; i < planetCount; i++) {

        planets.push({
            x: random(35, WIDTH - 35),
            y: random(60, HEIGHT - 180),
            radius: random(18, 48),
            color: SHIP_COLORS[randomInteger(0, SHIP_COLORS.length - 1)],
            ring: Math.random() > 0.5
        });

    }

    const backgroundStars = [];

    const starCount = 45 + levelNumber * 2;

    for (let i = 0; i < starCount; i++) {

        backgroundStars.push({
            x: random(0, WIDTH),
            y: random(0, HEIGHT),
            size: random(0.5, 2.2),
            speed: random(10, 35) + levelNumber * 0.15,
            alpha: random(0.3, 1)
        });

    }

    return {
        baseColor,
        planets,
        backgroundStars
    };
}

// ==========================================
// RANDOM SPACESHIP
// ==========================================

function createRandomSpaceship() {

    return {
        color: SHIP_COLORS[
            randomInteger(0, SHIP_COLORS.length - 1)
        ],

        wingStyle: randomInteger(1, 4),

        flameColor: random() > 0.5 ? "#ff9d00" : "#00e5ff"
    };

}

// ==========================================
// DRAW BACKGROUND
// ==========================================

function drawBackground(deltaTime) {

    const gradient = ctx.createLinearGradient(
        0, 0, WIDTH, HEIGHT
    );

    gradient.addColorStop(0, environment.baseColor);
    gradient.addColorStop(1, "#030712");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Planets
    environment.planets.forEach(planet => {

        ctx.save();

        if (planet.ring) {

            ctx.strokeStyle = planet.color;
            ctx.lineWidth = 3;

            ctx.beginPath();

            ctx.ellipse(
                planet.x,
                planet.y,
                planet.radius * 1.6,
                planet.radius * 0.4,
                -0.3,
                0,
                Math.PI * 2
            );

            ctx.stroke();

        }

        const planetGradient = ctx.createRadialGradient(
            planet.x - planet.radius * 0.3,
            planet.y - planet.radius * 0.3,
            2,
            planet.x,
            planet.y,
            planet.radius
        );

        planetGradient.addColorStop(0, "#ffffff");
        planetGradient.addColorStop(0.2, planet.color);
        planetGradient.addColorStop(1, "#111827");

        ctx.fillStyle = planetGradient;

        ctx.beginPath();

        ctx.arc(
            planet.x,
            planet.y,
            planet.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();

    });

    // Moving background stars
    environment.backgroundStars.forEach(star => {

        star.y += star.speed * deltaTime / 1000;

        if (star.y > HEIGHT) {
            star.y = 0;
            star.x = random(0, WIDTH);
        }

        ctx.globalAlpha = star.alpha;
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();

        ctx.arc(
            star.x,
            star.y,
            star.size,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

    ctx.globalAlpha = 1;
}

// ==========================================
// DRAW SPACESHIP
// ==========================================

function drawPlayer() {

    ctx.save();

    ctx.translate(player.x, player.y);

    // Engine flame
    ctx.fillStyle = spaceship.flameColor;

    ctx.beginPath();

    ctx.moveTo(-7, 17);
    ctx.lineTo(0, random(26, 38));
    ctx.lineTo(7, 17);

    ctx.closePath();
    ctx.fill();

    // Spaceship wings
    ctx.fillStyle = spaceship.color;

    ctx.beginPath();

    if (spaceship.wingStyle === 1) {

        ctx.moveTo(-10, 5);
        ctx.lineTo(-25, 19);
        ctx.lineTo(-12, 17);

    } else if (spaceship.wingStyle === 2) {

        ctx.moveTo(-12, 4);
        ctx.lineTo(-28, 10);
        ctx.lineTo(-17, 20);

    } else if (spaceship.wingStyle === 3) {

        ctx.moveTo(-10, 8);
        ctx.lineTo(-24, 25);
        ctx.lineTo(-5, 18);

    } else {

        ctx.moveTo(-10, 5);
        ctx.lineTo(-20, 20);
        ctx.lineTo(-8, 17);

    }

    ctx.closePath();
    ctx.fill();

    ctx.beginPath();

    if (spaceship.wingStyle === 1) {

        ctx.moveTo(10, 5);
        ctx.lineTo(25, 19);
        ctx.lineTo(12, 17);

    } else if (spaceship.wingStyle === 2) {

        ctx.moveTo(12, 4);
        ctx.lineTo(28, 10);
        ctx.lineTo(17, 20);

    } else if (spaceship.wingStyle === 3) {

        ctx.moveTo(10, 8);
        ctx.lineTo(24, 25);
        ctx.lineTo(5, 18);

    } else {

        ctx.moveTo(10, 5);
        ctx.lineTo(20, 20);
        ctx.lineTo(8, 17);

    }

    ctx.closePath();
    ctx.fill();

    // Main spaceship body
    ctx.fillStyle = spaceship.color;

    ctx.beginPath();

    ctx.moveTo(0, -23);
    ctx.lineTo(13, 12);
    ctx.lineTo(0, 19);
    ctx.lineTo(-13, 12);

    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#102a55";

    ctx.beginPath();

    ctx.ellipse(0, -5, 5, 9, 0, 0, Math.PI * 2);

    ctx.fill();

    ctx.restore();
}

// ==========================================
// CREATE ASTEROIDS
// ==========================================

function createAsteroid() {

    const radius = random(
        10 + level * 0.04,
        18 + level * 0.13
    );

    const speed = random(
        100 + level * 5,
        160 + level * 7
    );

    asteroids.push({

        x: random(radius, WIDTH - radius),

        y: -radius,

        radius,

        speed,

        color: ASTEROID_COLORS[
            randomInteger(0, ASTEROID_COLORS.length - 1)
        ],

        rotation: random(0, Math.PI * 2),

        rotationSpeed: random(-2, 2),

        shape: randomInteger(7, 10)

    });

}

// ==========================================
// DRAW ASTEROIDS
// ==========================================

function drawAsteroid(asteroid) {

    ctx.save();

    ctx.translate(asteroid.x, asteroid.y);
    ctx.rotate(asteroid.rotation);

    ctx.shadowBlur = 12;
    ctx.shadowColor = asteroid.color;

    ctx.fillStyle = asteroid.color;

    ctx.beginPath();

    for (let i = 0; i < asteroid.shape; i++) {

        const angle = (i / asteroid.shape) * Math.PI * 2;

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

    ctx.fillStyle = "rgba(0,0,0,0.25)";

    ctx.beginPath();

    ctx.arc(
        -asteroid.radius * 0.25,
        -asteroid.radius * 0.2,
        asteroid.radius * 0.25,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
}

// ==========================================
// CREATE COLLECTIBLE STARS
// ==========================================

function createStar() {

    stars.push({

        x: random(20, WIDTH - 20),

        y: -20,

        radius: 10,

        speed: random(90, 130) + level * 1.5,

        rotation: 0

    });

}

// ==========================================
// DRAW STARS
// ==========================================

function drawStar(star) {

    ctx.save();

    ctx.translate(star.x, star.y);
    ctx.rotate(star.rotation);

    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ffe600";

    ctx.fillStyle = "#ffe600";

    ctx.beginPath();

    for (let i = 0; i < 10; i++) {

        const angle = (i * Math.PI) / 5 - Math.PI / 2;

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

function checkCollision(a, b) {

    const dx = a.x - b.x;
    const dy = a.y - b.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    return distance < a.radius + b.radius;

}

// ==========================================
// UPDATE DISPLAY
// ==========================================

function updateDisplay() {

    levelText.textContent = level;

    starsText.textContent =
        starsCollected + " / " + targetStars;

    scoreText.textContent = score;

    goalText.textContent =
        `Collect ${targetStars} stars to complete the level`;

    const percentage = Math.min(
        100,
        (starsCollected / targetStars) * 100
    );

    progressBar.style.width = percentage + "%";

}

// ==========================================
// GAME OVER
// ==========================================

function endGame() {

    if (gameOver || levelComplete) return;

    gameOver = true;

    cancelAnimationFrame(animationId);

    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#ff4d4d";
    ctx.font = "bold 34px Arial";
    ctx.textAlign = "center";

    ctx.fillText("GAME OVER", WIDTH / 2, HEIGHT / 2 - 20);

    ctx.fillStyle = "white";
    ctx.font = "16px Arial";

    ctx.fillText(
        "Press Restart to try again",
        WIDTH / 2,
        HEIGHT / 2 + 20
    );

    // Show restart button
    gameButtons.classList.remove("level-completed");
    nextBtn.style.display = "none";
    restartBtn.style.display = "block";

}

// ==========================================
// COMPLETE LEVEL
// ==========================================

function completeLevel() {

    if (levelComplete || gameOver) return;

    levelComplete = true;

    // Unlock next level
    unlockedLevel = Math.max(
        unlockedLevel,
        Math.min(TOTAL_LEVELS, level + 1)
    );

    saveProgress();

    cancelAnimationFrame(animationId);

    // Completion overlay
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.textAlign = "center";

    ctx.fillStyle = "#ffe66d";
    ctx.font = "bold 30px Arial";

    ctx.fillText(
        "LEVEL COMPLETED!",
        WIDTH / 2,
        HEIGHT / 2 - 35
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px Arial";

    ctx.fillText(
        `Stars: ${starsCollected} / ${targetStars}`,
        WIDTH / 2,
        HEIGHT / 2 + 5
    );

    ctx.fillStyle = "#38e8ff";
    ctx.font = "15px Arial";

    if (level === TOTAL_LEVELS) {

        ctx.fillText(
            "You conquered all 100 levels!",
            WIDTH / 2,
            HEIGHT / 2 + 40
        );

        nextBtn.textContent = "🔁 Play Again";

    } else {

        ctx.fillText(
            "Next level unlocked!",
            WIDTH / 2,
            HEIGHT / 2 + 40
        );

        nextBtn.textContent = "➡️ Next Level";

    }

    // Move buttons to centre of mobile screen
    gameButtons.classList.add("level-completed");

    restartBtn.style.display = "block";
    nextBtn.style.display = "block";

}

// ==========================================
// UPDATE GAME
// ==========================================

function update(deltaTime) {

    const dt = Math.min(deltaTime / 1000, 0.04);

    // Keyboard movement
    if (keys.left) {
        player.x -= player.speed;
    }

    if (keys.right) {
        player.x += player.speed;
    }

    player.x = Math.max(
        18,
        Math.min(WIDTH - 18, player.x)
    );

    // Asteroid spawning increases with difficulty
    const asteroidInterval = Math.max(
        260,
        1050 - level * 8
    );

    asteroidTimer += deltaTime;

    if (asteroidTimer >= asteroidInterval) {

        createAsteroid();

        asteroidTimer = 0;

        // Additional asteroid chance at higher levels
        if (level >= 15 && Math.random() < 0.25) {
            createAsteroid();
        }

        if (level >= 40 && Math.random() < 0.3) {
            createAsteroid();
        }

    }

    // Move asteroids
    for (let i = asteroids.length - 1; i >= 0; i--) {

        const asteroid = asteroids[i];

        asteroid.y += asteroid.speed * dt;
        asteroid.rotation += asteroid.rotationSpeed * dt;

        const dx = player.x - asteroid.x;
        const dy = player.y - asteroid.y;

        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < asteroid.radius + 13) {

            endGame();
            return;

        }

        if (asteroid.y > HEIGHT + asteroid.radius) {

            asteroids.splice(i, 1);

        }

    }

    // Spawn collectible stars
    if (
        stars.length === 0 &&
        starsCollected < targetStars &&
        Math.random() < 0.025 + level * 0.0001
    ) {

        createStar();

    }

    // Move stars
    for (let i = stars.length - 1; i >= 0; i--) {

        const star = stars[i];

        star.y += star.speed * dt;
        star.rotation += 2 * dt;

        const dx = player.x - star.x;
        const dy = player.y - star.y;

        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < star.radius + 18) {

            starsCollected++;
            score += 10;

            stars.splice(i, 1);

            updateDisplay();

            if (starsCollected >= targetStars) {

                completeLevel();
                return;

            }

        } else if (star.y > HEIGHT + 20) {

            stars.splice(i, 1);

        }

    }

}

// ==========================================
// DRAW GAME
// ==========================================

function draw() {

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    asteroids.forEach(drawAsteroid);
    stars.forEach(drawStar);

    drawPlayer();

}

// ==========================================
// GAME LOOP
// ==========================================

function gameLoop(timestamp) {

    if (gameOver || levelComplete) return;

    const deltaTime = lastTime
        ? timestamp - lastTime
        : 16;

    lastTime = timestamp;

    drawBackground(deltaTime);

    update(deltaTime);

    if (gameOver || levelComplete) return;

    draw();

    animationId = requestAnimationFrame(gameLoop);

}

// ==========================================
// START GAME
// ==========================================

function startGame(selectedLevel) {

    cancelAnimationFrame(animationId);

    level = Math.max(
        1,
        Math.min(unlockedLevel, selectedLevel)
    );

    starsCollected = 0;
    score = 0;

    asteroids = [];
    stars = [];

    asteroidTimer = 0;

    gameOver = false;
    levelComplete = false;

    pointerActive = false;

    player.x = WIDTH / 2;
    player.y = HEIGHT - 75;

    // More stars required as levels increase
    targetStars = 5 + Math.floor((level - 1) / 5);

    // Generate a new environment and spaceship
    environment = createEnvironment(level);

    spaceship = createRandomSpaceship();

    // Reset button position
    gameButtons.classList.remove("level-completed");

    restartBtn.style.display = "block";
    nextBtn.style.display = "none";

    // Reset next button label
    nextBtn.textContent = "➡️ Next Level";

    lastTime = 0;

    updateDisplay();

    animationId = requestAnimationFrame(gameLoop);

}

// ==========================================
// BUTTON EVENTS
// ==========================================

// Restart current level
restartBtn.addEventListener("click", function () {

    startGame(level);

});

// Next level
nextBtn.addEventListener("click", function () {

    if (level < TOTAL_LEVELS) {

        startGame(level + 1);

    } else {

        // Replay after completing all 100 levels
        unlockedLevel = TOTAL_LEVELS;
        startGame(1);

    }

});

// ==========================================
// KEYBOARD CONTROLS
// ==========================================

document.addEventListener("keydown", function (event) {

    if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight"
    ) {
        event.preventDefault();
    }

    if (event.key === "ArrowLeft") {
        keys.left = true;
    }

    if (event.key === "ArrowRight") {
        keys.right = true;
    }

});

document.addEventListener("keyup", function (event) {

    if (event.key === "ArrowLeft") {
        keys.left = false;
    }

    if (event.key === "ArrowRight") {
        keys.right = false;
    }

});

// ==========================================
// MOBILE TOUCH CONTROLS
// ==========================================

function movePlayerFromPointer(event) {

    const rect = canvas.getBoundingClientRect();

    const scaleX = WIDTH / rect.width;

    const pointerX = (event.clientX - rect.left) * scaleX;

    player.x = Math.max(
        18,
        Math.min(WIDTH - 18, pointerX)
    );

}

canvas.addEventListener("pointerdown", function (event) {

    if (gameOver || levelComplete) return;

    pointerActive = true;

    canvas.setPointerCapture(event.pointerId);

    movePlayerFromPointer(event);

});

canvas.addEventListener("pointermove", function (event) {

    if (!pointerActive) return;

    movePlayerFromPointer(event);

});

canvas.addEventListener("pointerup", function () {

    pointerActive = false;

});

canvas.addEventListener("pointercancel", function () {

    pointerActive = false;

});

// ==========================================
// PREVENT UNWANTED PAGE MOVEMENT
// ==========================================

canvas.addEventListener("contextmenu", function (event) {

    event.preventDefault();

});

// ==========================================
// INITIALIZE GAME
// ==========================================

startGame(unlockedLevel);
