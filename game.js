// game/game.js

// --- Canvas Setup ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let TILE_SIZE; // Size of each tile in pixels (will be dynamic)

// --- Game Constants ---
const MAP_WIDTH = 40; // Number of tiles wide
const MAP_HEIGHT = 25; // Number of tiles high

// Colors
const COLOR_WALL = '#555';
const COLOR_FLOOR = '#BBB';
const COLOR_COLLECTIBLE = 'yellow';

// --- Game State ---
let gameMap = [];
let player = {};
let enemies = [];
let collectibles = [];
let fireTiles = [];
let stairs = {};
let itemsForSale = [];

let isGameOver = false;
let isLevelCleared = false;
let score = 0;
let gameTick = 0;
let level = 1;

let offsetX = 0; // For centering the map
let offsetY = 0;

const masterStoreItems = [
    { name: "Speed Up", cost: 150, emoji: '💨', effect: 'speed', description: 'Enemies move half as often.' },
    { name: "+Gold", cost: 150, emoji: '💰', effect: 'gold', description: 'More coins will spawn.' },
    { name: "Demon Fighter", cost: 150, emoji: '💪', effect: 'size', description: 'Become larger and more powerful.' },
    { name: "Fire Spread", cost: 150, emoji: '🔥', effect: 'fire', description: 'Leave a trail of fire for 5 steps.' },
    { name: "Goop", cost: 150, emoji: '🦠', effect: 'goop', description: 'Slows enemies down even more.' },
    { name: "Pirate Hat", cost: 150, emoji: '👒', effect: 'hat', description: 'A cosmetic pirate hat.' },
    { name: "4 Square", cost: 150, emoji: '👟', effect: 'move', description: 'Move 4 tiles at once.' },
    { name: "Monster-", cost: 150, emoji: '📉', effect: 'monster', description: 'Fewer monsters will spawn.' }
];

function initializePlayer() {
    player = {
        x: 0, y: 0, char: '🤠', lives: 3, invincibilityFrames: 0,
        speedUpgrade: false, goldBonus: 0, sizeModifier: 1.0, fireTrail: 0,
        enemyMoveDelayModifier: 1, moveDistance: 1, monsterBonus: 0
    };
}


// --- Setup Functions ---

function adjustCanvasAndTileSize() {
    const availableWidth = window.innerWidth;
    const availableHeight = window.innerHeight;
    const tileScaleX = availableWidth / MAP_WIDTH;
    const tileScaleY = availableHeight / MAP_HEIGHT;

    TILE_SIZE = Math.floor(Math.min(tileScaleX, tileScaleY));
    if (TILE_SIZE < 10) TILE_SIZE = 10;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    offsetX = (availableWidth - (MAP_WIDTH * TILE_SIZE)) / 2;
    offsetY = (availableHeight - (MAP_HEIGHT * TILE_SIZE)) / 2;
}

function setupLevel() {
    isLevelCleared = false;
    stairs.visible = false;
    fireTiles = [];
    gameTick = 0;

    if (level % 5 === 0) {
        generateStore();
        return;
    }

    // Dungeon Generation
    for (let y = 0; y < MAP_HEIGHT; y++) {
        gameMap[y] = [];
        for (let x = 0; x < MAP_WIDTH; x++) gameMap[y][x] = 1;
    }
    let walker = { x: Math.floor(MAP_WIDTH / 2), y: Math.floor(MAP_HEIGHT / 2) };
    let floorsCarved = 0;
    while (floorsCarved < (MAP_WIDTH * MAP_HEIGHT * 0.4)) {
        if (gameMap[walker.y][walker.x] === 1) {
            gameMap[walker.y][walker.x] = 0;
            floorsCarved++;
        }
        const direction = Math.floor(Math.random() * 4);
        switch (direction) {
            case 0: walker.y = Math.max(1, walker.y - 1); break;
            case 1: walker.y = Math.min(MAP_HEIGHT - 2, walker.y + 1); break;
            case 2: walker.x = Math.max(1, walker.x - 1); break;
            case 3: walker.x = Math.min(MAP_WIDTH - 2, walker.x + 1); break;
        }
    }

    // Place Player, Enemies, Collectibles
    placeEntity(player);
    
    enemies = [];
    const numEnemies = Math.max(1, 3 + level + player.monsterBonus);
    for (let i = 0; i < numEnemies; i++) {
        const monsterEmojis = ['👹', '👺', '👾', '👻', '💀'];
        const newEnemy = { char: monsterEmojis[Math.floor(Math.random() * monsterEmojis.length)] };
        placeEntity(newEnemy, [player, ...enemies]);
        enemies.push(newEnemy);
    }

    collectibles = [];
    const numCollectibles = 8 + player.goldBonus;
    for (let i = 0; i < numCollectibles; i++) {
        const newCollectible = { type: 'treasure', color: COLOR_COLLECTIBLE };
        placeEntity(newCollectible, [player, ...enemies, ...collectibles]);
        collectibles.push(newCollectible);
    }
}

function generateStore() {
    for (let y = 0; y < MAP_HEIGHT; y++) {
        gameMap[y] = [];
        for (let x = 0; x < MAP_WIDTH; x++) gameMap[y][x] = 1;
    }
    const roomStartX = 5, roomEndX = MAP_WIDTH - 6;
    const roomStartY = 5, roomEndY = MAP_HEIGHT - 6;
    for (let y = roomStartY; y < roomEndY; y++) {
        for (let x = roomStartX; x < roomEndX; x++) gameMap[y][x] = 0;
    }

    player.x = Math.floor(MAP_WIDTH / 2);
    player.y = roomEndY - 2;

    stairs = { x: roomEndX - 1, y: roomEndY - 1, visible: true };

    itemsForSale = [];
    const shuffled = [...masterStoreItems].sort(() => 0.5 - Math.random());
    for (let i = 0; i < 3 && i < shuffled.length; i++) {
        const item = { ...shuffled[i] };
        item.x = roomStartX + 3 + (i * 6);
        item.y = roomStartY + 3;
        itemsForSale.push(item);
    }
    
    enemies = [];
    collectibles = [];
}

function placeEntity(entity, otherEntities = []) {
    let placed = false;
    while (!placed) {
        const randX = Math.floor(Math.random() * MAP_WIDTH);
        const randY = Math.floor(Math.random() * MAP_HEIGHT);
        const isOccupied = otherEntities.some(e => e.x === randX && e.y === randY);
        if (gameMap[randY] && gameMap[randY][randX] === 0 && !isOccupied) {
            entity.x = randX;
            entity.y = randY;
            placed = true;
        }
    }
}

function spawnStairs() {
    stairs.visible = true;
    placeEntity(stairs, [player, ...enemies, ...collectibles]);
}

// --- Drawing Functions ---

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(offsetX, offsetY);

    drawMap();
    if (level % 5 === 0) {
        drawStore();
    } else {
        drawDungeon();
    }
    
    ctx.restore();
    drawUI();
    
    if (isGameOver) drawGameOver();
}

function drawDungeon() {
    drawStairs();
    drawFire();
    drawCollectibles();
    drawEnemies();
    drawPlayer();
}

function drawStore() {
    drawStairs();
    itemsForSale.forEach(item => {
        ctx.font = `${TILE_SIZE * 1.2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.emoji, item.x * TILE_SIZE + TILE_SIZE / 2, item.y * TILE_SIZE + TILE_SIZE / 2);
    });
    drawPlayer();
}

function drawUI() {
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${score}`, 10, 30);
    ctx.fillText(`Level: ${level}`, 10, 60);
    ctx.fillText(`Lives: ${player.lives}`, 10, 90);

    if (level % 5 === 0) {
        ctx.textAlign = 'center';
        ctx.font = '24px Arial';
        ctx.fillText('WELCOME TO THE SHOP!', canvas.width / 2, 50);
        itemsForSale.forEach((item, i) => {
             ctx.fillText(`${item.name}: ${item.description} (${item.cost} coins)`, canvas.width / 2, 100 + i * 30);
        });
    }
}

function drawGameOver() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);
}

function drawMap() {
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            ctx.fillStyle = gameMap[y][x] === 1 ? COLOR_WALL : COLOR_FLOOR;
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
    }
}

function drawStairs() {
    if (stairs.visible) {
        ctx.font = `${TILE_SIZE}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🪜', stairs.x * TILE_SIZE + TILE_SIZE / 2, stairs.y * TILE_SIZE + TILE_SIZE / 2);
    }
}

function drawPlayer() {
    if (player.invincibilityFrames > 0 && gameTick % 10 < 5) return; // Flash effect

    const size = TILE_SIZE * player.sizeModifier;
    ctx.font = `${size * 0.8}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(player.char, player.x * TILE_SIZE + TILE_SIZE / 2, player.y * TILE_SIZE + TILE_SIZE / 2);

    if (player.char !== '🏴‍☠️') { // Don't draw sword/shield if pirate
        ctx.fillStyle = 'silver';
        ctx.fillRect(player.x * TILE_SIZE + size * 0.7, player.y * TILE_SIZE + size * 0.1, 4 * player.sizeModifier, 12 * player.sizeModifier);
        ctx.fillStyle = 'brown';
        ctx.beginPath();
        ctx.arc(player.x * TILE_SIZE + size * 0.3, player.y * TILE_SIZE + size * 0.5, size * 0.2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawEnemies() {
    ctx.font = `${TILE_SIZE * 0.8}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    enemies.forEach(enemy => {
        ctx.fillText(enemy.char, enemy.x * TILE_SIZE + TILE_SIZE / 2, enemy.y * TILE_SIZE + TILE_SIZE / 2);
    });
}

function drawCollectibles() {
    ctx.fillStyle = COLOR_COLLECTIBLE;
    collectibles.forEach(collectible => {
        ctx.beginPath();
        ctx.moveTo(collectible.x * TILE_SIZE + TILE_SIZE / 2, collectible.y * TILE_SIZE + TILE_SIZE / 4);
        ctx.lineTo(collectible.x * TILE_SIZE + TILE_SIZE * 3/4, collectible.y * TILE_SIZE + TILE_SIZE / 2);
        ctx.lineTo(collectible.x * TILE_SIZE + TILE_SIZE / 2, collectible.y * TILE_SIZE + TILE_SIZE * 3/4);
        ctx.lineTo(collectible.x * TILE_SIZE + TILE_SIZE / 4, collectible.y * TILE_SIZE + TILE_SIZE / 2);
        ctx.closePath();
        ctx.fill();
    });
}

function drawFire() {
    ctx.font = `${TILE_SIZE * 0.8}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fireTiles.forEach(tile => {
        ctx.globalAlpha = tile.duration / 120; // Fade out
        ctx.fillText('🔥', tile.x * TILE_SIZE + TILE_SIZE / 2, tile.y * TILE_SIZE + TILE_SIZE / 2);
        ctx.globalAlpha = 1.0;
    });
}

// --- Game Loop ---

function gameLoop() {
    update();
    draw();
    if (!isGameOver) {
        requestAnimationFrame(gameLoop);
    }
}

function update() {
    gameTick++;
    if (player.invincibilityFrames > 0) player.invincibilityFrames--;
    
    // Fire logic
    fireTiles.forEach(tile => {
        tile.duration--;
        const enemyIndex = enemies.findIndex(e => e.x === tile.x && e.y === tile.y);
        if (enemyIndex !== -1) {
            enemies.splice(enemyIndex, 1);
            score += 5;
            checkWinCondition();
        }
    });
    fireTiles = fireTiles.filter(tile => tile.duration > 0);

    // Enemy movement (only in dungeons)
    if (level % 5 !== 0) {
        const enemyMoveDelay = 30 * player.enemyMoveDelayModifier;
        if (gameTick % enemyMoveDelay === 0) {
            enemies.forEach(enemy => {
                let dx = player.x - enemy.x;
                let dy = player.y - enemy.y;
                // Simple chase AI
                let moved = false;
                if (Math.abs(dx) > Math.abs(dy)) {
                    let nextX = enemy.x + Math.sign(dx);
                    if (nextX >= 0 && nextX < MAP_WIDTH && gameMap[enemy.y][nextX] === 0) { 
                        enemy.x = nextX; 
                        moved = true; 
                    }
                } else if (dy !== 0) {
                    let nextY = enemy.y + Math.sign(dy);
                    if (nextY >= 0 && nextY < MAP_HEIGHT && gameMap[nextY][enemy.x] === 0) { 
                        enemy.y = nextY; 
                        moved = true; 
                    }
                }

                // Collision with player
                if (enemy.x === player.x && enemy.y === player.y && player.invincibilityFrames === 0) {
                    player.lives--;
                    player.invincibilityFrames = 120;
                    if (player.lives <= 0) isGameOver = true;
                }
            });
        }
    }
}

// --- Input Handling ---

window.addEventListener('keydown', (e) => {
    if (isGameOver) return;

    if (e.code === 'Space' && level % 5 !== 0) {
        e.preventDefault();
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (dx === 0 && dy === 0) continue;
                const enemyIndex = enemies.findIndex(enemy => enemy.x === player.x + dx && enemy.y === player.y + dy);
                if (enemyIndex !== -1) {
                    enemies.splice(enemyIndex, 1);
                    score += 5;
                    checkWinCondition();
                }
            }
        }
        return;
    }
    
    let dx = 0, dy = 0;
    switch (e.key) {
        case 'w': case 'ArrowUp': dy = -1; e.preventDefault(); break;
        case 's': case 'ArrowDown': dy = 1; e.preventDefault(); break;
        case 'a': case 'ArrowLeft': dx = -1; e.preventDefault(); break;
        case 'd': case 'ArrowRight': dx = 1; e.preventDefault(); break;
        default: return;
    }

    const oldX = player.x;
    const oldY = player.y;
    let moved = false;

    for (let i = 0; i < player.moveDistance; i++) {
        let proposedX = player.x + dx;
        let proposedY = player.y + dy;

        if (stairs.visible && proposedX === stairs.x && proposedY === stairs.y) {
            level++;
            setupLevel();
            return;
        }

        if (proposedX < 0 || proposedX >= MAP_WIDTH || proposedY < 0 || proposedY >= MAP_HEIGHT || gameMap[proposedY][proposedX] === 1) break;
        if (level % 5 !== 0 && enemies.some(enemy => enemy.x === proposedX && enemy.y === proposedY)) break;

        player.x = proposedX;
        player.y = proposedY;
        moved = true;
        
        if (level % 5 === 0) { // Store logic
            const itemIndex = itemsForSale.findIndex(item => item.x === player.x && item.y === player.y);
            if (itemIndex !== -1) {
                const item = itemsForSale[itemIndex];
                if (score >= item.cost) {
                    score -= item.cost;
                    switch(item.effect) {
                        case 'speed': player.speedUpgrade = true; break; // Note: 'goop' is the active effect now
                        case 'gold': player.goldBonus += 2; break;
                        case 'size': player.sizeModifier += 0.2; break;
                        case 'fire': player.fireTrail += 5; break;
                        case 'goop': player.enemyMoveDelayModifier *= 2; break;
                        case 'hat': player.char = '🏴‍☠️'; break;
                        case 'move': player.moveDistance = 4; break;
                        case 'monster': player.monsterBonus--; break;
                    }
                    itemsForSale.splice(itemIndex, 1);
                }
            }
        } else { // Dungeon logic
            const collectibleIndex = collectibles.findIndex(c => c.x === player.x && c.y === player.y);
            if (collectibleIndex !== -1) {
                collectibles.splice(collectibleIndex, 1);
                score += 10;
                checkWinCondition();
            }
        }
    }

    if (moved && player.fireTrail > 0 && level % 5 !== 0) {
        fireTiles.push({ x: oldX, y: oldY, duration: 120 });
        player.fireTrail--;
    }
});

function checkWinCondition() {
    if (level % 5 !== 0 && !isLevelCleared && (enemies.length === 0 || collectibles.length === 0)) {
        isLevelCleared = true;
        spawnStairs();
    }
}

// --- Start Game ---
window.addEventListener('resize', adjustCanvasAndTileSize);
initializePlayer();
adjustCanvasAndTileSize();
setupLevel();
gameLoop();