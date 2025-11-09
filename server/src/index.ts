import express, { Request, Response } from 'express';
import { createServer } from 'http';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/index.js';
import { Database } from './db/database.js';
import { RedisCache } from './cache/redis.js';
import { BiddingService } from './services/biddingService.js';
import { WSServer } from './websocket/server.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class Application {
  private app: express.Application;
  private server: ReturnType<typeof createServer>;
  private database: Database | null = null;
  private cache: RedisCache | null = null;
  private biddingService: BiddingService | null = null;
  private wsServer: WSServer | null = null;

  constructor() {
    this.app = express();
    this.server = createServer(this.app);
  }

  private setupMiddleware(): void {
    // CORS
    this.app.use(cors());
    
    // Parse JSON bodies
    this.app.use(express.json());
    
    // Serve static files from client dist directory
    const clientDistPath = path.join(__dirname, '../../client/dist');
    this.app.use(express.static(clientDistPath));
  }

  private setupRoutes(): void {
    // Health check endpoint
    this.app.get('/health', async (_req: Request, res: Response) => {
      const dbHealth = await this.database!.checkHealth();
      const redisHealth = await this.cache!.checkHealth();

      const status = dbHealth && redisHealth ? 'healthy' : 'unhealthy';
      const statusCode = dbHealth && redisHealth ? 200 : 503;

      res.status(statusCode).json({
        status,
        timestamp: new Date().toISOString(),
        services: {
          database: dbHealth ? 'up' : 'down',
          redis: redisHealth ? 'up' : 'down',
          websocket: this.wsServer ? 'up' : 'down',
        },
      });
    });

    // Readiness check endpoint
    this.app.get('/ready', async (_req: Request, res: Response) => {
      const dbHealth = await this.database!.checkHealth();
      
      if (dbHealth) {
        res.status(200).json({ status: 'ready' });
      } else {
        res.status(503).json({ status: 'not ready' });
      }
    });

    // Liveness check endpoint
    this.app.get('/live', (_req: Request, res: Response) => {
      res.status(200).json({ status: 'alive' });
    });

    // Metrics endpoint (basic)
    this.app.get('/metrics', (_req: Request, res: Response) => {
      const connections = this.wsServer ? this.wsServer.getConnectionCount() : 0;
      
      res.json({
        websocket_connections: connections,
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        timestamp: new Date().toISOString(),
      });
    });

    // Default route - serve React app
    this.app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
    });
  }

  async start(): Promise<void> {
    try {
      console.log('Starting Bidding Application...');
      console.log(`Environment: ${config.nodeEnv}`);
      console.log(`Port: ${config.wsPort}`);

      // Initialize database
      this.database = new Database();
      console.log('✓ Database initialized');

      // Initialize Redis
      this.cache = new RedisCache();
      await this.cache.connect();

      // Initialize bidding service
      this.biddingService = new BiddingService(this.database, this.cache);
      console.log('✓ Bidding service initialized');

      // Setup Express middleware and routes
      this.setupMiddleware();
      this.setupRoutes();

      // Start HTTP server
      this.server.listen(config.wsPort, () => {
        console.log(`✓ HTTP server listening on port ${config.wsPort}`);
      });

      // Initialize WebSocket server
      this.wsServer = new WSServer(this.server, this.biddingService, this.cache);

      console.log('✓ Application started successfully');
      console.log(`✓ Open http://localhost:${config.wsPort} in your browser`);

    } catch (error) {
      console.error('Failed to start application:', error);
      process.exit(1);
    }
  }

  async stop(): Promise<void> {
    console.log('Shutting down application...');
    
    if (this.wsServer) {
      this.wsServer.close();
    }

    if (this.cache) {
      await this.cache.close();
    }

    if (this.database) {
      await this.database.close();
    }

    this.server.close(() => {
      console.log('✓ Application shut down successfully');
      process.exit(0);
    });
  }
}

// Create and start application
const app = new Application();

// Handle shutdown signals
process.on('SIGTERM', () => {
  console.log('Received SIGTERM signal');
  app.stop();
});

process.on('SIGINT', () => {
  console.log('Received SIGINT signal');
  app.stop();
});

// Start the application
app.start();

