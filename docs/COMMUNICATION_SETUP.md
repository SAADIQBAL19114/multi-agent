# Communication Framework — Local Setup

## Prerequisites

- Node.js 18+
- MongoDB (already configured in `server/index.js`)
- Redis (optional — falls back to in-process processing if unavailable)

## Quick start (3 terminals)

### Terminal 1 — Communication Manager

```bash
cd server
npm install
cp .env.example .env   # if you don't have .env yet
npm run dev
```

Runs on `http://localhost:5001`

### Terminal 2 — Dummy processing server

```bash
cd dummy-processing-server
npm install
npm start
```

Runs on `http://localhost:4000`

### Terminal 3 — Dummy mobile client

```bash
cd dummy-client
npx serve -l 3000 .
```

Open `http://localhost:3000`

## Test flow

1. Sign up or log in on the dummy client
2. Upload a short video file
3. Watch status: `queued` → `processing` → `completed`
4. See random string result in the live log

## Optional: Redis queue

```bash
brew install redis
redis-server
```

Set in `server/.env`:

```env
USE_QUEUE=true
REDIS_URL=redis://127.0.0.1:6379
```

If Redis is not running, jobs still process using an in-process fallback.

## Security checks

With the Communication Manager running:

```bash
cd server
npm run test:security
```

Tests cover unauthenticated access, cross-user isolation, and service-key protection on callbacks.

## API contract

See [API_CONTRACT.md](./API_CONTRACT.md) for the full interface specification.
