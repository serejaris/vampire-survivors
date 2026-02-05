export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    this.generateTextures();
    this.scene.start('MenuScene');
  }

  private generateTextures(): void {
    // Player: 32x32 blue rectangle with white border
    const playerGfx = this.make.graphics({ x: 0, y: 0 });
    playerGfx.fillStyle(0x4488ff);
    playerGfx.fillRect(0, 0, 32, 32);
    playerGfx.lineStyle(2, 0xffffff);
    playerGfx.strokeRect(1, 1, 30, 30);
    playerGfx.generateTexture('player', 32, 32);
    playerGfx.destroy();

    // Enemy normal: 24x24 red circle
    const enemyGfx = this.make.graphics({ x: 0, y: 0 });
    enemyGfx.fillStyle(0xff2222);
    enemyGfx.fillCircle(12, 12, 12);
    enemyGfx.generateTexture('enemy', 24, 24);
    enemyGfx.destroy();

    // Enemy fast: 20x20 orange circle
    const fastGfx = this.make.graphics({ x: 0, y: 0 });
    fastGfx.fillStyle(0xff8800);
    fastGfx.fillCircle(10, 10, 10);
    fastGfx.generateTexture('enemy-fast', 20, 20);
    fastGfx.destroy();

    // Enemy tank: 32x32 dark red circle
    const tankGfx = this.make.graphics({ x: 0, y: 0 });
    tankGfx.fillStyle(0x881111);
    tankGfx.fillCircle(16, 16, 16);
    tankGfx.generateTexture('enemy-tank', 32, 32);
    tankGfx.destroy();

    // Projectile: 8x8 yellow circle
    const projGfx = this.make.graphics({ x: 0, y: 0 });
    projGfx.fillStyle(0xffff00);
    projGfx.fillCircle(4, 4, 4);
    projGfx.generateTexture('projectile', 8, 8);
    projGfx.destroy();

    // XP gem: 12x12 green diamond
    const gemGfx = this.make.graphics({ x: 0, y: 0 });
    gemGfx.fillStyle(0x00ff44);
    gemGfx.fillTriangle(6, 0, 12, 6, 6, 12);
    gemGfx.fillTriangle(6, 0, 0, 6, 6, 12);
    gemGfx.generateTexture('xp-gem', 12, 12);
    gemGfx.destroy();

    // Ground tile: 64x64 dark gray with grid lines
    const tileGfx = this.make.graphics({ x: 0, y: 0 });
    tileGfx.fillStyle(0x1a1a2e);
    tileGfx.fillRect(0, 0, 64, 64);
    tileGfx.lineStyle(1, 0x252540);
    tileGfx.strokeRect(0, 0, 64, 64);
    tileGfx.lineBetween(32, 0, 32, 64);
    tileGfx.lineBetween(0, 32, 64, 32);
    tileGfx.generateTexture('ground-tile', 64, 64);
    tileGfx.destroy();
  }
}
