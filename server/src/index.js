import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import healthRouter from './routes/health.js';
import chatRouter from './routes/chat.js';

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api', healthRouter);
app.use('/api', chatRouter);

app.listen(config.port, () => {
  console.log(`Quark Glasses AI server running on port ${config.port}`);
  if (!config.anthropicApiKey) {
    console.warn('WARNING: ANTHROPIC_API_KEY not set. Claude API calls will fail.');
  }
});
