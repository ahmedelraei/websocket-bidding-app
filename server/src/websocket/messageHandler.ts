import { BiddingService } from '../services/biddingService.js';
import { RateLimiter } from './rateLimiter.js';
import type { ExtendedWebSocket, ClientMessage, Bid } from '../types/index.js';

export class MessageHandler {
  constructor(private biddingService: BiddingService) {}

  async handleMessage(ws: ExtendedWebSocket, message: string, rateLimiter: RateLimiter): Promise<void> {
    try {
      const data: ClientMessage = JSON.parse(message);
      
      switch (data.type) {
        case 'PLACE_BID':
          await this.handlePlaceBid(ws, data.payload as { bidderName: string; amount: number }, rateLimiter);
          break;
        
        case 'REQUEST_STATE':
          await this.handleRequestState(ws);
          break;
        
        default:
          console.log('Unknown message type:', data.type);
      }
    } catch (error) {
      console.error('Error handling message:', error);
      this.sendError(ws, 'Invalid message format', 'INVALID_MESSAGE');
    }
  }

  async handlePlaceBid(
    ws: ExtendedWebSocket, 
    payload: { bidderName: string; amount: number }, 
    rateLimiter: RateLimiter
  ): Promise<void> {
    // Check rate limit
    if (!rateLimiter.checkLimit(ws.id)) {
      this.sendError(ws, 'Rate limit exceeded. Maximum 10 bids per minute.', 'RATE_LIMIT_EXCEEDED');
      return;
    }

    const { bidderName, amount } = payload;
    const result = await this.biddingService.placeBid(bidderName, amount);

    if (!result.success) {
      this.sendError(ws, result.error || 'Unknown error', result.code || 'ERROR');
      return;
    }

    // Note: Broadcast is handled by Redis pub/sub in the WebSocket server
    // The bid will be broadcast to all clients when received from Redis
  }

  async handleRequestState(ws: ExtendedWebSocket): Promise<void> {
    try {
      const state = await this.biddingService.getState();
      
      ws.send(JSON.stringify({
        type: 'STATE_SYNC',
        payload: state,
      }));
    } catch (error) {
      console.error('Error handling state request:', error);
      this.sendError(ws, 'Unable to fetch state', 'STATE_ERROR');
    }
  }

  sendError(ws: ExtendedWebSocket, message: string, code: string): void {
    if (ws.readyState === 1) { // OPEN
      ws.send(JSON.stringify({
        type: 'ERROR',
        payload: { message, code },
      }));
    }
  }

  broadcastBid(clients: Set<ExtendedWebSocket>, bid: Bid): void {
    const message = JSON.stringify({
      type: 'BID_PLACED',
      payload: bid,
    });

    clients.forEach((client) => {
      if (client.readyState === 1) { // OPEN
        client.send(message);
      }
    });
  }
}

