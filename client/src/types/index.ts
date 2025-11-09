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

export type ConnectionStatus = 'connected' | 'disconnected' | 'reconnecting';

export interface PlaceBidPayload {
  bidderName: string;
  amount: number;
}

export interface ErrorPayload {
  message: string;
  code: string;
}

export type ClientMessageType = 'PLACE_BID' | 'REQUEST_STATE';
export type ServerMessageType = 'BID_PLACED' | 'STATE_SYNC' | 'ERROR';

export interface ClientMessage {
  type: ClientMessageType;
  payload: PlaceBidPayload | Record<string, never>;
}

export interface ServerMessage {
  type: ServerMessageType;
  payload: Bid | AppState | ErrorPayload;
}

