import { CONFIG } from '../config';
import { Player } from '../entities/Player';
import { Enemy, EnemyType } from '../entities/Enemy';
import { Projectile } from '../entities/Projectile';
import { XPGem } from '../entities/XPGem';

interface Upgrade {
  name: string;
  description: string;
  apply: (player: Player, scene: GameScene) => void;
}

const ALL_UPGRADES: Upgrade[] = [
  {
    name: 'Damage +25%',
    description: 'Increase projectile damage',
    apply: (p) => { p.projectileDamage = Math.floor(p.projectileDamage * 1.25); },
  },
  {
    name: 'Speed +20%',
    description: 'Move faster',
    apply: (p) => { p.speed = Math.floor(p.speed * 1.2); },
  },
  {
    name: 'Fire Rate +30%',
    description: 'Shoot faster',
    apply: (p, s) => {
      p.fireRate = Math.max(100, Math.floor(p.fireRate * 0.7));
      s.restartFireTimer();
    },
  },
  {
    name: 'Extra Projectile',
    description: 'Fire additional projectile',
    apply: (p) => { p.extraProjectiles += 1; },
  },
  {
    name: 'Health Regen +20 HP',
    description: 'Recover health',
    apply: (p) => { p.heal(20); },
  },
  {
    name: 'Magnetic Range +50%',
    description: 'Attract gems from further',
    apply: (p) => { p.magneticRange = Math.floor(p.magneticRange * 1.5); },
  },
];

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private enemies!: Phaser.Physics.Arcade.Group;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private xpGems!: Phaser.Physics.Arcade.Group;

  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };

  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private killText!: Phaser.GameObjects.Text;
  private healthBar!: Phaser.GameObjects.Graphics;
  private xpBar!: Phaser.GameObjects.Graphics;
  private levelText!: Phaser.GameObjects.Text;

  private score: number = 0;
  private enemiesKilled: number = 0;
  private elapsed: number = 0;
  private currentXP: number = 0;
  private currentLevel: number = 1;
  private xpToLevel: number = CONFIG.XP_PER_LEVEL;

  private spawnRate: number = CONFIG.ENEMY_SPAWN_RATE;
  private spawnCount: number = CONFIG.ENEMY_SPAWN_COUNT;
  private spawnTimer!: Phaser.Time.TimerEvent;
  private fireTimer!: Phaser.Time.TimerEvent;
  private difficultyTimer!: Phaser.Time.TimerEvent;

  private isLevelingUp: boolean = false;
  private levelUpGroup: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.resetState();

    // Ground
    for (let x = 0; x < CONFIG.WORLD_WIDTH; x += 64) {
      for (let y = 0; y < CONFIG.WORLD_HEIGHT; y += 64) {
        this.add.image(x + 32, y + 32, 'ground-tile').setDepth(0);
      }
    }

    // World bounds
    this.physics.world.setBounds(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);

    // Player
    this.player = new Player(this, CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT / 2);

    // Groups
    this.enemies = this.physics.add.group({ classType: Enemy, runChildUpdate: true });
    this.projectiles = this.physics.add.group({ classType: Projectile, runChildUpdate: true });
    this.xpGems = this.physics.add.group({ classType: XPGem, runChildUpdate: true });

    // Camera
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setBounds(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);

    // Input
    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    // HUD
    this.createHUD();

    // Collisions
    this.physics.add.overlap(
      this.projectiles, this.enemies,
      this.onProjectileHitEnemy as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined, this
    );
    this.physics.add.overlap(
      this.player, this.enemies,
      this.onEnemyTouchPlayer as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined, this
    );
    this.physics.add.overlap(
      this.player, this.xpGems,
      this.onCollectGem as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined, this
    );

    // Timers
    this.spawnTimer = this.time.addEvent({
      delay: this.spawnRate,
      callback: this.spawnEnemies,
      callbackScope: this,
      loop: true,
    });

    this.fireTimer = this.time.addEvent({
      delay: this.player.fireRate,
      callback: this.autoFire,
      callbackScope: this,
      loop: true,
    });

    this.difficultyTimer = this.time.addEvent({
      delay: CONFIG.DIFFICULTY_INTERVAL * 1000,
      callback: this.increaseDifficulty,
      callbackScope: this,
      loop: true,
    });
  }

  private resetState(): void {
    this.score = 0;
    this.enemiesKilled = 0;
    this.elapsed = 0;
    this.currentXP = 0;
    this.currentLevel = 1;
    this.xpToLevel = CONFIG.XP_PER_LEVEL;
    this.spawnRate = CONFIG.ENEMY_SPAWN_RATE;
    this.spawnCount = CONFIG.ENEMY_SPAWN_COUNT;
    this.isLevelingUp = false;
    this.levelUpGroup = [];
  }

  private createHUD(): void {
    // Score top-left
    this.scoreText = this.add.text(16, 16, 'Score: 0', {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setScrollFactor(0).setDepth(100);

    // Timer top-center
    this.timerText = this.add.text(400, 16, '0:00', {
      fontSize: '22px',
      fontFamily: 'monospace',
      color: '#ffdd00',
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);

    // Kills
    this.killText = this.add.text(16, 40, 'Kills: 0', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
    }).setScrollFactor(0).setDepth(100);

    // Level
    this.levelText = this.add.text(16, 60, 'Lv 1', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#44ff44',
    }).setScrollFactor(0).setDepth(100);

    // Health bar
    this.healthBar = this.add.graphics().setScrollFactor(0).setDepth(100);

    // XP bar
    this.xpBar = this.add.graphics().setScrollFactor(0).setDepth(100);

    this.updateHUD();
  }

  private updateHUD(): void {
    this.scoreText.setText(`Score: ${this.score}`);
    this.killText.setText(`Kills: ${this.enemiesKilled}`);
    this.levelText.setText(`Lv ${this.currentLevel}`);

    const minutes = Math.floor(this.elapsed / 60);
    const seconds = Math.floor(this.elapsed % 60);
    this.timerText.setText(`${minutes}:${seconds.toString().padStart(2, '0')}`);

    // Health bar (top-right)
    this.healthBar.clear();
    const hbX = 600;
    const hbY = 16;
    const hbW = 180;
    const hbH = 16;
    this.healthBar.fillStyle(0x333333);
    this.healthBar.fillRect(hbX, hbY, hbW, hbH);
    const hpRatio = Math.max(0, this.player.health / this.player.maxHealth);
    const hpColor = hpRatio > 0.5 ? 0x44ff44 : hpRatio > 0.25 ? 0xffaa00 : 0xff2222;
    this.healthBar.fillStyle(hpColor);
    this.healthBar.fillRect(hbX, hbY, hbW * hpRatio, hbH);
    this.healthBar.lineStyle(1, 0x666666);
    this.healthBar.strokeRect(hbX, hbY, hbW, hbH);

    // XP bar (bottom)
    this.xpBar.clear();
    const xpY = 575;
    const xpW = 760;
    const xpH = 10;
    this.xpBar.fillStyle(0x222222);
    this.xpBar.fillRect(20, xpY, xpW, xpH);
    const xpRatio = Math.min(1, this.currentXP / this.xpToLevel);
    this.xpBar.fillStyle(0x4488ff);
    this.xpBar.fillRect(20, xpY, xpW * xpRatio, xpH);
  }

  update(_time: number, delta: number): void {
    if (this.isLevelingUp) return;

    this.elapsed += delta / 1000;

    // Player movement
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    let vx = 0;
    let vy = 0;
    if (this.wasd.A.isDown) vx -= 1;
    if (this.wasd.D.isDown) vx += 1;
    if (this.wasd.W.isDown) vy -= 1;
    if (this.wasd.S.isDown) vy += 1;

    if (vx !== 0 || vy !== 0) {
      const len = Math.sqrt(vx * vx + vy * vy);
      body.setVelocity((vx / len) * this.player.speed, (vy / len) * this.player.speed);
    } else {
      body.setVelocity(0, 0);
    }

    // Enemies chase player
    this.enemies.getChildren().forEach((obj) => {
      const enemy = obj as Enemy;
      if (enemy.active) {
        this.physics.moveToObject(enemy, this.player, enemy.speed);
      }
    });

    // XP gems magnetic pull
    this.xpGems.getChildren().forEach((obj) => {
      const gem = obj as XPGem;
      if (gem.active) {
        gem.attractToward(this.player.x, this.player.y, this.player.magneticRange);
      }
    });

    // Score from time
    this.score = this.enemiesKilled * 10 + Math.floor(this.elapsed);

    // Check victory
    if (this.elapsed >= CONFIG.GAME_DURATION) {
      this.endGame(true);
      return;
    }

    // Check death
    if (this.player.isDead()) {
      this.endGame(false);
      return;
    }

    this.updateHUD();
  }

  private autoFire(): void {
    if (this.isLevelingUp || !this.player.active) return;

    const nearest = this.findNearestEnemy();
    if (!nearest) return;

    const totalProjectiles = 1 + this.player.extraProjectiles;
    const baseAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, nearest.x, nearest.y);

    for (let i = 0; i < totalProjectiles; i++) {
      const spread = totalProjectiles > 1
        ? (i - (totalProjectiles - 1) / 2) * 0.15
        : 0;
      const angle = baseAngle + spread;
      const targetX = this.player.x + Math.cos(angle) * 500;
      const targetY = this.player.y + Math.sin(angle) * 500;

      const proj = new Projectile(
        this,
        this.player.x,
        this.player.y,
        targetX,
        targetY,
        this.player.projectileDamage
      );
      this.projectiles.add(proj);
    }
  }

  private findNearestEnemy(): Enemy | null {
    let nearest: Enemy | null = null;
    let minDist = Infinity;

    this.enemies.getChildren().forEach((obj) => {
      const enemy = obj as Enemy;
      if (!enemy.active) return;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (dist < minDist) {
        minDist = dist;
        nearest = enemy;
      }
    });

    return nearest;
  }

  private spawnEnemies(): void {
    if (this.isLevelingUp) return;

    const cam = this.cameras.main;
    for (let i = 0; i < this.spawnCount; i++) {
      const side = Phaser.Math.Between(0, 3);
      let x: number, y: number;
      const margin = 60;

      switch (side) {
        case 0: // top
          x = Phaser.Math.Between(cam.scrollX - margin, cam.scrollX + cam.width + margin);
          y = cam.scrollY - margin;
          break;
        case 1: // right
          x = cam.scrollX + cam.width + margin;
          y = Phaser.Math.Between(cam.scrollY - margin, cam.scrollY + cam.height + margin);
          break;
        case 2: // bottom
          x = Phaser.Math.Between(cam.scrollX - margin, cam.scrollX + cam.width + margin);
          y = cam.scrollY + cam.height + margin;
          break;
        default: // left
          x = cam.scrollX - margin;
          y = Phaser.Math.Between(cam.scrollY - margin, cam.scrollY + cam.height + margin);
          break;
      }

      // Clamp to world bounds
      x = Phaser.Math.Clamp(x, 10, CONFIG.WORLD_WIDTH - 10);
      y = Phaser.Math.Clamp(y, 10, CONFIG.WORLD_HEIGHT - 10);

      // Choose enemy type based on difficulty
      let type: EnemyType = 'normal';
      const roll = Math.random();
      if (this.elapsed > 120 && roll < 0.15) {
        type = 'tank';
      } else if (this.elapsed > 60 && roll < 0.3) {
        type = 'fast';
      }

      const enemy = new Enemy(this, x, y, type);
      this.enemies.add(enemy);
    }
  }

  private onProjectileHitEnemy(
    projObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const proj = projObj as Projectile;
    const enemy = enemyObj as Enemy;

    if (!proj.active || !enemy.active) return;

    const dead = enemy.takeDamage(proj.damage);
    proj.destroy();

    if (dead) {
      // Spawn XP gem at enemy position
      const gem = new XPGem(this, enemy.x, enemy.y);
      this.xpGems.add(gem);

      enemy.destroy();
      this.enemiesKilled++;
    }
  }

  private onEnemyTouchPlayer(
    playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const player = playerObj as Player;
    const enemy = enemyObj as Enemy;

    if (!player.active || !enemy.active || player.isInvulnerable) return;

    player.takeDamage(enemy.damage);

    // Knockback
    const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, player.x, player.y);
    const body = player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(Math.cos(angle) * 300, Math.sin(angle) * 300);
  }

  private onCollectGem(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    gemObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const gem = gemObj as XPGem;
    if (!gem.active) return;

    this.currentXP += gem.xpValue;
    gem.destroy();

    if (this.currentXP >= this.xpToLevel) {
      this.currentXP -= this.xpToLevel;
      this.currentLevel++;
      this.xpToLevel = Math.floor(CONFIG.XP_PER_LEVEL * (1 + (this.currentLevel - 1) * 0.3));
      this.showLevelUp();
    }
  }

  private showLevelUp(): void {
    this.isLevelingUp = true;
    this.physics.pause();

    const { width, height } = this.scale;
    const camX = this.cameras.main.scrollX;
    const camY = this.cameras.main.scrollY;
    const centerX = camX + width / 2;
    const centerY = camY + height / 2;

    // Dark overlay
    const overlay = this.add.rectangle(centerX, centerY, width, height, 0x000000, 0.7).setDepth(200);
    this.levelUpGroup.push(overlay);

    const titleText = this.add.text(centerX, centerY - 130, `LEVEL UP! (Lv ${this.currentLevel})`, {
      fontSize: '32px',
      fontFamily: 'monospace',
      color: '#ffdd00',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(201);
    this.levelUpGroup.push(titleText);

    // Pick 3 random upgrades
    const shuffled = Phaser.Utils.Array.Shuffle([...ALL_UPGRADES]);
    const options = shuffled.slice(0, 3);

    options.forEach((upgrade, i) => {
      const y = centerY - 40 + i * 60;
      const btn = this.add.text(centerX, y, `[ ${upgrade.name} ]`, {
        fontSize: '22px',
        fontFamily: 'monospace',
        color: '#44ff44',
        backgroundColor: '#222233',
        padding: { x: 20, y: 10 },
      }).setOrigin(0.5).setDepth(201).setInteractive({ useHandCursor: true });

      btn.on('pointerover', () => btn.setColor('#88ff88'));
      btn.on('pointerout', () => btn.setColor('#44ff44'));
      btn.on('pointerdown', () => {
        upgrade.apply(this.player, this);
        this.closeLevelUp();
      });

      this.levelUpGroup.push(btn);
    });
  }

  private closeLevelUp(): void {
    this.levelUpGroup.forEach((obj) => obj.destroy());
    this.levelUpGroup = [];
    this.isLevelingUp = false;
    this.physics.resume();
  }

  restartFireTimer(): void {
    if (this.fireTimer) this.fireTimer.destroy();
    this.fireTimer = this.time.addEvent({
      delay: this.player.fireRate,
      callback: this.autoFire,
      callbackScope: this,
      loop: true,
    });
  }

  private increaseDifficulty(): void {
    this.spawnCount += 1;
    this.spawnRate = Math.max(400, this.spawnRate - 150);

    // Recreate spawn timer with new rate
    if (this.spawnTimer) this.spawnTimer.destroy();
    this.spawnTimer = this.time.addEvent({
      delay: this.spawnRate,
      callback: this.spawnEnemies,
      callbackScope: this,
      loop: true,
    });
  }

  private endGame(victory: boolean): void {
    this.scene.start('GameOverScene', {
      score: this.score,
      enemiesKilled: this.enemiesKilled,
      timeSurvived: this.elapsed,
      victory,
    });
  }
}
