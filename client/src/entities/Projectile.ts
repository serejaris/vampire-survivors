import { CONFIG } from '../config';

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  damage: number;
  private startX: number;
  private startY: number;
  private maxDistance: number;

  constructor(scene: Phaser.Scene, x: number, y: number, targetX: number, targetY: number, damage: number) {
    super(scene, x, y, 'projectile');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.damage = damage;
    this.startX = x;
    this.startY = y;
    this.maxDistance = CONFIG.PROJECTILE_MAX_DISTANCE;

    const angle = Phaser.Math.Angle.Between(x, y, targetX, targetY);
    const vx = Math.cos(angle) * CONFIG.PROJECTILE_SPEED;
    const vy = Math.sin(angle) * CONFIG.PROJECTILE_SPEED;
    this.setVelocity(vx, vy);
    this.setDepth(8);
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    const dist = Phaser.Math.Distance.Between(this.startX, this.startY, this.x, this.y);
    if (dist > this.maxDistance) {
      this.destroy();
    }
  }
}
