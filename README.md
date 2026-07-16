# GradeFlow AI

An AI-native post-production platform that transforms raw video footage into production-ready content using natural language commands.

## Repository Structure

- `frontend/` - Next.js web application (React, TS, Tailwind CSS, Zustand, TanStack Query)
- `backend/` - NestJS API Gateway and AI Orchestration Engine (TypeScript, Prisma, BullMQ, PostgreSQL)
- `workers/` - Python worker scripts for computer vision and color science tasks (OpenCV, PySceneDetect, colour-science)
- `docker-compose.yml` - Infrastructure config (PostgreSQL, Redis)

## Local Development Setup

### Prerequisites

- Node.js (v18+)
- npm / pnpm / yarn
- Python 3.9+
- Docker & Docker Compose

### 1. Infrastructure Services

Spin up the local PostgreSQL database and Redis queue:
```bash
docker compose up -d
```

### 2. Backend Setup

Go to the `backend/` directory:
```bash
cd backend
npm install
npx prisma migrate dev
npm run start:dev
```

### 3. Frontend Setup

Go to the `frontend/` directory:
```bash
cd frontend
npm install
npm run dev
```

### 4. Workers Setup

Go to the `workers/` directory:
```bash
cd workers
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 main.py
```
