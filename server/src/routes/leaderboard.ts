import { Router, Request, Response } from 'express';
import { insertScore, getTopScores } from '../db';

const router = Router();

// POST /api/scores - Submit a new score
router.post('/scores', (req: Request, res: Response) => {
  const { playerName, score, enemiesKilled, timeSurvived } = req.body;

  // Validation
  if (!playerName || typeof playerName !== 'string' || playerName.trim().length === 0) {
    return res.status(400).json({ error: 'playerName is required' });
  }
  if (playerName.length > 20) {
    return res.status(400).json({ error: 'playerName must be 20 characters or less' });
  }
  if (typeof score !== 'number' || score < 0) {
    return res.status(400).json({ error: 'score must be a non-negative number' });
  }

  const sanitizedName = playerName.trim().substring(0, 20);
  const result = insertScore(sanitizedName, Math.floor(score), Math.floor(enemiesKilled || 0), Math.floor(timeSurvived || 0));

  res.status(201).json(result);
});

// GET /api/leaderboard - Get top scores
router.get('/leaderboard', (req: Request, res: Response) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 50, 1), 100);
  const scores = getTopScores(limit);
  // Map snake_case DB columns to camelCase for frontend
  const mapped = scores.map((s: any) => ({
    playerName: s.player_name,
    score: s.score,
    enemiesKilled: s.enemies_killed,
    timeSurvived: s.time_survived,
    createdAt: s.created_at,
  }));
  res.json(mapped);
});

// GET /api/health - Health check
router.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
