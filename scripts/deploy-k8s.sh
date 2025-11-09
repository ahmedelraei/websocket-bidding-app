#!/bin/bash

# Kubernetes Deployment Script for Bidding Application
set -e

echo "🚀 Deploying Bidding Application to Kubernetes..."

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo "❌ kubectl not found. Please install kubectl first."
    exit 1
fi

# Apply configurations in order
echo "📦 Creating namespace..."
kubectl apply -f k8s/namespace.yaml

echo "⚙️  Applying ConfigMap..."
kubectl apply -f k8s/configmap.yaml

echo "🔐 Applying Secrets..."
kubectl apply -f k8s/secrets.yaml

echo "🗄️  Deploying PostgreSQL..."
kubectl apply -f k8s/postgres-deployment.yaml

echo "💾 Deploying Redis..."
kubectl apply -f k8s/redis-deployment.yaml

echo "⏳ Waiting for databases to be ready..."
kubectl wait --for=condition=ready pod -l app=postgres -n bidding-app --timeout=120s
kubectl wait --for=condition=ready pod -l app=redis -n bidding-app --timeout=120s

echo "🔧 Initializing database..."
kubectl apply -f k8s/init-job.yaml
kubectl wait --for=condition=complete job/bidding-db-init -n bidding-app --timeout=60s

echo "🚀 Deploying application..."
kubectl apply -f k8s/app-deployment.yaml

echo "📊 Enabling autoscaling..."
kubectl apply -f k8s/hpa.yaml

echo "✅ Deployment complete!"
echo ""
echo "📋 Checking status..."
kubectl get pods -n bidding-app
echo ""
kubectl get services -n bidding-app
echo ""
echo "🎉 Application deployed successfully!"
echo ""
echo "To access the application:"
echo "  kubectl port-forward service/bidding-app-service 8080:80 -n bidding-app"
echo "  Then open http://localhost:8080"

