import { CONFIG } from '../config';

interface GameOverData {
  score: number;
  enemiesKilled: number;
  timeSurvived: number;
  victory: boolean;
}

export class GameOverScene extends Phaser.Scene {
  private gameData!: GameOverData;
  private playerName: string = '';
  private nameText!: Phaser.GameObjects.Text;
  private submitted: boolean = false;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data: GameOverData): void {
    this.gameData = data;
    this.playerName = '';
    this.submitted = false;
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0a0a1a');

    const title = this.gameData.victory ? 'VICTORY!' : 'GAME OVER';
    const titleColor = this.gameData.victory ? '#ffdd00' : '#ff4444';

    this.add.text(width / 2, 60, title, {
      fontSize: '48px',
      fontFamily: 'monospace',
      color: titleColor,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const minutes = Math.floor(this.gameData.timeSurvived / 60);
    const seconds = Math.floor(this.gameData.timeSurvived % 60);
    const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    const stats = [
      `Score: ${this.gameData.score}`,
      `Enemies Killed: ${this.gameData.enemiesKilled}`,
      `Time Survived: ${timeStr}`,
    ];

    this.add.text(width / 2, 150, stats.join('\n'), {
      fontSize: '22px',
      fontFamily: 'monospace',
      color: '#cccccc',
      align: 'center',
      lineSpacing: 10,
    }).setOrigin(0.5);

    // Name input
    this.add.text(width / 2, 260, 'Enter your name:', {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#888888',
    }).setOrigin(0.5);

    this.nameText = this.add.text(width / 2, 295, '|', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#ffffff',
      backgroundColor: '#222233',
      padding: { x: 20, y: 8 },
    }).setOrigin(0.5);

    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      if (this.submitted) return;
      if (event.key === 'Backspace') {
        this.playerName = this.playerName.slice(0, -1);
      } else if (event.key.length === 1 && this.playerName.length < 16) {
        this.playerName += event.key;
      }
      this.nameText.setText(this.playerName.length > 0 ? this.playerName + '|' : '|');
    });

    // Submit button
    const submitBtn = this.add.text(width / 2, 350, '[ Submit Score ]', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#00ff44',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    submitBtn.on('pointerover', () => submitBtn.setColor('#88ff88'));
    submitBtn.on('pointerout', () => submitBtn.setColor('#00ff44'));
    submitBtn.on('pointerdown', () => this.submitScore(submitBtn));

    // Play Again button
    const playBtn = this.add.text(width / 2, 420, '[ Play Again ]', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#4488ff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    playBtn.on('pointerover', () => playBtn.setColor('#88aaff'));
    playBtn.on('pointerout', () => playBtn.setColor('#4488ff'));
    playBtn.on('pointerdown', () => this.scene.start('GameScene'));

    // Leaderboard button
    const lbBtn = this.add.text(width / 2, 470, '[ Leaderboard ]', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#ffaa00',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    lbBtn.on('pointerover', () => lbBtn.setColor('#ffcc44'));
    lbBtn.on('pointerout', () => lbBtn.setColor('#ffaa00'));
    lbBtn.on('pointerdown', () => this.scene.start('LeaderboardScene'));
  }

  private async submitScore(btn: Phaser.GameObjects.Text): Promise<void> {
    if (this.submitted) return;
    const name = this.playerName.trim() || 'Anonymous';

    try {
      const res = await fetch(`${CONFIG.API_BASE}/api/scores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerName: name,
          score: this.gameData.score,
          enemiesKilled: this.gameData.enemiesKilled,
          timeSurvived: Math.floor(this.gameData.timeSurvived),
        }),
      });

      if (res.ok) {
        btn.setText('Submitted!');
        btn.setColor('#888888');
        btn.disableInteractive();
        this.submitted = true;
      } else {
        btn.setText('[ Error - Retry ]');
      }
    } catch {
      btn.setText('[ Error - Retry ]');
    }
  }
}
