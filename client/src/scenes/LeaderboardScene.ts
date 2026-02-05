import { CONFIG } from '../config';

interface LeaderboardEntry {
  playerName: string;
  score: number;
  enemiesKilled: number;
  timeSurvived: number;
}

export class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LeaderboardScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0a0a1a');

    this.add.text(width / 2, 30, 'LEADERBOARD', {
      fontSize: '36px',
      fontFamily: 'monospace',
      color: '#ffdd00',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Header row
    const headerY = 75;
    const colX = [60, 200, 380, 510, 660];
    const headers = ['#', 'Name', 'Score', 'Kills', 'Time'];
    headers.forEach((h, i) => {
      this.add.text(colX[i], headerY, h, {
        fontSize: '16px',
        fontFamily: 'monospace',
        color: '#888888',
      });
    });

    // Loading text
    const loadingText = this.add.text(width / 2, height / 2, 'Loading...', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#666666',
    }).setOrigin(0.5);

    this.fetchLeaderboard(loadingText, colX);

    // Back button
    const backBtn = this.add.text(width / 2 - 100, height - 50, '[ Menu ]', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#888888',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerover', () => backBtn.setColor('#cccccc'));
    backBtn.on('pointerout', () => backBtn.setColor('#888888'));
    backBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    // Play button
    const playBtn = this.add.text(width / 2 + 100, height - 50, '[ Play ]', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#4488ff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    playBtn.on('pointerover', () => playBtn.setColor('#88aaff'));
    playBtn.on('pointerout', () => playBtn.setColor('#4488ff'));
    playBtn.on('pointerdown', () => this.scene.start('GameScene'));
  }

  private async fetchLeaderboard(loadingText: Phaser.GameObjects.Text, colX: number[]): Promise<void> {
    try {
      const res = await fetch(`${CONFIG.API_BASE}/api/leaderboard?limit=50`);
      if (!res.ok) throw new Error('Failed to fetch');
      const entries: LeaderboardEntry[] = await res.json();
      loadingText.destroy();

      if (entries.length === 0) {
        this.add.text(this.scale.width / 2, this.scale.height / 2, 'No scores yet!', {
          fontSize: '20px',
          fontFamily: 'monospace',
          color: '#666666',
        }).setOrigin(0.5);
        return;
      }

      entries.forEach((entry, i) => {
        const y = 100 + i * 22;
        if (y > this.scale.height - 80) return;

        const color = i < 3 ? '#ffdd00' : '#cccccc';
        const minutes = Math.floor(entry.timeSurvived / 60);
        const seconds = Math.floor(entry.timeSurvived % 60);
        const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        const nameStr = entry.playerName.length > 12
          ? entry.playerName.substring(0, 12) + '..'
          : entry.playerName;

        const rowData = [
          `${i + 1}`,
          nameStr,
          `${entry.score}`,
          `${entry.enemiesKilled}`,
          timeStr,
        ];

        rowData.forEach((text, col) => {
          this.add.text(colX[col], y, text, {
            fontSize: '14px',
            fontFamily: 'monospace',
            color,
          });
        });
      });
    } catch {
      loadingText.setText('Could not load leaderboard');
      loadingText.setColor('#ff4444');
    }
  }
}
