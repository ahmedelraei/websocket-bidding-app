import { config } from '../config/index.js';

export class RateLimiter {
  private limits: Map<string, number[]>;
  private maxBids: number;
  private windowMs: number;
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.limits = new Map();
    this.maxBids = config.rateLimit.maxBids;
    this.windowMs = config.rateLimit.windowMs;

    // Clean up old entries every minute
    this.cleanupInterval = setInterval(() => this.cleanup(), 60000);
  }

  checkLimit(connectionId: string): boolean {
    const now = Date.now();
    const timestamps = this.limits.get(connectionId) || [];

    // Remove timestamps outside the window
    const validTimestamps = timestamps.filter(ts => now - ts < this.windowMs);

    if (validTimestamps.length >= this.maxBids) {
      return false; // Rate limit exceeded
    }

    // Add current timestamp
    validTimestamps.push(now);
    this.limits.set(connectionId, validTimestamps);

    return true;
  }

  cleanup(): void {
    const now = Date.now();
    
    for (const [connectionId, timestamps] of this.limits.entries()) {
      const validTimestamps = timestamps.filter(ts => now - ts < this.windowMs);
      
      if (validTimestamps.length === 0) {
        this.limits.delete(connectionId);
      } else {
        this.limits.set(connectionId, validTimestamps);
      }
    }
  }

  removeConnection(connectionId: string): void {
    this.limits.delete(connectionId);
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
  }
}

