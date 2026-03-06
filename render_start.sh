#!/bin/bash
set -e

echo "Starting Backend Engine..."
# Start backend in background on localhost
cd /app/backend && uvicorn main:app --host 0.0.0.0 --port 2000 &

# Wait for backend to be ready
echo "Waiting for backend on port 2000..."
sleep 5

echo "Starting Nginx Proxy..."
# Start nginx in foreground to keep container alive
# daemon off; ensures nginx stays in foreground
nginx -g "daemon off;"
