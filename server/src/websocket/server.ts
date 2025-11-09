import { WebSocketServer, WebSocket } from 'ws';
import { Server as HTTPServer } from 'http';
import { v4 as uuidv4 } from 'uuid';
import { MessageHandler } from './messageHandler.js';
import { RateLimiter } from './rateLimiter.js';
import { BiddingService } from '../services/biddingService.js';
import { RedisCache } from '../cache/redis.js';
import type { ExtendedWebSocket } from '../types/index.js';
import type { IncomingMessage } from 'http';

export class WSServer {
  private wss: WebSocketServer;
  private clients: Set<ExtendedWebSocket>;
  private messageHandler: MessageHandler;
  private rateLimiter: RateLimiter;
  private heartbeatInterval: NodeJS.Timeout;

  constructor(
    httpServer: HTTPServer,
    biddingService: BiddingService,
    cache: RedisCache
  ) {
    this.wss = new WebSocketServer({ server: httpServer });
    this.clients = new Set();
    this.messageHandler = new MessageHandler(biddingService);
    this.rateLimiter = new RateLimiter();

    this.setupWebSocketServer();
    this.subscribeToRedis(cache);
    this.heartbeatInterval = this.startHeartbeat();
  }

  private setupWebSocketServer(): void {
    this.wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
      const extWs = ws as ExtendedWebSocket;
      
      // Assign unique ID to connection
      extWs.id = uuidv4();
      extWs.isAlive = true;

      console.log(`New WebSocket connection: ${extWs.id} from ${req.socket.remoteAddress}`);
      
      this.clients.add(extWs);

      // Send initial state
      this.sendInitialState(extWs);

      // Handle pong
      extWs.on('pong', () => {
        extWs.isAlive = true;
      });

      // Handle messages
      extWs.on('message', async (message: Buffer) => {
        await this.messageHandler.handleMessage(extWs, message.toString(), this.rateLimiter);
      });

      // Handle close
      extWs.on('close', () => {
        console.log(`WebSocket connection closed: ${extWs.id}`);
        this.clients.delete(extWs);
        this.rateLimiter.removeConnection(extWs.id);
      });

      // Handle errors
      extWs.on('error', (error: Error) => {
        console.error(`WebSocket error for ${extWs.id}:`, error);
      });
    });

    console.log('✓ WebSocket server initialized');
  }

  private async sendInitialState(ws: ExtendedWebSocket): Promise<void> {
    try {
      const state = await this.messageHandler['biddingService'].getState();
      
      if (ws.readyState === 1) { // OPEN
        ws.send(JSON.stringify({
          type: 'STATE_SYNC',
          payload: state,
        }));
      }
    } catch (error) {
      console.error('Error sending initial state:', error);
    }
  }

  private subscribeToRedis(cache: RedisCache): void {
    // Subscribe to bid updates from Redis pub/sub
    cache.subscribeToBids((bid) => {
      console.log('Received bid from Redis pub/sub:', bid);
      this.messageHandler.broadcastBid(this.clients, bid);
    });
  }

  private startHeartbeat(): NodeJS.Timeout {
    // Heartbeat to detect broken connections
    return setInterval(() => {
      this.clients.forEach((ws) => {
        if (ws.isAlive === false) {
          console.log(`Terminating dead connection: ${ws.id}`);
          this.clients.delete(ws);
          this.rateLimiter.removeConnection(ws.id);
          return ws.terminate();
        }

        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);
  }

  getConnectionCount(): number {
    return this.clients.size;
  }

  close(): void {
    clearInterval(this.heartbeatInterval);
    this.rateLimiter.destroy();
    this.wss.close();
  }
}

