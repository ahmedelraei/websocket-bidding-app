import dotenv from 'dotenv';

dotenv.config();

export const config = {
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/bidding_app',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  wsPort: parseInt(process.env.WS_PORT || '8080', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  rateLimit: {
    maxBids: parseInt(process.env.RATE_LIMIT_MAX_BIDS || '10', 10),
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  },
} as const;

