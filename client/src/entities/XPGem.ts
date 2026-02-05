import { CONFIG } from '../config';

export class XPGem extends Phaser.Physics.Arcade.Sprite {
  xpValue: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'xp-gem');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.xpValue = CONFIG.XP_PER_GEM;
    this.setDepth(3);
  }

  attractToward(playerX: number, playerY: number, magneticRange: number): void {
    const dist = Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY);
    if (dist < magneticRange) {
      const speed = 300 * (1 - dist / magneticRange) + 100;
      const angle = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
      this.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    } else {
      this.setVelocity(0, 0);
    }
  }
}
