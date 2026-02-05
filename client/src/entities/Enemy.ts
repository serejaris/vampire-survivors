import { CONFIG } from '../config';

export type EnemyType = 'normal' | 'fast' | 'tank';

const ENEMY_STATS: Record<EnemyType, { texture: string; health: number; speed: number; damage: number }> = {
  normal: {
    texture: 'enemy',
    health: CONFIG.ENEMY_HEALTH,
    speed: CONFIG.ENEMY_SPEED,
    damage: CONFIG.ENEMY_DAMAGE,
  },
  fast: {
    texture: 'enemy-fast',
    health: CONFIG.ENEMY_HEALTH * 0.5,
    speed: CONFIG.ENEMY_SPEED * 1.8,
    damage: CONFIG.ENEMY_DAMAGE * 0.7,
  },
  tank: {
    texture: 'enemy-tank',
    health: CONFIG.ENEMY_HEALTH * 3,
    speed: CONFIG.ENEMY_SPEED * 0.5,
    damage: CONFIG.ENEMY_DAMAGE * 2,
  },
};

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  enemyType: EnemyType;

  constructor(scene: Phaser.Scene, x: number, y: number, type: EnemyType = 'normal') {
    const stats = ENEMY_STATS[type];
    super(scene, x, y, stats.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.enemyType = type;
    this.health = stats.health;
    this.maxHealth = stats.health;
    this.speed = stats.speed;
    this.damage = stats.damage;

    this.setDepth(5);
  }

  takeDamage(amount: number): boolean {
    this.health -= amount;
    // Flash white on hit
    this.setTint(0xffffff);
    this.scene.time.delayedCall(80, () => {
      if (this.active) this.clearTint();
    });
    return this.health <= 0;
  }
}
