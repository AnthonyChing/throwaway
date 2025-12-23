// Game state
let particles = [];
let canvas, ctx;
let animationId = null;
let gameRunning = false;
let speed = 2;
let particleSize = 30;
let conversionCounters = {
    ROCK: 0,
    PAPER: 0,
    SCISSORS: 0
};

// Particle types
const TYPES = {
    ROCK: { emoji: '🪨', name: 'Rock' },
    PAPER: { emoji: '📄', name: 'Paper' },
    SCISSORS: { emoji: '✂️', name: 'Scissors' }
};

// Particle class
class Particle {
    constructor(type, x, y) {
        this.type = type;
        this.x = x;
        this.y = y;
        this.size = particleSize;
        // Random direction
        const angle = Math.random() * Math.PI * 2;
        this.baseSpeed = 2;
        this.vx = Math.cos(angle) * this.baseSpeed;
        this.vy = Math.sin(angle) * this.baseSpeed;
    }

    update() {
        // Update position
        this.x += this.vx * speed;
        this.y += this.vy * speed;

        // Bounce off walls with proper clamping
        if (this.x - this.size / 2 <= 0) {
            this.vx = Math.abs(this.vx);
            this.x = this.size / 2 + 1;
        } else if (this.x + this.size / 2 >= canvas.width) {
            this.vx = -Math.abs(this.vx);
            this.x = canvas.width - this.size / 2 - 1;
        }
        
        if (this.y - this.size / 2 <= 0) {
            this.vy = Math.abs(this.vy);
            this.y = this.size / 2 + 1;
        } else if (this.y + this.size / 2 >= canvas.height) {
            this.vy = -Math.abs(this.vy);
            this.y = canvas.height - this.size / 2 - 1;
        }
        
        // Ensure speed stays constant
        const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (currentSpeed > 0 && Math.abs(currentSpeed - this.baseSpeed) > 0.1) {
            this.vx = (this.vx / currentSpeed) * this.baseSpeed;
            this.vy = (this.vy / currentSpeed) * this.baseSpeed;
        }
    }

    draw() {
        ctx.font = `${this.size}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(TYPES[this.type].emoji, this.x, this.y);
    }

    collidesWith(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < (this.size / 2 + other.size / 2);
    }

    bounceOff(other) {
        // Calculate collision normal
        const dx = other.x - this.x;
        const dy = other.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) return;
        
        // Normalize
        const nx = dx / distance;
        const ny = dy / distance;
        
        // Separate particles immediately to prevent overlap
        const overlap = (this.size / 2 + other.size / 2) - distance;
        if (overlap > 0) {
            const separationX = (overlap / 2 + 1) * nx;
            const separationY = (overlap / 2 + 1) * ny;
            this.x -= separationX;
            this.y -= separationY;
            other.x += separationX;
            other.y += separationY;
        }
        
        // Simple velocity swap along collision normal (elastic collision)
        const v1n = this.vx * nx + this.vy * ny;
        const v2n = other.vx * nx + other.vy * ny;
        
        // Only bounce if approaching
        if (v1n > v2n) {
            // Swap normal components
            this.vx += (v2n - v1n) * nx;
            this.vy += (v2n - v1n) * ny;
            other.vx += (v1n - v2n) * nx;
            other.vy += (v1n - v2n) * ny;
            
            // Normalize velocities to maintain constant speed
            const speed1 = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            const speed2 = Math.sqrt(other.vx * other.vx + other.vy * other.vy);
            
            if (speed1 > 0) {
                this.vx = (this.vx / speed1) * this.baseSpeed;
                this.vy = (this.vy / speed1) * this.baseSpeed;
            }
            
            if (speed2 > 0) {
                other.vx = (other.vx / speed2) * other.baseSpeed;
                other.vy = (other.vy / speed2) * other.baseSpeed;
            }
        }
    }
}

// Initialize game
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    // Event listeners
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', resetGame);
    document.getElementById('speedControl').addEventListener('input', (e) => {
        speed = parseFloat(e.target.value);
        document.getElementById('speedValue').textContent = `${speed}x`;
    });
    
    document.getElementById('sizeControl').addEventListener('input', (e) => {
        particleSize = parseInt(e.target.value);
        document.getElementById('sizeValue').textContent = `${particleSize}px`;
        // Update size of existing particles
        particles.forEach(p => p.size = particleSize);
    });

    updateStats();
}

// Create particles based on input counts
function createParticles() {
    particles = [];
    
    const rockCount = parseInt(document.getElementById('rockCount').value) || 0;
    const paperCount = parseInt(document.getElementById('paperCount').value) || 0;
    const scissorsCount = parseInt(document.getElementById('scissorsCount').value) || 0;

    const allTypes = [
        ...Array(rockCount).fill('ROCK'),
        ...Array(paperCount).fill('PAPER'),
        ...Array(scissorsCount).fill('SCISSORS')
    ];

    // Create particles at random positions
    for (let type of allTypes) {
        const x = Math.random() * (canvas.width - 60) + 30;
        const y = Math.random() * (canvas.height - 60) + 30;
        particles.push(new Particle(type, x, y));
    }
}

// Check who wins in rock-paper-scissors
function getWinner(type1, type2) {
    if (type1 === type2) return null; // Tie
    
    if (type1 === 'ROCK' && type2 === 'SCISSORS') return type1;
    if (type1 === 'SCISSORS' && type2 === 'PAPER') return type1;
    if (type1 === 'PAPER' && type2 === 'ROCK') return type1;
    
    return type2;
}

// Handle collisions
function handleCollisions() {
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const p1 = particles[i];
            const p2 = particles[j];

            if (p1.collidesWith(p2)) {
                // Determine winner
                const winner = getWinner(p1.type, p2.type);
                
                // Convert loser
                if (winner === p1.type) {
                    p2.type = p1.type;
                    conversionCounters[p1.type]++;
                } else if (winner === p2.type) {
                    p1.type = p2.type;
                    conversionCounters[p2.type]++;
                }
                // If winner is null (tie), no conversion happens
                
                // Bounce off each other
                p1.bounceOff(p2);
            }
        }
    }
}

// Update game state
function update() {
    // Update all particles
    particles.forEach(p => p.update());
    
    // Handle collisions
    handleCollisions();
    
    // Update stats
    updateStats();
    
    // Check for victory
    checkVictory();
}

// Draw everything
function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw all particles
    particles.forEach(p => p.draw());
}

// Game loop
function gameLoop() {
    if (!gameRunning) return;
    
    update();
    draw();
    
    animationId = requestAnimationFrame(gameLoop);
}

// Update statistics
function updateStats() {
    const counts = {
        ROCK: 0,
        PAPER: 0,
        SCISSORS: 0
    };

    particles.forEach(p => {
        counts[p.type]++;
    });

    document.getElementById('rockStat').textContent = counts.ROCK;
    document.getElementById('paperStat').textContent = counts.PAPER;
    document.getElementById('scissorsStat').textContent = counts.SCISSORS;
    
    document.getElementById('rockCounter').textContent = conversionCounters.ROCK;
    document.getElementById('paperCounter').textContent = conversionCounters.PAPER;
    document.getElementById('scissorsCounter').textContent = conversionCounters.SCISSORS;
}

// Check if one type has won
function checkVictory() {
    const counts = {
        ROCK: 0,
        PAPER: 0,
        SCISSORS: 0
    };

    particles.forEach(p => {
        counts[p.type]++;
    });

    const nonZeroTypes = Object.keys(counts).filter(type => counts[type] > 0);
    
    if (nonZeroTypes.length === 1 && particles.length > 0) {
        // Victory!
        const winner = nonZeroTypes[0];
        showVictory(winner);
        gameRunning = false;
    }
}

// Show victory screen
function showVictory(winner) {
    const overlay = document.getElementById('victoryOverlay');
    const emoji = document.getElementById('victoryEmoji');
    const text = document.getElementById('victoryText');
    
    emoji.textContent = TYPES[winner].emoji;
    text.textContent = `${TYPES[winner].name} Wins!`;
    
    overlay.classList.add('show');
    
    // Hide after 5 seconds
    setTimeout(() => {
        overlay.classList.remove('show');
    }, 5000);
}

// Start the game
function startGame() {
    if (gameRunning) return;
    
    // Reset conversion counters
    conversionCounters = {
        ROCK: 0,
        PAPER: 0,
        SCISSORS: 0
    };
    
    createParticles();
    
    if (particles.length === 0) {
        alert('Please set at least one particle count!');
        return;
    }
    
    gameRunning = true;
    gameLoop();
}

// Reset the game
function resetGame() {
    gameRunning = false;
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    
    particles = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Reset conversion counters
    conversionCounters = {
        ROCK: 0,
        PAPER: 0,
        SCISSORS: 0
    };
    
    document.getElementById('victoryOverlay').classList.remove('show');
    updateStats();
}

// Initialize when page loads
window.addEventListener('load', init);
