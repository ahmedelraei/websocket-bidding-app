# WebSocket Bidding Application

A production-ready, real-time bidding application built with WebSocket, TypeScript, React 19, Redis, and PostgreSQL. Supports horizontal scaling with multiple server instances for high availability and performance.

## 🎯 Features

- **Real-time Bidding**: Instant bid updates using WebSocket connections
- **Horizontal Scaling**: Multiple server pods with Redis pub/sub for cross-pod communication
- **Connection Resilience**: Automatic reconnection with exponential backoff
- **State Persistence**: PostgreSQL for durable storage, Redis for caching
- **Modern UI**: Beautiful React 19 interface with TypeScript
- **Production Ready**: Docker and Kubernetes deployment configurations
- **Health Checks**: Comprehensive health, readiness, and liveness endpoints
- **Rate Limiting**: 10 bids per minute per connection
- **Input Sanitization**: XSS prevention and validation

## 🏗️ Architecture

```
┌─────────────┐
│   Browser   │
│  (React 19) │
└──────┬──────┘
       │ WebSocket
       │
┌──────▼──────────────────────────┐
│   Load Balancer (Nginx/K8s)     │
│   (Sticky sessions for WS)      │
└──────┬──────────┬───────────────┘
       │          │
┌──────▼──────┐ ┌─▼──────────────┐
│ Server Pod 1│ │ Server Pod N   │
│ (Node.js)   │ │ (Node.js)      │
└──────┬──────┘ └─┬──────────────┘
       │           │
       └─────┬─────┘
             │
    ┌────────▼────────┐
    │  Redis Cluster  │
    │  (Pub/Sub +     │
    │   Cache)        │
    └─────────────────┘
             │
    ┌────────▼─────────┐
    │   PostgreSQL     │
    │   (Persistence)  │
    └──────────────────┘
```

## 🛠️ Technology Stack

### Backend
- **Node.js 22** with TypeScript
- **Express** - HTTP server
- **ws** - WebSocket library
- **PostgreSQL 16** - Persistent storage
- **Redis 7** - Caching and pub/sub
- **uuid** - Unique ID generation

### Frontend
- **React 19** with TypeScript
- **Vite** - Build tool
- **WebSocket API** - Native browser WebSocket

### Infrastructure
- **Docker** - Containerization
- **Kubernetes** - Orchestration
- **Nginx** - Load balancing

## 📋 Prerequisites

- Node.js 22+
- PostgreSQL 16+
- Redis 7+
- Docker (for containerized deployment)
- Kubernetes (for production deployment)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd websocket-bidding-app
```

### 2. Install Dependencies

```bash
# Install root dependencies (server)
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 3. Setup Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/bidding_app
REDIS_URL=redis://localhost:6379
WS_PORT=8080
NODE_ENV=development
RATE_LIMIT_MAX_BIDS=10
RATE_LIMIT_WINDOW_MS=60000
```

### 4. Start PostgreSQL and Redis

**Option A: Using Docker Compose (Recommended)**

```bash
docker-compose up postgres redis -d
```

**Option B: Local Installation**

Install and start PostgreSQL and Redis on your system.

### 5. Initialize Database

```bash
npm run db:init
```

### 6. Start Development Servers

**Terminal 1 - Backend:**
```bash
npm run dev
```

**Terminal 2 - Frontend:**
```bash
npm run client:dev
```

### 7. Open the Application

Navigate to `http://localhost:5173` in your browser.

## 🐳 Docker Deployment

### Build and Run with Docker Compose

```bash
# Build and start all services
docker-compose up --build

# Run in detached mode
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

This will start:
- 3 application server instances (ports 8080, 8081, 8082)
- PostgreSQL database (port 5432)
- Redis cache (port 6379)
- Nginx load balancer (port 80)

Access the application at `http://localhost`

### Test Horizontal Scaling

1. Open multiple browser windows at `http://localhost`
2. Place bids from different windows
3. Kill a pod: `docker stop bidding-app-1`
4. Verify clients reconnect and sync continues
5. Restart pod: `docker start bidding-app-1`

## ☸️ Kubernetes Deployment

### Prerequisites

- Kubernetes cluster (local: minikube, kind, or cloud: EKS, GKE, AKS)
- kubectl configured
- Docker image built and pushed to registry

### Build and Push Docker Image

```bash
# Build image
docker build -t bidding-app:latest .

# Tag for registry (example for DockerHub)
docker tag bidding-app:latest <your-registry>/bidding-app:latest

# Push to registry
docker push <your-registry>/bidding-app:latest
```

### Deploy to Kubernetes

```bash
# Create namespace and resources
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml

# Deploy PostgreSQL and Redis
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/redis-deployment.yaml

# Wait for databases to be ready
kubectl wait --for=condition=ready pod -l app=postgres -n bidding-app --timeout=120s
kubectl wait --for=condition=ready pod -l app=redis -n bidding-app --timeout=120s

# Initialize database
kubectl apply -f k8s/init-job.yaml

# Deploy application
kubectl apply -f k8s/app-deployment.yaml

# Enable autoscaling (optional)
kubectl apply -f k8s/hpa.yaml
```

### Verify Deployment

```bash
# Check pods
kubectl get pods -n bidding-app

# Check services
kubectl get services -n bidding-app

# View logs
kubectl logs -f -l app=bidding-app -n bidding-app

# Get load balancer IP
kubectl get service bidding-app-service -n bidding-app
```

### Access the Application

```bash
# Port forward (for testing)
kubectl port-forward service/bidding-app-service 8080:80 -n bidding-app
```

Then open `http://localhost:8080`

## 📊 Monitoring

### Health Endpoints

- **Health Check**: `GET /health` - Overall system health
- **Readiness**: `GET /ready` - Pod readiness status
- **Liveness**: `GET /live` - Pod liveness status
- **Metrics**: `GET /metrics` - Basic metrics (connections, uptime, memory)

### Example Health Check Response

```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "services": {
    "database": "up",
    "redis": "up",
    "websocket": "up"
  }
}
```

## 🧪 Testing

### Manual Testing Scenarios

#### Test 1: Basic Bidding
1. Open application in browser
2. Enter your name
3. Place a bid
4. Verify bid appears in history and updates highest bid

#### Test 2: Multi-User Bidding
1. Open application in 2+ browser windows
2. Place bids from different windows
3. Verify all windows show real-time updates

#### Test 3: Connection Resilience
1. Open application
2. Stop server: `docker stop bidding-app-1`
3. Verify "Reconnecting..." status appears
4. Start server: `docker start bidding-app-1`
5. Verify automatic reconnection and state sync

#### Test 4: Browser Refresh
1. Place several bids
2. Refresh browser (F5)
3. Verify:
   - Your name is preserved (localStorage)
   - Bid history is restored
   - Connection is re-established

#### Test 5: Rate Limiting
1. Place 10 bids quickly
2. Try to place 11th bid
3. Verify error message: "Rate limit exceeded"

#### Test 6: Validation
1. Try to bid without name → Error
2. Try to bid with negative amount → Error
3. Try to bid lower than current highest → Error

### Load Testing

Use a tool like `artillery` or `k6`:

```bash
# Install artillery
npm install -g artillery

# Run load test
artillery quick --count 100 --num 10 http://localhost:8080
```

## 📁 Project Structure

```
websocket-bidding-app/
├── server/                    # Backend TypeScript code
│   ├── src/
│   │   ├── cache/            # Redis cache implementation
│   │   ├── config/           # Configuration management
│   │   ├── db/               # PostgreSQL database layer
│   │   ├── scripts/          # Database initialization
│   │   ├── services/         # Business logic
│   │   ├── types/            # TypeScript type definitions
│   │   ├── websocket/        # WebSocket server & handlers
│   │   └── index.ts          # Application entry point
│   └── tsconfig.json
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── types/            # TypeScript types
│   │   ├── App.tsx           # Main App component
│   │   ├── App.css           # Styles
│   │   └── main.tsx          # Entry point
│   ├── index.html
│   ├── vite.config.ts
│   └── tsconfig.json
├── k8s/                       # Kubernetes manifests
│   ├── namespace.yaml
│   ├── configmap.yaml
│   ├── secrets.yaml
│   ├── postgres-deployment.yaml
│   ├── redis-deployment.yaml
│   ├── app-deployment.yaml
│   ├── hpa.yaml
│   └── init-job.yaml
├── Dockerfile                 # Multi-stage Docker build
├── docker-compose.yml         # Local development setup
├── nginx.conf                 # Load balancer configuration
├── package.json               # Root dependencies
└── README.md                  # This file
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/bidding_app` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `WS_PORT` | WebSocket server port | `8080` |
| `NODE_ENV` | Environment (development/production) | `development` |
| `RATE_LIMIT_MAX_BIDS` | Max bids per window | `10` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window (ms) | `60000` |

### Database Schema

```sql
CREATE TABLE bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bidder_name VARCHAR(255) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_bids_amount ON bids(amount DESC);
CREATE INDEX idx_bids_created_at ON bids(created_at DESC);
```

## 📡 WebSocket API

### Client → Server Messages

#### Place Bid
```json
{
  "type": "PLACE_BID",
  "payload": {
    "bidderName": "John Doe",
    "amount": 150.50
  }
}
```

#### Request State
```json
{
  "type": "REQUEST_STATE",
  "payload": {}
}
```

### Server → Client Messages

#### Bid Placed
```json
{
  "type": "BID_PLACED",
  "payload": {
    "bidId": "550e8400-e29b-41d4-a716-446655440000",
    "bidderName": "John Doe",
    "amount": 150.50,
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

#### State Sync
```json
{
  "type": "STATE_SYNC",
  "payload": {
    "currentHighestBid": {
      "bidderName": "John Doe",
      "amount": 150.50
    },
    "bids": [
      {
        "bidId": "...",
        "bidderName": "John Doe",
        "amount": 150.50,
        "timestamp": "2024-01-15T10:30:00.000Z"
      }
    ]
  }
}
```

#### Error
```json
{
  "type": "ERROR",
  "payload": {
    "message": "Bid must exceed current highest bid",
    "code": "BID_TOO_LOW"
  }
}
```

## 🔒 Security Features

- **Input Sanitization**: XSS prevention for bidder names
- **Rate Limiting**: 10 bids per connection per minute
- **Validation**: Server-side validation of all inputs
- **WebSocket Origin Validation**: Configurable allowed origins
- **Non-root Docker User**: Enhanced container security

## 🚧 Troubleshooting

### Issue: WebSocket Connection Fails

**Solution:**
- Check if backend server is running on port 8080
- Verify firewall rules
- Check browser console for errors

### Issue: Database Connection Error

**Solution:**
```bash
# Check PostgreSQL is running
docker-compose ps postgres

# View logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

### Issue: Redis Connection Error

**Solution:**
```bash
# Check Redis is running
docker-compose ps redis

# Test Redis
docker exec -it bidding-redis redis-cli ping

# Restart Redis
docker-compose restart redis
```

### Issue: Bids Not Syncing Across Pods

**Solution:**
- Verify Redis pub/sub is working
- Check Redis connection in all pods
- View logs: `kubectl logs -l app=bidding-app -n bidding-app`

## 📈 Performance Considerations

- **WebSocket Message Latency**: < 100ms under normal conditions
- **Concurrent Connections**: 100+ per pod
- **Horizontal Scaling**: 3-10 pods recommended
- **Database**: PostgreSQL connection pooling (max 20 connections)
- **Redis**: Separate clients for operations and pub/sub

## 🔮 Future Enhancements

- [ ] User authentication/authorization
- [ ] Multiple concurrent auctions
- [ ] Auction timer with auto-close
- [ ] Bid history pagination
- [ ] Admin panel
- [ ] Email notifications
- [ ] Minimum bid increment rules
- [ ] Reserve price functionality
- [ ] Real-time active bidders count
- [ ] Comprehensive test suite
- [ ] Observability (Prometheus, Grafana)

## 📄 License

ISC

## 👥 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write/update tests
5. Submit a pull request

## 📞 Support

For issues and questions:
- Open a GitHub issue
- Check existing documentation
- Review troubleshooting section

---

**Built with ❤️ using TypeScript, React 19, WebSocket, Redis, and PostgreSQL**

