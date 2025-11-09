import pg from 'pg';
import { config } from '../config/index.js';

const { Pool } = pg;

const schema = `
-- Create bids table
CREATE TABLE IF NOT EXISTS bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bidder_name VARCHAR(255) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_bids_amount ON bids(amount DESC);
CREATE INDEX IF NOT EXISTS idx_bids_created_at ON bids(created_at DESC);
`;

async function initDatabase(): Promise<void> {
  const pool = new Pool({
    connectionString: config.databaseUrl,
  });

  try {
    console.log('Connecting to database...');
    await pool.query(schema);
    console.log('✓ Database schema created successfully');
    
    // Check if there are any existing bids
    const result = await pool.query('SELECT COUNT(*) FROM bids');
    console.log(`✓ Current number of bids: ${result.rows[0].count}`);
    
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initDatabase();

