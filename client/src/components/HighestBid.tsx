import { useEffect, useState } from 'react';
import type { HighestBid as HighestBidType } from '../types';

interface HighestBidProps {
  highestBid: HighestBidType | null;
}

export function HighestBid({ highestBid }: HighestBidProps) {
  const [animate, setAnimate] = useState(false);
  const [prevAmount, setPrevAmount] = useState<number | null>(null);

  useEffect(() => {
    if (highestBid && highestBid.amount !== prevAmount) {
      setAnimate(true);
      setPrevAmount(highestBid.amount);
      const timer = setTimeout(() => setAnimate(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [highestBid, prevAmount]);

  if (!highestBid) {
    return (
      <div className="highest-bid-card">
        <h2>Current Highest Bid</h2>
        <div className="highest-bid-content">
          <div className="no-bids">No bids yet. Be the first!</div>
        </div>
      </div>
    );
  }

  return (
    <div className="highest-bid-card">
      <h2>Current Highest Bid</h2>
      <div className="highest-bid-content">
        <div className={`bid-amount ${animate ? 'highest-bid-highlight' : ''}`}>
          ${highestBid.amount.toFixed(2)}
        </div>
        <div className="bid-winner">
          Winner: <strong>{highestBid.bidderName}</strong>
        </div>
      </div>
    </div>
  );
}

