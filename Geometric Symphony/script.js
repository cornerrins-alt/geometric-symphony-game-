// Get canvas and context
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const currentPhaseSpan = document.getElementById('current-phase');
const bossHpSpan = document.getElementById('boss-hp');
const invincibilityStatus = document.getElementById('invincibility-status');
const mirrorBossHpSpan = document.getElementById('mirror-boss-hp');

// Get HTML elements for start screen and controls
const startScreen = document.getElementById('start-screen');
const startButton = document.getElementById('start-button');
const gameInfo = document.getElementById('game-info');
const playerHpDisplay = document.getElementById('player-hp');
const controls = document.getElementById('controls');
const musicVolumeControl = document.getElementById('music-volume');
const sfxVolumeControl = document.getElementById('sfx-volume');

// Get audio elements
const bgMusic = document.getElementById('bg-music');
const hurtSfx = document.getElementById('hurt-sfx');
const rageSfx = document.getElementById('rage-sfx');
const flashSfx = document.getElementById('flash-sfx');
const memeMusic = document.getElementById('meme-music');

// Set canvas dimensions to fit the screen
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Game State
let game = {
    phase: 1,
    bossHp: 2000,
    playerHp: 3,
    isInvincible: false,
    isMachineGun: false,
    bossMoveDirection: 1,
    currentAttackPattern: 0,
    attackChangeCooldown: 120,
    attackChangeCounter: 120,
    phaseTimers: {
        1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0
    },
    spiralDirection: 1,
    shurikenPattern: 0,
    lightningCountdown: 180,
    blackHole: { x: canvas.width / 2, y: canvas.height / 2, size: 50, active: false, cooldown: 0 },
    mirrorBoss: { x: canvas.width / 2, y: 150, hp: 2000, rotation: 0, isAlive: false, isRaging: false, rageCooldown: 0 },
    swirlDirection: 1,
    screenRotation: 0,
    screenFlash: 0,
    flashCooldown: 420, // 7 seconds * 60 fps
    flashCounter: 420,
    currentFinalAttack: 0,
    finalAttacks: [1, 2, 3, 4, 5, 6], // Attacks from previous phases
    bossMoveX: 2, // New variable for boss floating movement
    bossMoveY: 1,
    isKamehamehaCharging: false,
    kamehamehaChargeTimer: 0,
    kamehamehaDirection: { x: 0, y: 0 }
};

// Player object
const player = {
    x: canvas.width / 2,
    y: canvas.height - 100,
    size: 7,
    color: '#00ffff',
    speed: 3,
    fireCooldown: 10,
    cooldownCounter: 0,
    invincibilityTimer: 0,
    velX: 0,
    velY: 0,
    friction: 0.85,
    draw() {
        if (this.invincibilityTimer > 0) {
            if (Math.floor(this.invincibilityTimer / 5) % 2 === 0) {
                return;
            }
        }
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    },
    updateMovement() {
        if (keys['ArrowUp']) this.velY -= this.speed * (1 - this.friction);
        if (keys['ArrowDown']) this.velY += this.speed * (1 - this.friction);
        if (keys['ArrowLeft']) this.velX -= this.speed * (1 - this.friction);
        if (keys['ArrowRight']) this.velX += this.speed * (1 - this.friction);
        const magnitude = Math.sqrt(this.velX * this.velX + this.velY * this.velY);
        if (magnitude > this.speed) {
            const scale = this.speed / magnitude;
            this.velX *= scale;
            this.velY *= scale;
        }
        this.x += this.velX;
        this.y += this.velY;
        this.velX *= this.friction;
        this.velY *= this.friction;
        this.x = Math.max(this.size, Math.min(canvas.width - this.size, this.x));
        this.y = Math.max(this.size, Math.min(canvas.height - this.size, this.y));
    }
};

let bossBullets = [];
let playerBullets = [];

const boss = {
    x: canvas.width / 2,
    y: 150,
    size: 70,
    color: '#ff00ff',
    attackCooldown: 0,
    cooldownCounter: 0,
    rotation: 0,
    isAlive: true,
    isRaging: false,
    draw(target) {
        ctx.fillStyle = target.isRaging ? '#ff0000' : this.color;
        ctx.save();
        ctx.translate(target.x, target.y);
        ctx.rotate(target.rotation);

        switch (game.phase) {
            case 1:
            case 5:
            case 7:
                ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
                break;
            case 2:
            case 6:
                ctx.beginPath();
                ctx.moveTo(0, -this.size / 2);
                ctx.lineTo(-this.size / 2, this.size / 2);
                ctx.lineTo(this.size / 2, this.size / 2);
                ctx.closePath();
                ctx.fill();
                break;
            case 3:
                ctx.beginPath();
                ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 4:
                ctx.beginPath();
                ctx.moveTo(0, -this.size / 2);
                for (let i = 0; i < 8; i++) {
                    ctx.rotate(Math.PI / 4);
                    ctx.lineTo(this.size / 4, this.size / 4);
                    ctx.lineTo(0, -this.size / 2);
                }
                ctx.closePath();
                ctx.fill();
                break;
        }
        ctx.restore();
    },
    attackPatterns: {
        1: [
            () => {
                const speed = 2;
                const angle = (Date.now() / 50 * game.spiralDirection);
                bossBullets.push({ x: boss.x, y: boss.y, size: 8, color: '#ff6600', velX: Math.cos(angle) * speed, velY: Math.sin(angle) * speed, type: 'spiral' });
                boss.rotation += 0.1 * game.spiralDirection;
                if (game.phaseTimers[1] % (60 * 10) === 0) game.spiralDirection *= -1;
                return 7;
            },
            () => {
                const speed = 3;
                const angle = Date.now() / 50;
                bossBullets.push({ x: boss.x, y: boss.y, size: 5, color: '#00ff00', velX: Math.cos(angle) * speed, velY: Math.sin(angle) * speed });
                return 4;
            }
        ],
        2: [
            () => {
                const speed = 2;
                const waveCount = 10;
                for (let i = 0; i < waveCount; i++) {
                    const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + ((i / waveCount) * Math.PI - (Math.PI / 2));
                    bossBullets.push({ x: boss.x, y: boss.y, size: 10, color: '#ffff00', velX: Math.cos(angle) * speed, velY: Math.sin(angle) * speed });
                }
                boss.y = 150 + Math.sin(game.phaseTimers[2] / 60) * 50;
                return 30;
            }
        ],
        3: [
            () => {
                const speed = 1;
                const wallDirection = (game.phaseTimers[3] % 240 < 120) ? 1 : -1;
                const gapSize = 100;
                const gap = Math.random() * (canvas.height - gapSize);

                for (let i = 0; i < canvas.height / 20; i++) {
                    const y = i * 20;
                    if (y < gap || y > gap + gapSize) {
                        bossBullets.push({ x: (wallDirection === 1) ? 0 : canvas.width, y: y, size: 10, color: '#9933cc', velX: wallDirection * speed, velY: 0 });
                    }
                }
                return 120;
            }
        ],
        4: [
            () => {
                const speed = 2.5;
                const angle = Date.now() / 100;
                for (let i = 0; i < 8; i++) {
                    const rotAngle = angle + (i * Math.PI / 4);
                    const bullet = { x: boss.x, y: boss.y, size: 7, color: '#66ffff', velX: Math.cos(rotAngle) * speed, velY: Math.sin(rotAngle) * speed, type: 'yoyo', dist: 0 };
                    bossBullets.push(bullet);
                }
                boss.x = canvas.width / 2 + Math.sin(game.phaseTimers[4] / 120) * 200;
                boss.y = 150 + Math.cos(game.phaseTimers[4] / 120) * 50;
                boss.rotation += 0.2;
                return 25;
            }
        ],
        5: [
            () => {
                if (game.blackHole.cooldown <= 0) {
                    game.blackHole.active = true;
                    game.blackHole.cooldown = 60 * 10;
                }
                const speed = 2;
                const angle = Math.random() * Math.PI * 2;
                bossBullets.push({ x: boss.x, y: boss.y, size: 10, color: 'white', velX: Math.cos(angle) * speed, velY: Math.sin(angle) * speed, type: 'normal' });
                boss.rotation += 0.1;
                return 15;
            }
        ],
        6: [
            () => {
                const baseSpeed = 2.5;
                const rageSpeed = 5;
                const bulletSize = 8;
                let cooldown = 10;
                
                if (boss.isAlive && !boss.isRaging && game.mirrorBoss.isAlive && !game.mirrorBoss.isRaging) {
                    const angle = Math.random() * Math.PI * 2;
                    bossBullets.push({ x: boss.x, y: boss.y, size: bulletSize, color: 'blue', velX: Math.cos(angle) * baseSpeed, velY: Math.sin(angle) * baseSpeed });
                    bossBullets.push({ x: game.mirrorBoss.x, y: game.mirrorBoss.y, size: bulletSize, color: 'red', velX: -Math.cos(angle) * baseSpeed, velY: Math.sin(angle) * baseSpeed });
                    cooldown = 5;
                }
                
                if (boss.isRaging) {
                    const rageAngle = Math.atan2(player.y - boss.y, player.x - boss.x);
                    bossBullets.push({ x: boss.x, y: boss.y, size: 12, color: '#ff0000', velX: Math.cos(rageAngle) * rageSpeed, velY: Math.sin(rageAngle) * rageSpeed });
                    cooldown = 15;
                }
                
                if (game.mirrorBoss.isRaging) {
                    const spiralSpeed = 3.5;
                    const spiralAngle = (game.phaseTimers[6] / 20 * game.swirlDirection);
                    bossBullets.push({ x: game.mirrorBoss.x, y: game.mirrorBoss.y, size: 10, color: '#ff0000', velX: Math.cos(spiralAngle) * spiralSpeed, velY: Math.sin(spiralAngle) * spiralSpeed });
                    cooldown = 3;
                }

                boss.rotation = Math.sin(game.phaseTimers[6] / 60) * 0.5;
                game.mirrorBoss.x = canvas.width - boss.x;
                game.mirrorBoss.rotation = -boss.rotation;
                return cooldown;
            }
        ],
        7: [
            () => {
                const bulletCount = 50;
                for (let i = 0; i < bulletCount; i++) {
                    bossBullets.push({
                        x: Math.random() * canvas.width,
                        y: 0,
                        size: 8,
                        color: '#ff6600',
                        velY: 0.5,
                        velX: 0,
                        type: 'rain',
                        acceleration: 0.05
                    });
                }
                return 180;
            },
            () => {
                game.isKamehamehaCharging = true;
                game.kamehamehaChargeTimer = 120;
                game.kamehamehaDirection.x = player.x;
                game.kamehamehaDirection.y = player.y;
                return 180;
            },
            () => {
                boss.x = Math.random() * (canvas.width - 200) + 100;
                boss.y = Math.random() * (canvas.height / 3) + 100;
                
                const speed = 6;
                const bulletCount = 30;
                for (let i = 0; i < bulletCount; i++) {
                    const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + (Math.random() - 0.5) * 0.8;
                    bossBullets.push({ x: boss.x, y: boss.y, size: 6, color: '#ffff00', velX: Math.cos(angle) * speed, velY: Math.sin(angle) * speed });
                }
                return 90;
            }
        ]
    }
};

const keys = {};

document.addEventListener('keydown', (e) => {
    const key = e.key;
    keys[key] = true;
    
    if (key.toLowerCase() === 'i' && e.ctrlKey) {
        game.isInvincible = !game.isInvincible;
        if (invincibilityStatus) invincibilityStatus.classList.toggle('hidden');
    }
    if (key.toLowerCase() === 'v' && e.ctrlKey) {
        e.preventDefault();
        game.isMachineGun = !game.isMachineGun;
    }
});

document.addEventListener('keyup', (e) => {
    const key = e.key;
    keys[key] = false;
});

musicVolumeControl.addEventListener('input', () => {
    bgMusic.volume = musicVolumeControl.value;
    memeMusic.volume = musicVolumeControl.value;
});

sfxVolumeControl.addEventListener('input', () => {
    hurtSfx.volume = sfxVolumeControl.value;
    rageSfx.volume = sfxVolumeControl.value;
    flashSfx.volume = sfxVolumeControl.value;
});

function startGame() {
    startScreen.style.display = 'none';
    canvas.style.display = 'block';
    gameInfo.classList.remove('hidden');
    playerHpDisplay.classList.remove('hidden');
    controls.classList.remove('hidden');
    game.playerHp = 3;
    bgMusic.volume = musicVolumeControl.value;
    bgMusic.play().catch(e => console.log("Music play failed:", e));
    gameLoop();
}

startButton.addEventListener('click', startGame);

function update() {
    game.phaseTimers[game.phase]++;
    player.updateMovement();

    if (player.invincibilityTimer > 0) {
        player.invincibilityTimer--;
    }
    
    player.cooldownCounter--;
    if ((keys['z'] || keys['Z']) && player.cooldownCounter <= 0) {
        playerBullets.push({ x: player.x, y: player.y, size: 5, color: '#00ffff', velY: -10 });
        player.cooldownCounter = game.isMachineGun ? 2 : 10;
    }

    if (keys['x'] || keys['X']) {
        const distance = Math.sqrt((boss.x - player.x) ** 2 + (boss.y - player.y) ** 2);
        if (distance < boss.size / 2 + player.size / 2 && boss.isAlive) game.bossHp -= 5;
        if (game.phase === 6 && game.mirrorBoss.isAlive) {
            const mirrorDistance = Math.sqrt((game.mirrorBoss.x - player.x) ** 2 + (game.mirrorBoss.y - player.y) ** 2);
            if (mirrorDistance < boss.size / 2 + player.size / 2) game.mirrorBoss.hp -= 5;
        }
    }

    if (game.phase !== 7) {
        if (game.phase !== 4 && game.phase !== 6) {
            boss.x += game.bossMoveDirection * 2;
            if (boss.x >= canvas.width - boss.size / 2 || boss.x <= boss.size / 2) game.bossMoveDirection *= -1;
        } else if (game.phase === 6) {
            if (boss.isAlive) {
                boss.x += game.bossMoveDirection * 2;
                if (boss.x >= canvas.width / 2 - 50 || boss.x <= 50) game.bossMoveDirection *= -1;
            }
            if (game.mirrorBoss.isAlive) {
                game.mirrorBoss.x = canvas.width - boss.x;
            }
        }
    } else {
        boss.x += game.bossMoveX;
        boss.y += game.bossMoveY;
        if (boss.x >= canvas.width - boss.size / 2 || boss.x <= boss.size / 2) game.bossMoveX *= -1;
        if (boss.y >= canvas.height / 2 - boss.size / 2 || boss.y <= boss.size / 2) game.bossMoveY *= -1;
        if (Math.random() < 0.005) {
            game.bossMoveX = (Math.random() > 0.5 ? 1 : -1) * (1 + Math.random() * 2);
            game.bossMoveY = (Math.random() > 0.5 ? 1 : -1) * (1 + Math.random() * 1.5);
        }
        game.flashCounter--;
        if (game.flashCounter <= 0) {
            game.screenFlash = 60;
            flashSfx.currentTime = 0;
            flashSfx.play();
            boss.x = Math.random() * (canvas.width - 200) + 100;
            boss.y = Math.random() * (canvas.height / 3) + 100;
            game.currentAttackPattern = (game.currentAttackPattern + 1) % boss.attackPatterns[game.phase].length;
            bossBullets = [];
            game.flashCounter = game.flashCooldown;
        }
    }
    
    game.attackChangeCounter--;
    if (game.attackChangeCounter <= 0) {
        if (boss.attackPatterns[game.phase]) {
            game.currentAttackPattern = (game.currentAttackPattern + 1) % boss.attackPatterns[game.phase].length;
            game.attackChangeCounter = game.attackChangeCooldown;
        }
    }

    if (!game.isKamehamehaCharging) {
        boss.cooldownCounter--;
        if (boss.cooldownCounter <= 0) {
            const currentPhaseAttacks = boss.attackPatterns[game.phase];
            if (currentPhaseAttacks && currentPhaseAttacks[game.currentAttackPattern]) {
                boss.attackCooldown = currentPhaseAttacks[game.currentAttackPattern]();
                boss.cooldownCounter = boss.attackCooldown;
            }
        }
    } else {
        game.kamehamehaChargeTimer--;
        if (game.kamehamehaChargeTimer <= 0) {
            const beamWidth = 50;
            const beamHeight = canvas.height;
            const angle = Math.atan2(game.kamehamehaDirection.y - boss.y, game.kamehamehaDirection.x - boss.x);
            const beamVelX = Math.cos(angle) * 20;
            const beamVelY = Math.sin(angle) * 20;

            bossBullets.push({
                x: boss.x,
                y: boss.y,
                size: beamWidth,
                color: 'blue',
                velX: beamVelX,
                velY: beamVelY,
                type: 'kamehameha',
                width: beamWidth,
                height: beamHeight
            });
            game.isKamehamehaCharging = false;
        }
    }

    if (game.phase === 5 && game.blackHole.active) {
        bossBullets.forEach(bullet => {
            const angle = Math.atan2(game.blackHole.y - bullet.y, game.blackHole.x - bullet.x);
            bullet.velX += Math.cos(angle) * 0.05;
            bullet.velY += Math.sin(angle) * 0.05;
        });
    }
    
    bossBullets.forEach(bullet => {
        if (game.phase === 7) {
            if (bullet.type === 'rain') {
                bullet.velY += bullet.acceleration;
            }
            if (game.screenFlash > 30) {
            } else {
                bullet.x += bullet.velX;
                bullet.y += bullet.velY;
            }
        } else {
            bullet.x += bullet.velX;
            bullet.y += bullet.velY;
        }
    });

    playerBullets.forEach(bullet => {
        bullet.y += bullet.velY;
    });

    bossBullets = bossBullets.filter(bullet => {
        const distance = Math.sqrt((player.x - bullet.x) ** 2 + (player.y - bullet.y) ** 2);
        if (distance < player.size + bullet.size && !game.isInvincible && player.invincibilityTimer <= 0) {
            game.playerHp--;
            hurtSfx.currentTime = 0;
            hurtSfx.play();
            player.invincibilityTimer = 60;
            if (game.playerHp <= 0) {
                alert("Game Over!");
                window.location.reload();
            }
            return false;
        }
        return bullet.x >= -20 && bullet.x <= canvas.width + 20 && bullet.y >= -20 && bullet.y <= canvas.height + 20;
    });

    playerBullets = playerBullets.filter(pBullet => {
        let isHit = false;
        if (game.phase !== 6) {
            if (boss.isAlive) {
                const distance = Math.sqrt((boss.x - pBullet.x) ** 2 + (boss.y - pBullet.y) ** 2);
                if (distance < boss.size / 2 + pBullet.size) {
                    game.bossHp -= 10;
                    isHit = true;
                    // แก้ไข: ตรวจสอบและเปลี่ยนเฟสทันทีเมื่อ HP ของบอส <= 0
                    if (game.bossHp <= 0) {
                        changePhase();
                        return false;
                    }
                }
            }
        } else if (game.phase === 6) {
            if (boss.isAlive) {
                const distance = Math.sqrt((boss.x - pBullet.x) ** 2 + (boss.y - pBullet.y) ** 2);
                if (distance < boss.size / 2 + pBullet.size) {
                    game.bossHp -= 10;
                    isHit = true;
                    // แก้ไข: ตรวจสอบและเปลี่ยนเฟสทันทีเมื่อ HP ของบอส <= 0
                    if (game.bossHp <= 0) {
                        boss.isAlive = false;
                        game.mirrorBoss.isRaging = true;
                        rageSfx.currentTime = 0;
                        rageSfx.play();
                        bossBullets = [];
                        game.attackChangeCounter = 0;
                        return false;
                    }
                }
            }
            if (game.mirrorBoss.isAlive) {
                const mirrorDistance = Math.sqrt((game.mirrorBoss.x - pBullet.x) ** 2 + (game.mirrorBoss.y - pBullet.y) ** 2);
                if (mirrorDistance < boss.size / 2 + pBullet.size) {
                    game.mirrorBoss.hp -= 10;
                    isHit = true;
                    // แก้ไข: ตรวจสอบและเปลี่ยนเฟสทันทีเมื่อ HP ของบอส <= 0
                    if (game.mirrorBoss.hp <= 0) {
                        game.mirrorBoss.isAlive = false;
                        boss.isRaging = true;
                        rageSfx.currentTime = 0;
                        rageSfx.play();
                        bossBullets = [];
                        game.attackChangeCounter = 0;
                        return false;
                    }
                }
            }
            if (!boss.isAlive && !game.mirrorBoss.isAlive) {
                changePhase();
            }
        }
        return !isHit && pBullet.y > 0;
    });

    currentPhaseSpan.textContent = game.phase;
    if (game.phase !== 6) {
        bossHpSpan.textContent = `HP: ${Math.round((game.bossHp / 2000) * 100)}%`;
        mirrorBossHpSpan.textContent = '';
    } else {
        if (boss.isAlive && game.mirrorBoss.isAlive) {
            bossHpSpan.textContent = `Boss 1 HP: ${Math.round((game.bossHp / 2000) * 100)}%`;
            mirrorBossHpSpan.textContent = `Boss 2 HP: ${Math.round((game.mirrorBoss.hp / 2000) * 100)}%`;
        } else if (boss.isAlive) {
            bossHpSpan.textContent = `RAGE HP: ${Math.round((game.bossHp / 2000) * 100)}%`;
            mirrorBossHpSpan.textContent = '';
        } else if (game.mirrorBoss.isAlive) {
            bossHpSpan.textContent = `RAGE HP: ${Math.round((game.mirrorBoss.hp / 2000) * 100)}%`;
            mirrorBossHpSpan.textContent = '';
        }
    }
}

function render() {
    ctx.fillStyle = game.screenFlash > 0 ? 'white' : '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (game.screenFlash > 0) game.screenFlash--;

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(game.screenRotation);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);

    if (boss.isAlive) boss.draw(boss);
    if (game.phase === 6 && game.mirrorBoss.isAlive) boss.draw(game.mirrorBoss);
    player.draw();

    if (game.isKamehamehaCharging) {
        ctx.fillStyle = `rgba(0, 0, 255, ${1 - game.kamehamehaChargeTimer / 120})`;
        ctx.beginPath();
        ctx.arc(boss.x, boss.y, 50 * (1 - game.kamehamehaChargeTimer / 120), 0, Math.PI * 2);
        ctx.fill();
    }

    if (game.phase === 5 && game.blackHole.active) {
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.beginPath();
        ctx.arc(game.blackHole.x, game.blackHole.y, game.blackHole.size, 0, Math.PI * 2);
        ctx.fill();
    }

    bossBullets.forEach(bullet => {
        if (bullet.type === 'kamehameha') {
             ctx.fillStyle = bullet.color;
             ctx.save();
             ctx.translate(bullet.x, bullet.y);
             ctx.rotate(Math.atan2(bullet.velY, bullet.velX));
             ctx.fillRect(0, -bullet.size / 2, canvas.width, bullet.size);
             ctx.restore();
        } else {
            ctx.fillStyle = bullet.color;
            ctx.beginPath();
            ctx.arc(bullet.x, bullet.y, bullet.size, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    playerBullets.forEach(bullet => {
        ctx.fillStyle = bullet.color;
        ctx.fillRect(bullet.x - bullet.size / 2, bullet.y, bullet.size, bullet.size);
    });

    ctx.restore();

    const hpBarSize = 20;
    const hpBarSpacing = 5;
    const startX = canvas.width - (3 * (hpBarSize + hpBarSpacing)) - 10;
    const startY = 15;
    
    playerHpDisplay.innerHTML = '';
    for (let i = 0; i < game.playerHp; i++) {
        const hpBar = document.createElement('div');
        hpBar.classList.add('hp-bar');
        playerHpDisplay.appendChild(hpBar);
    }
}

function changePhase() {
    game.phase++;
    if (game.phase > 7) {
        alert("Congratulations! You defeated the boss.");
        window.location.reload();
    }
    game.bossHp = 2000;
    boss.isAlive = true;
    boss.isRaging = false;
    game.mirrorBoss.isAlive = true;
    game.mirrorBoss.isRaging = false;
    game.mirrorBoss.hp = 2000;
    bossBullets = [];
    playerBullets = [];
    game.attackChangeCooldown = 120;
    game.attackChangeCounter = game.attackChangeCooldown;
    game.currentAttackPattern = 0;
    boss.rotation = 0;
    game.phaseTimers[game.phase] = 0;
    console.log(`Transitioning to Phase ${game.phase}`);
}

function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}