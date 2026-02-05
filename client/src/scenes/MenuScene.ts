export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#0a0a1a');

    this.add.text(width / 2, height / 3, 'VAMPIRE\nSURVIVORS', {
      fontSize: '64px',
      fontFamily: 'monospace',
      color: '#ff4444',
      align: 'center',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 40, 'Press ENTER to Play', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 80, 'L - Leaderboard', {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#888888',
    }).setOrigin(0.5);

    this.input.keyboard!.on('keydown-ENTER', () => {
      this.scene.start('GameScene');
    });

    this.input.keyboard!.on('keydown-L', () => {
      this.scene.start('LeaderboardScene');
    });
  }
}
