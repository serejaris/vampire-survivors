import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'leaderboard.db'));

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create table
db.exec(`
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_name TEXT NOT NULL,
    score INTEGER NOT NULL,
    enemies_killed INTEGER NOT NULL DEFAULT 0,
    time_survived INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create index on score for fast leaderboard queries
db.exec('CREATE INDEX IF NOT EXISTS idx_scores_score ON scores(score DESC)');

export function insertScore(playerName: string, score: number, enemiesKilled: number, timeSurvived: number) {
  const stmt = db.prepare('INSERT INTO scores (player_name, score, enemies_killed, time_survived) VALUES (?, ?, ?, ?)');
  const result = stmt.run(playerName, score, enemiesKilled, timeSurvived);
  return { id: result.lastInsertRowid, playerName, score, enemiesKilled, timeSurvived };
}

export function getTopScores(limit: number = 50) {
  const stmt = db.prepare('SELECT * FROM scores ORDER BY score DESC LIMIT ?');
  return stmt.all(limit);
}

export default db;
