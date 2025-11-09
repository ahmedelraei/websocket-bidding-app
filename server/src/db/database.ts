import pg from 'pg';
import { config } from '../config/index.js';
import type { Bid, BidRow } from '../types/index.js';

const { Pool } = pg;

export class Database {
  private pool: pg.Pool;

  constructor() {
    this.pool = new Pool({
      connectionString: config.databaseUrl,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    this.pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });
  }

  async query(text: string, params?: unknown[]): Promise<pg.QueryResult> {
    const start = Date.now();
    try {
      const res = await this.pool.query(text, params);
      const duration = Date.now() - start;
      console.log('Executed query', { text, duration, rows: res.rowCount });
      return res;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  }

  async getAllBids(): Promise<Bid[]> {
    const query = 'SELECT id, bidder_name, amount, created_at FROM bids ORDER BY created_at DESC';
    const result = await this.query(query);
    return result.rows.map((row: BidRow) => ({
      bidId: row.id,
      bidderName: row.bidder_name,
      amount: parseFloat(row.amount),
      timestamp: row.created_at.toISOString(),
    }));
  }

  async getHighestBid(): Promise<Bid | null> {
    const query = 'SELECT id, bidder_name, amount, created_at FROM bids ORDER BY amount DESC, created_at DESC LIMIT 1';
    const result = await this.query(query);
    
    if (result.rows.length === 0) {
      return null;
    }

    const row: BidRow = result.rows[0];
    return {
      bidId: row.id,
      bidderName: row.bidder_name,
      amount: parseFloat(row.amount),
      timestamp: row.created_at.toISOString(),
    };
  }

  async insertBid(bidderName: string, amount: number): Promise<Bid> {
    const query = 'INSERT INTO bids (bidder_name, amount) VALUES ($1, $2) RETURNING id, bidder_name, amount, created_at';
    const result = await this.query(query, [bidderName, amount]);
    
    const row: BidRow = result.rows[0];
    return {
      bidId: row.id,
      bidderName: row.bidder_name,
      amount: parseFloat(row.amount),
      timestamp: row.created_at.toISOString(),
    };
  }

  async checkHealth(): Promise<boolean> {
    try {
      await this.query('SELECT 1');
      return true;
    } catch (error) {
      console.error('Database health check failed:', error);
      return false;
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

