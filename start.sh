#!/bin/bash
# VShop - Start Script
# Ports are configured in:
#   backend/.env  → PORT=8002
#   frontend/.env.local → PORT=3001

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Load backend port from .env
BACKEND_PORT=$(grep -E '^PORT=' "$PROJECT_DIR/backend/.env" | cut -d= -f2)
BACKEND_PORT=${BACKEND_PORT:-8002}

# Load frontend port from .env.local
FRONTEND_PORT=$(grep -E '^PORT=' "$PROJECT_DIR/frontend/.env.local" | cut -d= -f2)
FRONTEND_PORT=${FRONTEND_PORT:-3001}

echo "🚀 Starting VShop..."
echo "   Backend  → :${BACKEND_PORT}  (from backend/.env)"
echo "   Frontend → :${FRONTEND_PORT} (from frontend/.env.local)"

# Kill existing processes on these ports
fuser -k ${BACKEND_PORT}/tcp 2>/dev/null && echo "  ↳ Killed old backend on :${BACKEND_PORT}"
fuser -k ${FRONTEND_PORT}/tcp 2>/dev/null && echo "  ↳ Killed old frontend on :${FRONTEND_PORT}"

sleep 1

# Start backend
echo "  Starting backend..."
cd "$PROJECT_DIR/backend"
nohup uvicorn main:app --host 0.0.0.0 --port $BACKEND_PORT --reload \
  > /tmp/vshop-backend.log 2>&1 &
echo "  Backend PID: $!"

# Start frontend
echo "  Starting frontend..."
cd "$PROJECT_DIR/frontend"
nohup npm run dev -- --port $FRONTEND_PORT \
  > /tmp/vshop-frontend.log 2>&1 &
echo "  Frontend PID: $!"

sleep 4
echo ""
echo "✅ VShop running:"
echo "   Frontend → http://localhost:${FRONTEND_PORT}"
echo "   Backend  → http://localhost:${BACKEND_PORT}"
echo "   API Docs → http://localhost:${BACKEND_PORT}/docs"
echo ""
echo "📋 Logs:"
echo "   tail -f /tmp/vshop-backend.log"
echo "   tail -f /tmp/vshop-frontend.log"
