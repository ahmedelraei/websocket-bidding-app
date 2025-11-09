import { useEffect, useRef, useState, useCallback } from "react";
import type { ConnectionStatus, AppState, Bid } from "../types";

interface UseWebSocketReturn {
  connectionStatus: ConnectionStatus;
  currentHighestBid: AppState["currentHighestBid"];
  bids: Bid[];
  placeBid: (bidderName: string, amount: number) => void;
  error: string | null;
  clearError: () => void;
}

export function useWebSocket(): UseWebSocketReturn {
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("reconnecting");
  const [currentHighestBid, setCurrentHighestBid] =
    useState<AppState["currentHighestBid"]>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectDelay = 30000; // 30 seconds

  const connect = useCallback(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    console.log("Connecting to WebSocket:", wsUrl);
    setConnectionStatus("reconnecting");

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("WebSocket connected");
        reconnectAttemptsRef.current = 0;
        setConnectionStatus("connected");

        // Request state sync
        ws.send(
          JSON.stringify({
            type: "REQUEST_STATE",
            payload: {},
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          switch (message.type) {
            case "STATE_SYNC":
              setCurrentHighestBid(message.payload.currentHighestBid);
              setBids(message.payload.bids);
              break;

            case "BID_PLACED":
              setBids((prev) => [message.payload, ...prev]);

              // Update highest bid if this is higher
              setCurrentHighestBid((prev) => {
                if (!prev || message.payload.amount > prev.amount) {
                  return {
                    bidderName: message.payload.bidderName,
                    amount: message.payload.amount,
                  };
                }
                return prev;
              });
              break;

            case "ERROR":
              setError(message.payload.message);
              break;

            default:
              console.log("Unknown message type:", message.type);
          }
        } catch (err) {
          console.error("Error parsing message:", err);
        }
      };

      ws.onclose = () => {
        console.log("WebSocket closed");
        setConnectionStatus("disconnected");
        scheduleReconnect();
      };

      ws.onerror = (err) => {
        console.error("WebSocket error:", err);
        setConnectionStatus("disconnected");
      };
    } catch (err) {
      console.error("Failed to create WebSocket:", err);
      scheduleReconnect();
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      return;
    }

    // Exponential backoff: 1s, 2s, 4s, 8s, 16s, max 30s
    const delay = Math.min(
      1000 * Math.pow(2, reconnectAttemptsRef.current),
      maxReconnectDelay
    );

    reconnectAttemptsRef.current++;

    console.log(
      `Reconnecting in ${delay / 1000} seconds... (attempt ${
        reconnectAttemptsRef.current
      })`
    );

    reconnectTimeoutRef.current = setTimeout(() => {
      reconnectTimeoutRef.current = null;
      connect();
    }, delay);
  }, [connect]);

  const placeBid = useCallback((bidderName: string, amount: number) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "PLACE_BID",
          payload: {
            bidderName,
            amount,
          },
        })
      );
      setError(null);
    } else {
      setError("Not connected to server. Please wait...");
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return {
    connectionStatus,
    currentHighestBid,
    bids,
    placeBid,
    error,
    clearError,
  };
}
