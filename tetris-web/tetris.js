/**
 * Tetris Game - Web Version
 * A classic Tetris implementation using HTML5 Canvas
 */

// Game constants
const BLOCK_SIZE = 30;
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const COLORS = [
    '#00FFFF', // Cyan - I
    '#FFFF00', // Yellow - O
    '#800080', // Purple - T
    '#00FF00', // Green - S
    '#FF0000', // Red - Z
    '#0000FF', // Blue - J
    '#FFA500', // Orange - L
];

// Tetromino shapes (each shape has 4 rotations)
const SHAPES = [
    // I
    [
        [[0, 1], [1, 1], [2, 1], [3, 1]],
        [[2, 0], [2, 1], [2, 2], [2, 3]],
        [[0, 2], [1, 2], [2, 2], [3, 2]],
        [[1, 0], [1, 1], [1, 2], [1, 3]],
    ],
    // O
    [
        [[1, 0], [2, 0], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [1, 1], [2, 1]],
    ],
    // T
    [
        [[1, 0], [0, 1], [1, 1], [2, 1]],
        [[1, 0], [1, 1], [2, 1], [1, 2]],
        [[0, 1], [1, 1], [2, 1], [1, 2]],
        [[1, 0], [0, 1], [1, 1], [1, 2]],
    ],
    // S
    [
        [[1, 0], [2, 0], [0, 1], [1, 1]],
        [[1, 0], [1, 1], [2, 1], [2, 2]],
        [[1, 1], [2, 1], [0, 2], [1, 2]],
        [[0, 0], [0, 1], [1, 1], [1, 2]],
    ],
    // Z
    [
        [[0, 0], [1, 0], [1, 1], [2, 1]],
        [[2, 0], [1, 1], [2, 1], [1, 2]],
        [[0, 1], [1, 1], [1, 2], [2, 2]],
        [[1, 0], [0, 1], [1, 1], [0, 2]],
    ],
    // J
    [
        [[0, 0], [0, 1], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [1, 1], [1, 2]],
        [[0, 1], [1, 1], [2, 1], [2, 2]],
        [[1, 0], [1, 1], [0, 2], [1, 2]],
    ],
    // L
    [
        [[2, 0], [0, 1], [1, 1], [2, 1]],
        [[1, 0], [1, 1], [1, 2], [2, 2]],
        [[0, 1], [1, 1], [2, 1], [0, 2]],
        [[0, 0], [1, 0], [1, 1], [1, 2]],
    ],
];

/**
 * Tetromino class representing a single piece
 */
class Tetromino {
    constructor(shapeIndex) {
        this.shapeIndex = shapeIndex;
        this.rotation = 0;
        this.x = Math.floor(BOARD_WIDTH / 2) - 2;
        this.y = 0;
        this.color = COLORS[shapeIndex];
    }

    getBlocks() {
        return SHAPES[this.shapeIndex][this.rotation].map(([dx, dy]) => [
            this.x + dx,
            this.y + dy,
        ]);
    }

    rotate(direction = 1) {
        this.rotation = (this.rotation + direction + 4) % 4;
    }
}

/**
 * Board class representing the game board
 */
class Board {
    constructor() {
        this.grid = Array(BOARD_HEIGHT)
            .fill(null)
            .map(() => Array(BOARD_WIDTH).fill(null));
    }

    isValidPosition(tetromino) {
        for (const [x, y] of tetromino.getBlocks()) {
            if (x < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT) {
                return false;
            }
            if (y >= 0 && this.grid[y][x] !== null) {
                return false;
            }
        }
        return true;
    }

    lockTetromino(tetromino) {
        for (const [x, y] of tetromino.getBlocks()) {
            if (y >= 0 && y < BOARD_HEIGHT) {
                this.grid[y][x] = tetromino.color;
            }
        }
    }

    clearLines() {
        let linesCleared = 0;
        let y = BOARD_HEIGHT - 1;

        while (y >= 0) {
            if (this.grid[y].every((cell) => cell !== null)) {
                this.grid.splice(y, 1);
                this.grid.unshift(Array(BOARD_WIDTH).fill(null));
                linesCleared++;
            } else {
                y--;
            }
        }

        return linesCleared;
    }

    isGameOver() {
        return this.grid[0].some((cell) => cell !== null);
    }
}

/**
 * Main Tetris game class
 */
class TetrisGame {
    constructor() {
        this.boardCanvas = document.getElementById('board');
        this.boardCtx = this.boardCanvas.getContext('2d');
        this.nextCanvas = document.getElementById('next');
        this.nextCtx = this.nextCanvas.getContext('2d');

        this.scoreElement = document.getElementById('score');
        this.levelElement = document.getElementById('level');
        this.linesElement = document.getElementById('lines');
        this.overlay = document.getElementById('overlay');
        this.overlayTitle = document.getElementById('overlayTitle');
        this.overlayScore = document.getElementById('overlayScore');
        this.startBtn = document.getElementById('startBtn');
        this.restartBtn = document.getElementById('restartBtn');

        this.setupEventListeners();
        this.resetGame();
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.startBtn.addEventListener('click', () => this.startGame());
        this.restartBtn.addEventListener('click', () => this.startGame());

        // Touch controls for mobile
        let touchStartX = 0;
        let touchStartY = 0;

        this.boardCanvas.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        });

        this.boardCanvas.addEventListener('touchend', (e) => {
            if (!this.isRunning || this.isPaused) return;

            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            const dx = touchEndX - touchStartX;
            const dy = touchEndY - touchStartY;

            if (Math.abs(dx) < 30 && Math.abs(dy) < 30) {
                // Tap - rotate
                this.rotate();
            } else if (Math.abs(dx) > Math.abs(dy)) {
                // Horizontal swipe
                if (dx > 0) {
                    this.move(1, 0);
                } else {
                    this.move(-1, 0);
                }
            } else {
                // Vertical swipe
                if (dy > 0) {
                    this.hardDrop();
                }
            }
        });
    }

    resetGame() {
        this.board = new Board();
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.level = 1;
        this.linesCleared = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.gameOver = false;
        this.fallTime = 0;
        this.fallSpeed = 500;
        this.lastTime = 0;

        this.updateDisplay();
        this.draw();
    }

    startGame() {
        this.resetGame();
        this.currentPiece = this.newPiece();
        this.nextPiece = this.newPiece();
        this.isRunning = true;
        this.overlay.classList.add('hidden');
        this.startBtn.textContent = '게임 중...';
        this.startBtn.disabled = true;
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    newPiece() {
        return new Tetromino(Math.floor(Math.random() * SHAPES.length));
    }

    calculateScore(lines) {
        const scores = { 0: 0, 1: 100, 2: 300, 3: 500, 4: 800 };
        return (scores[lines] || 0) * this.level;
    }

    move(dx, dy) {
        if (!this.currentPiece || this.gameOver || this.isPaused) return false;

        this.currentPiece.x += dx;
        this.currentPiece.y += dy;

        if (!this.board.isValidPosition(this.currentPiece)) {
            this.currentPiece.x -= dx;
            this.currentPiece.y -= dy;
            return false;
        }

        return true;
    }

    rotate() {
        if (!this.currentPiece || this.gameOver || this.isPaused) return false;

        this.currentPiece.rotate();

        if (!this.board.isValidPosition(this.currentPiece)) {
            this.currentPiece.rotate(-1);
            return false;
        }

        return true;
    }

    hardDrop() {
        if (!this.currentPiece || this.gameOver || this.isPaused) return;

        while (this.move(0, 1)) {
            // Keep moving down
        }
        this.lockPiece();
    }

    lockPiece() {
        this.board.lockTetromino(this.currentPiece);
        const lines = this.board.clearLines();
        this.linesCleared += lines;
        this.score += this.calculateScore(lines);
        this.level = Math.floor(this.linesCleared / 10) + 1;
        this.fallSpeed = Math.max(100, 500 - (this.level - 1) * 50);

        this.currentPiece = this.nextPiece;
        this.nextPiece = this.newPiece();

        if (!this.board.isValidPosition(this.currentPiece)) {
            this.gameOver = true;
            this.isRunning = false;
            this.showGameOver();
        }

        this.updateDisplay();
    }

    showGameOver() {
        this.overlayTitle.textContent = '게임 오버';
        this.overlayScore.textContent = `점수: ${this.score}`;
        this.overlay.classList.remove('hidden');
        this.startBtn.textContent = '게임 시작';
        this.startBtn.disabled = false;
    }

    togglePause() {
        if (this.gameOver) return;

        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            this.overlayTitle.textContent = '일시정지';
            this.overlayScore.textContent = 'P를 눌러 계속하기';
            this.overlay.classList.remove('hidden');
        } else {
            this.overlay.classList.add('hidden');
            this.lastTime = performance.now();
            requestAnimationFrame((time) => this.gameLoop(time));
        }
    }

    handleKeyDown(e) {
        if (!this.isRunning) return;

        switch (e.key) {
            case 'ArrowLeft':
                this.move(-1, 0);
                break;
            case 'ArrowRight':
                this.move(1, 0);
                break;
            case 'ArrowDown':
                this.move(0, 1);
                break;
            case 'ArrowUp':
                this.rotate();
                break;
            case ' ':
                e.preventDefault();
                this.hardDrop();
                break;
            case 'p':
            case 'P':
                this.togglePause();
                break;
        }

        this.draw();
    }

    update(dt) {
        if (this.gameOver || this.isPaused) return;

        this.fallTime += dt;

        if (this.fallTime >= this.fallSpeed) {
            this.fallTime = 0;
            if (!this.move(0, 1)) {
                this.lockPiece();
            }
        }
    }

    updateDisplay() {
        this.scoreElement.textContent = this.score;
        this.levelElement.textContent = this.level;
        this.linesElement.textContent = this.linesCleared;
    }

    drawBlock(ctx, x, y, color, size = BLOCK_SIZE) {
        ctx.fillStyle = color;
        ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);

        // Add highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(x * size + 1, y * size + 1, size - 2, 4);
        ctx.fillRect(x * size + 1, y * size + 1, 4, size - 2);

        // Add shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(x * size + size - 5, y * size + 1, 4, size - 2);
        ctx.fillRect(x * size + 1, y * size + size - 5, size - 2, 4);
    }

    draw() {
        // Clear board
        this.boardCtx.fillStyle = '#0a0a1a';
        this.boardCtx.fillRect(0, 0, this.boardCanvas.width, this.boardCanvas.height);

        // Draw grid lines
        this.boardCtx.strokeStyle = 'rgba(74, 158, 255, 0.1)';
        for (let x = 0; x <= BOARD_WIDTH; x++) {
            this.boardCtx.beginPath();
            this.boardCtx.moveTo(x * BLOCK_SIZE, 0);
            this.boardCtx.lineTo(x * BLOCK_SIZE, this.boardCanvas.height);
            this.boardCtx.stroke();
        }
        for (let y = 0; y <= BOARD_HEIGHT; y++) {
            this.boardCtx.beginPath();
            this.boardCtx.moveTo(0, y * BLOCK_SIZE);
            this.boardCtx.lineTo(this.boardCanvas.width, y * BLOCK_SIZE);
            this.boardCtx.stroke();
        }

        // Draw locked blocks
        for (let y = 0; y < BOARD_HEIGHT; y++) {
            for (let x = 0; x < BOARD_WIDTH; x++) {
                if (this.board.grid[y][x]) {
                    this.drawBlock(this.boardCtx, x, y, this.board.grid[y][x]);
                }
            }
        }

        // Draw ghost piece
        if (this.currentPiece && !this.gameOver) {
            const ghost = new Tetromino(this.currentPiece.shapeIndex);
            ghost.x = this.currentPiece.x;
            ghost.y = this.currentPiece.y;
            ghost.rotation = this.currentPiece.rotation;

            while (this.board.isValidPosition(ghost)) {
                ghost.y++;
            }
            ghost.y--;

            for (const [x, y] of ghost.getBlocks()) {
                if (y >= 0) {
                    this.boardCtx.fillStyle = 'rgba(255, 255, 255, 0.2)';
                    this.boardCtx.fillRect(
                        x * BLOCK_SIZE + 1,
                        y * BLOCK_SIZE + 1,
                        BLOCK_SIZE - 2,
                        BLOCK_SIZE - 2
                    );
                }
            }
        }

        // Draw current piece
        if (this.currentPiece && !this.gameOver) {
            for (const [x, y] of this.currentPiece.getBlocks()) {
                if (y >= 0) {
                    this.drawBlock(this.boardCtx, x, y, this.currentPiece.color);
                }
            }
        }

        // Draw next piece preview
        this.nextCtx.fillStyle = '#0a0a1a';
        this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);

        if (this.nextPiece) {
            const previewSize = 25;
            for (const [dx, dy] of SHAPES[this.nextPiece.shapeIndex][0]) {
                this.nextCtx.fillStyle = this.nextPiece.color;
                this.nextCtx.fillRect(
                    dx * previewSize + 10,
                    dy * previewSize + 10,
                    previewSize - 2,
                    previewSize - 2
                );
            }
        }
    }

    gameLoop(currentTime) {
        if (!this.isRunning || this.isPaused) return;

        const dt = currentTime - this.lastTime;
        this.lastTime = currentTime;

        this.update(dt);
        this.draw();

        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TetrisGame();
});
