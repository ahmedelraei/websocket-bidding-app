import { Database } from '../db/database.js';
import { RedisCache } from '../cache/redis.js';
import type { BidResult, AppState } from '../types/index.js';

export class BiddingService {
  constructor(
    private database: Database,
    private cache: RedisCache
  ) {}

  validateBid(bidderName: string, amount: number): string[] {
    const errors: string[] = [];

    if (!bidderName || typeof bidderName !== 'string' || bidderName.trim().length === 0) {
      errors.push('Bidder name is required');
    }

    if (bidderName && bidderName.length > 255) {
      errors.push('Bidder name must be less than 255 characters');
    }

    if (typeof amount !== 'number' || isNaN(amount)) {
      errors.push('Bid amount must be a valid number');
    }

    if (amount <= 0) {
      errors.push('Bid amount must be greater than 0');
    }

    return errors;
  }

  sanitizeBidderName(name: string): string {
    // Basic XSS prevention
    return name
      .trim()
      .replace(/[<>]/g, '')
      .substring(0, 255);
  }

  async placeBid(bidderName: string, amount: number): Promise<BidResult> {
    // Validate input
    const validationErrors = this.validateBid(bidderName, amount);
    if (validationErrors.length > 0) {
      return {
        success: false,
        error: validationErrors.join(', '),
        code: 'INVALID_INPUT',
      };
    }

    // Sanitize bidder name
    const sanitizedName = this.sanitizeBidderName(bidderName);

    try {
      // Get current highest bid
      let currentHighest = await this.cache.getHighestBid();
      
      // Fallback to database if Redis is unavailable
      if (!currentHighest) {
        const dbHighest = await this.database.getHighestBid();
        currentHighest = dbHighest ? { bidderName: dbHighest.bidderName, amount: dbHighest.amount } : { bidderName: '', amount: 0 };
      }

      // Check if bid is higher than current highest
      if (amount <= currentHighest.amount) {
        return {
          success: false,
          error: `Bid must exceed current highest bid of $${currentHighest.amount.toFixed(2)}`,
          code: 'BID_TOO_LOW',
        };
      }

      // Insert bid into database
      const newBid = await this.database.insertBid(sanitizedName, amount);

      // Update cache with new highest bid
      await this.cache.setHighestBid({
        bidderName: newBid.bidderName,
        amount: newBid.amount,
      });

      // Publish bid to all pods via Redis pub/sub
      await this.cache.publishBid(newBid);

      return {
        success: true,
        bid: newBid,
      };
    } catch (error) {
      console.error('Error placing bid:', error);
      return {
        success: false,
        error: 'Unable to process bid, please retry',
        code: 'INTERNAL_ERROR',
      };
    }
  }

  async getState(): Promise<AppState> {
    try {
      // Get all bids from database
      const bids = await this.database.getAllBids();

      // Get highest bid
      const currentHighestBid = bids.length > 0 
        ? { bidderName: bids[0].bidderName, amount: bids[0].amount }
        : null;

      return {
        currentHighestBid,
        bids,
      };
    } catch (error) {
      console.error('Error getting state:', error);
      throw error;
    }
  }
}

