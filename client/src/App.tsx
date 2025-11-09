import { ConnectionStatus } from './components/ConnectionStatus';
import { HighestBid } from './components/HighestBid';
import { BidForm } from './components/BidForm';
import { BidHistory } from './components/BidHistory';
import { useWebSocket } from './hooks/useWebSocket';
import './App.css';

function App() {
  const {
    connectionStatus,
    currentHighestBid,
    bids,
    placeBid,
    error,
    clearError,
  } = useWebSocket();

  return (
    <div className="container">
      <header className="header">
        <h1>𓀀 Ancient Treasures Auction 𓀀</h1>
        <ConnectionStatus status={connectionStatus} />
      </header>

      <div className="main-content">
        <div className="left-panel">
          <HighestBid highestBid={currentHighestBid} />
          <BidForm
            onPlaceBid={placeBid}
            highestBid={currentHighestBid}
            serverError={error}
            onClearError={clearError}
            isConnected={connectionStatus === 'connected'}
          />
        </div>

        <div className="right-panel">
          <BidHistory bids={bids} />
        </div>
      </div>

      <div className="product-info">
        <h3>⚱️ Featured Item: Ancient Egyptian Scarab Amulet</h3>
        <p>A rare pharaonic souvenir from the New Kingdom era - Symbol of rebirth and eternal life</p>
      </div>
    </div>
  );
}

export default App;

