import express from 'express';
import cors from 'cors';
import path from 'path';
import leaderboardRouter from './routes/leaderboard';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api', leaderboardRouter);

// Serve static files (client build) in production
const clientPath = path.join(__dirname, '..', 'public');
app.use(express.static(clientPath));

// SPA fallback - serve index.html for non-API routes
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(clientPath, 'index.html'));
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
