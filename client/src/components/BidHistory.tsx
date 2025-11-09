import { useEffect, useRef } from 'react';
import type { Bid } from '../types';

interface BidHistoryProps {
  bids: Bid[];
}

export function BidHistory({ bids }: BidHistoryProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const prevBidsLengthRef = useRef(0);

  useEffect(() => {
    // Auto-scroll to top when new bid is added
    if (bids.length > prevBidsLengthRef.current && listRef.current) {
      const firstChild = listRef.current.firstElementChild;
      if (firstChild) {
        firstChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
    prevBidsLengthRef.current = bids.length;
  }, [bids]);

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);

    if (diffSecs < 60) {
      return 'Just now';
    } else if (diffMins < 60) {
      return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleString();
    }
  };

  if (bids.length === 0) {
    return (
      <div className="bid-history-card">
        <h2>Bid History</h2>
        <div className="bid-history-list">
          <div className="no-history">No bids yet</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bid-history-card">
      <h2>Bid History</h2>
      <div className="bid-history-list" ref={listRef}>
        {bids.map((bid, index) => (
          <div
            key={bid.bidId}
            className={`bid-item ${index === 0 ? 'new-bid' : ''}`}
          >
            <div className="bid-item-header">
              <span className="bid-item-name">{bid.bidderName}</span>
              <span className="bid-item-amount">${bid.amount.toFixed(2)}</span>
            </div>
            <div className="bid-item-time">{formatTimestamp(bid.timestamp)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

