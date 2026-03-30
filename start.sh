#!/bin/bash
# VShop - Start Script
# Backend: 8002 | Frontend: 3003

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_PORT=8002
FRONTEND_PORT=3003

echo "🚀 Starting VShop..."

# Kill existing vshop processes on these ports
fuser -k ${BACKEND_PORT}/tcp 2>/dev/null && echo "  Killed old backend on :${BACKEND_PORT}"
fuser -k ${FRONTEND_PORT}/tcp 2>/dev/null && echo "  Killed old frontend on :${FRONTEND_PORT}"

sleep 1

# Start backend
echo "  Starting backend on :${BACKEND_PORT}..."
cd "$PROJECT_DIR/backend"
nohup uvicorn main:app --host 0.0.0.0 --port $BACKEND_PORT --reload \
  > /tmp/vshop-backend.log 2>&1 &
echo "  Backend PID: $!"

# Start frontend
echo "  Starting frontend on :${FRONTEND_PORT}..."
cd "$PROJECT_DIR/frontend"
nohup npm run dev -- --port $FRONTEND_PORT \
  > /tmp/vshop-frontend.log 2>&1 &
echo "  Frontend PID: $!"

sleep 4
echo ""
echo "✅ VShop running:"
echo "   Frontend → http://localhost:${FRONTEND_PORT}"
echo "   Backend  → http://localhost:${BACKEND_PORT}"
echo "   Docs     → http://localhost:${BACKEND_PORT}/docs"
echo ""
echo "📋 Logs:"
echo "   tail -f /tmp/vshop-backend.log"
echo "   tail -f /tmp/vshop-frontend.log"
