import type { ConnectionStatus as Status } from '../types';

interface ConnectionStatusProps {
  status: Status;
}

export function ConnectionStatus({ status }: ConnectionStatusProps) {
  const getStatusText = () => {
    switch (status) {
      case 'connected':
        return 'Connected';
      case 'disconnected':
        return 'Disconnected';
      case 'reconnecting':
        return 'Connecting...';
    }
  };

  return (
    <div className="connection-status">
      <span className={`status-dot ${status}`}></span>
      <span>{getStatusText()}</span>
    </div>
  );
}

