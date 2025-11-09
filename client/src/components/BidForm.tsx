import { useState, useEffect, FormEvent } from 'react';
import type { HighestBid } from '../types';

interface BidFormProps {
  onPlaceBid: (bidderName: string, amount: number) => void;
  highestBid: HighestBid | null;
  serverError: string | null;
  onClearError: () => void;
  isConnected: boolean;
}

export function BidForm({ onPlaceBid, highestBid, serverError, onClearError, isConnected }: BidFormProps) {
  const [bidderName, setBidderName] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [localError, setLocalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load bidder name from localStorage
  useEffect(() => {
    const savedName = localStorage.getItem('bidderName');
    if (savedName) {
      setBidderName(savedName);
    }
  }, []);

  // Save bidder name to localStorage
  const handleNameChange = (value: string) => {
    setBidderName(value);
    localStorage.setItem('bidderName', value);
  };

  const validateForm = (): boolean => {
    setLocalError('');
    onClearError();

    if (!bidderName.trim()) {
      setLocalError('Please enter your name');
      return false;
    }

    const amount = parseFloat(bidAmount);
    if (isNaN(amount) || amount <= 0) {
      setLocalError('Please enter a valid bid amount');
      return false;
    }

    if (highestBid && amount <= highestBid.amount) {
      setLocalError(`Bid must be higher than $${highestBid.amount.toFixed(2)}`);
      return false;
    }

    return true;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!isConnected) {
      setLocalError('Not connected to server. Please wait...');
      return;
    }

    if (!validateForm()) {
      return;
    }

    const amount = parseFloat(bidAmount);
    setIsSubmitting(true);
    onPlaceBid(bidderName.trim(), amount);

    // Re-enable after a short delay
    setTimeout(() => {
      setIsSubmitting(false);
      setBidAmount('');
    }, 500);
  };

  const errorMessage = serverError || localError;

  return (
    <div className="bidding-form-card">
      <h3>Place Your Bid</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="bidderName">Your Name</label>
          <input
            type="text"
            id="bidderName"
            value={bidderName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Enter your name"
            maxLength={255}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="bidAmount">Bid Amount ($)</label>
          <input
            type="number"
            id="bidAmount"
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
            placeholder="Enter amount"
            step="0.01"
            min="0.01"
            required
          />
        </div>
        {errorMessage && <div className="error-message">{errorMessage}</div>}
        <button
          type="submit"
          className="submit-btn"
          disabled={isSubmitting || !isConnected}
        >
          {isSubmitting ? 'Placing Bid...' : 'Place Bid'}
        </button>
      </form>
    </div>
  );
}

