#!/bin/bash

# Kubernetes Cleanup Script for Bidding Application
set -e

echo "🧹 Cleaning up Bidding Application from Kubernetes..."

# Delete in reverse order
echo "🗑️  Deleting HPA..."
kubectl delete -f k8s/hpa.yaml --ignore-not-found

echo "🗑️  Deleting application..."
kubectl delete -f k8s/app-deployment.yaml --ignore-not-found

echo "🗑️  Deleting init job..."
kubectl delete -f k8s/init-job.yaml --ignore-not-found

echo "🗑️  Deleting Redis..."
kubectl delete -f k8s/redis-deployment.yaml --ignore-not-found

echo "🗑️  Deleting PostgreSQL..."
kubectl delete -f k8s/postgres-deployment.yaml --ignore-not-found

echo "🗑️  Deleting secrets..."
kubectl delete -f k8s/secrets.yaml --ignore-not-found

echo "🗑️  Deleting configmap..."
kubectl delete -f k8s/configmap.yaml --ignore-not-found

echo "🗑️  Deleting namespace..."
kubectl delete -f k8s/namespace.yaml --ignore-not-found

echo "✅ Cleanup complete!"

