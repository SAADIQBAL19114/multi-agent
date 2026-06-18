# API Contract — Multi-Agent Communication Framework

This document defines the interfaces between the three agents. Dummy services and production services must follow these contracts.

## Agents

| Agent | Owner | Base URL (dev) |
|-------|-------|----------------|
| Client (mobile / dummy) | Mobile team / `dummy-client` | `http://localhost:3000` |
| Communication Manager | This repo (`server/`) | `http://localhost:5001` |
| Processing server | Processing team / `dummy-processing-server` | `http://localhost:4000` |

---

## 1. Client ↔ Communication Manager

### Auth

#### `POST /api/jobs/auth/signup`

```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "password": "secret",
  "dob": "2000-01-01",
  "gender": "other"
}
```

Response `201`:

```json
{
  "token": "<jwt>",
  "user": { "id": "...", "firstName": "Jane", "lastName": "Doe", "email": "jane@example.com" }
}
```

#### `POST /api/jobs/auth/login`

```json
{ "email": "jane@example.com", "password": "secret" }
```

Response `200`: same shape as signup.

### Jobs

#### `POST /api/jobs`

**Headers:** `Authorization: Bearer <jwt>`  
**Body:** `multipart/form-data` with field `video` (file), optional `duration`

Response `201`:

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "queued",
  "message": "Video received. Processing started."
}
```

#### `GET /api/jobs/:jobId`

**Headers:** `Authorization: Bearer <jwt>`

Response `200`:

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "videoRef": "https://...",
  "result": { "text": "Analysis result: ..." },
  "error": null,
  "createdAt": "...",
  "updatedAt": "..."
}
```

#### `GET /api/jobs`

**Headers:** `Authorization: Bearer <jwt>`

Response `200`:

```json
{ "jobs": [ /* array of job objects */ ] }
```

### WebSocket

**URL:** `ws://localhost:5001/ws?token=<jwt>`

**Server → client message:**

```json
{
  "type": "job.update",
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "processing",
  "result": null,
  "error": null,
  "createdAt": "...",
  "updatedAt": "..."
}
```

### Job states

`uploaded` → `stored` → `queued` → `processing` → `completed` | `failed`

---

## 2. Communication Manager ↔ Processing Server

### `POST /process`

**URL:** `{PROCESSING_SERVER_URL}/process`  
**Headers:** `X-Service-Key: <shared secret>`

**Request:**

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "videoRef": "https://res.cloudinary.com/.../video.webm",
  "callbackUrl": "http://localhost:5001/api/internal/jobs/550e8400-e29b-41d4-a716-446655440000/complete"
}
```

**Response `202` (async mode):**

```json
{
  "mode": "async",
  "message": "Processing started"
}
```

### Callback — Processing → Communication Manager

#### `POST /api/internal/jobs/:jobId/complete`

**Headers:** `X-Service-Key: <shared secret>`

**Body (success):**

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "result": { "text": "Analysis result: pedestrian crosswalk intention" }
}
```

**Body (failure):**

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "failed",
  "error": "Processing error message"
}
```

---

## 3. Environment variables

### Communication Manager (`server/.env`)

```env
COMMUNICATION_MANAGER_URL=http://localhost:5001
PROCESSING_SERVER_URL=http://localhost:4000
PROCESSING_SERVICE_KEY=dev-service-key
JWT_SECRET=communication-dev-secret-change-in-production
REDIS_URL=redis://127.0.0.1:6379
```

### Processing server (`dummy-processing-server/.env`)

```env
PORT=4000
PROCESSING_SERVICE_KEY=dev-service-key
```

---

## 4. Final-week integration

1. Point real mobile app at `COMMUNICATION_MANAGER_URL` — no API changes needed if contract is followed.
2. Set `PROCESSING_SERVER_URL` to the real processing server URL.
3. Ensure both sides use the same `PROCESSING_SERVICE_KEY`.
