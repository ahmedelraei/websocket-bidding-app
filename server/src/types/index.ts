import { WebSocket } from 'ws';

export interface Bid {
  bidId: string;
  bidderName: string;
  amount: number;
  timestamp: string;
}

export interface HighestBid {
  bidderName: string;
  amount: number;
}

export interface AppState {
  currentHighestBid: HighestBid | null;
  bids: Bid[];
}

// WebSocket Message Types
export type MessageType = 'PLACE_BID' | 'REQUEST_STATE' | 'BID_PLACED' | 'STATE_SYNC' | 'ERROR';

export interface PlaceBidPayload {
  bidderName: string;
  amount: number;
}

export interface ErrorPayload {
  message: string;
  code: string;
}

export interface ClientMessage {
  type: 'PLACE_BID' | 'REQUEST_STATE';
  payload: PlaceBidPayload | Record<string, never>;
}

export interface ServerMessage {
  type: 'BID_PLACED' | 'STATE_SYNC' | 'ERROR';
  payload: Bid | AppState | ErrorPayload;
}

// Extended WebSocket with custom properties
export interface ExtendedWebSocket extends WebSocket {
  id: string;
  isAlive: boolean;
}

// Service Response Types
export interface BidResult {
  success: boolean;
  bid?: Bid;
  error?: string;
  code?: string;
}

// Database Row Types
export interface BidRow {
  id: string;
  bidder_name: string;
  amount: string;
  created_at: Date;
}

