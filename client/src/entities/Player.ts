import { CONFIG } from '../config';

export class Player extends Phaser.Physics.Arcade.Sprite {
  health: number;
  maxHealth: number;
  speed: number;
  isInvulnerable: boolean;
  fireRate: number;
  projectileDamage: number;
  extraProjectiles: number;
  magneticRange: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.health = CONFIG.PLAYER_HEALTH;
    this.maxHealth = CONFIG.PLAYER_HEALTH;
    this.speed = CONFIG.PLAYER_SPEED;
    this.isInvulnerable = false;
    this.fireRate = CONFIG.FIRE_RATE;
    this.projectileDamage = CONFIG.PROJECTILE_DAMAGE;
    this.extraProjectiles = 0;
    this.magneticRange = CONFIG.MAGNETIC_RANGE;

    this.setCollideWorldBounds(true);
    this.setDepth(10);
  }

  takeDamage(amount: number): void {
    if (this.isInvulnerable) return;

    this.health = Math.max(0, this.health - amount);
    this.isInvulnerable = true;
    this.setAlpha(0.5);

    this.scene.time.delayedCall(CONFIG.PLAYER_INVULN_TIME, () => {
      this.isInvulnerable = false;
      this.setAlpha(1);
    });
  }

  heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  isDead(): boolean {
    return this.health <= 0;
  }
}
