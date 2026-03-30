# VShop

Website quản lý và bán hàng bao bì yến sào.

## Tech Stack

- **Backend**: Python, FastAPI, SQLModel, SQLite
- **Frontend**: Next.js 16, React 19, Tailwind CSS, shadcn/ui

## Cài đặt

### 1. Backend

```bash
cd backend
cp .env.sample .env
pip install fastapi uvicorn sqlmodel python-jose[cryptography] passlib[bcrypt] python-dotenv python-multipart
```

### 2. Frontend

```bash
cd frontend
npm install
```

## Chạy ứng dụng

Chạy nhanh cả backend và frontend:

```bash
./start.sh
```

Hoặc chạy riêng:

```bash
# Backend (port 8002)
cd backend
uvicorn main:app --host 0.0.0.0 --port 8002 --reload

# Frontend (port 3003)
cd frontend
npm run dev -- --port 3003
```

## Truy cập

| Trang | URL |
|-------|-----|
| Frontend | http://localhost:3003 |
| Backend API | http://localhost:8002 |
| API Docs | http://localhost:8002/docs |

## Tài khoản admin mặc định

- Username: `admin`
- Password: `admin123`
