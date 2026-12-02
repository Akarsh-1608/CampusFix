# CampusFix — Campus Maintenance & Issue Management Platform

CampusFix is a full-stack campus maintenance and issue-management application built entirely in JavaScript for universities and colleges, backed by **MongoDB Atlas** and **Mongoose**. Students report issues across hostels, academic blocks, laboratories, and campus facilities; maintenance staff accept and resolve assigned work; and administrators manage routing, SLAs, buildings, users, analytics, and audit logs.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Axios, Lucide React, Socket.IO Client
- **Backend**: Node.js, Express.js, MongoDB Atlas, Mongoose, JWT + Rotating Refresh Tokens, `bcrypt`, Zod, Multer, Socket.IO, Redis (`ioredis`) & BullMQ
- **Testing & Quality**: Vitest, Supertest, ESLint 9
- **Deployment**: Docker, Docker Compose, Nginx

---

## Architecture

```
CampusFix/
  client/                 # React + Vite + Tailwind CSS SPA
    src/
      components/         # Reusable UI, ErrorBoundary, & access-controlled media
      context/            # Auth, Socket.IO, and Toast providers
      hooks/              # useAuth, useSocket, useToast hooks
      layouts/            # AuthLayout & responsive DashboardLayout
      pages/              # Role-specific dashboards, complaints, admin modules
      services/           # Axios client with auto-refresh & API wrappers
      utils/              # Constants & date formatting helpers
    Dockerfile
    nginx.conf
  server/                 # Express.js REST API & Socket.IO server
    src/
      config/             # env, Mongoose database connection, logger, redis
      controllers/        # Thin HTTP handlers
      db/                 # MongoDB seed script (seed.js)
      jobs/               # BullMQ queues, processors, and worker entrypoint
      middleware/         # JWT auth, RBAC, Zod validation, Multer, rate limits
      models/             # Mongoose schemas (User, Building, Complaint, ComplaintComment, Notification, AuditLog, RefreshToken, Counter)
      repositories/       # Mongoose queries & aggregation pipelines
      routes/             # REST endpoints mounted under /api
      services/           # Business logic
      sockets/            # Authenticated Socket.IO room management
      utils/              # ApiError, asyncHandler, response helpers, constants
      validators/         # Zod request schemas (with ObjectId validation)
    tests/                # Vitest + Supertest API & Mongoose model tests
    Dockerfile
  docker-compose.yml
```

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js 20+ and npm
- MongoDB Atlas cluster (or MongoDB connection URI)
- Redis 7+ (optional in dev when `REDIS_ENABLED=false`)

### 2. Configure Environment Variables
```bash
cp server/.env.example server/.env
# Edit server/.env and set MONGODB_URI (from MongoDB Atlas) and 32+ char JWT secrets
```

### 3. Install Dependencies & Seed Demo Data
```bash
cd server
npm install
npm run seed
```

Demo seeded credentials (password: `CampusFix@123`):
- **Admin**: `admin@campusfix.edu`
- **Staff (Electrical)**: `electrical.staff@campusfix.edu`
- **Staff (Wi-Fi)**: `network.staff@campusfix.edu`
- **Student**: `student@campusfix.edu`

### 4. Start Development Servers
```bash
# Terminal 1 - Backend API & Socket.IO
cd server
npm run dev

# Terminal 2 - Optional Background Worker (when REDIS_ENABLED=true)
cd server
npm run worker

# Terminal 3 - Frontend Dev Server
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` and `/socket.io` to `http://localhost:5000`.

---

## Production Deployment (Docker Compose)

1. Copy root environment file and set your `MONGODB_URI` and strong JWT secrets:
```bash
cp .env.example .env
```

2. Build and start Redis, API server, BullMQ worker, and Nginx frontend:
```bash
docker compose up --build -d
```

3. Seed initial buildings and demo accounts (optional first-time setup):
```bash
docker compose exec server node src/db/seed.js
```

4. Access the application at `http://localhost:8080`.

---

## Verification Commands

```bash
# Backend ESLint & Vitest suite
cd server
npm run lint
npm test

# Frontend ESLint & production build
cd client
npm run lint
npm run build
```
