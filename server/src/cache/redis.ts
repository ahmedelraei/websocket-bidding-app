import { createClient, RedisClientType } from 'redis';
import { config } from '../config/index.js';
import type { HighestBid, Bid } from '../types/index.js';

export class RedisCache {
  private client: RedisClientType | null = null;
  private subscriber: RedisClientType | null = null;
  private isConnected: boolean = false;

  async connect(): Promise<boolean> {
    try {
      // Main client for operations
      this.client = createClient({
        url: config.redisUrl,
      }) as RedisClientType;

      this.client.on('error', (err) => {
        console.error('Redis Client Error:', err);
        this.isConnected = false;
      });

      this.client.on('connect', () => {
        console.log('✓ Redis connected');
        this.isConnected = true;
      });

      await this.client.connect();

      // Separate client for pub/sub
      this.subscriber = this.client.duplicate();
      await this.subscriber.connect();

      console.log('✓ Redis pub/sub client connected');
      
      return true;
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      this.isConnected = false;
      return false;
    }
  }

  async getHighestBid(): Promise<HighestBid | null> {
    if (!this.isConnected || !this.client) return null;
    
    try {
      const data = await this.client.get('highest_bid');
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting highest bid from Redis:', error);
      return null;
    }
  }

  async setHighestBid(bid: HighestBid): Promise<boolean> {
    if (!this.isConnected || !this.client) return false;
    
    try {
      await this.client.set('highest_bid', JSON.stringify(bid));
      return true;
    } catch (error) {
      console.error('Error setting highest bid in Redis:', error);
      return false;
    }
  }

  async publishBid(bid: Bid): Promise<boolean> {
    if (!this.isConnected || !this.client) return false;
    
    try {
      await this.client.publish('bid_updates', JSON.stringify(bid));
      return true;
    } catch (error) {
      console.error('Error publishing bid to Redis:', error);
      return false;
    }
  }

  async subscribeToBids(callback: (bid: Bid) => void): Promise<boolean> {
    if (!this.subscriber) {
      console.error('Subscriber not initialized');
      return false;
    }

    try {
      await this.subscriber.subscribe('bid_updates', (message) => {
        try {
          const bid: Bid = JSON.parse(message);
          callback(bid);
        } catch (error) {
          console.error('Error parsing bid message:', error);
        }
      });
      return true;
    } catch (error) {
      console.error('Error subscribing to bids:', error);
      return false;
    }
  }

  async checkHealth(): Promise<boolean> {
    if (!this.isConnected || !this.client) return false;
    
    try {
      await this.client.ping();
      return true;
    } catch (error) {
      console.error('Redis health check failed:', error);
      return false;
    }
  }

  async close(): Promise<void> {
    try {
      if (this.subscriber) {
        await this.subscriber.quit();
      }
      if (this.client) {
        await this.client.quit();
      }
    } catch (error) {
      console.error('Error closing Redis connections:', error);
    }
  }
}

