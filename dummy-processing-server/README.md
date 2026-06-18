# Dummy Processing Server

Simulates the external video processing service. Receives a job from the Communication Manager, waits a few seconds, then sends a random string result back via callback.

## Setup

```bash
cd dummy-processing-server
npm install
npm start
```

Runs on `http://localhost:4000` by default.

## Environment

Create `.env` (optional):

```env
PORT=4000
PROCESSING_SERVICE_KEY=dev-service-key
MIN_DELAY_MS=3000
MAX_DELAY_MS=8000
```

`PROCESSING_SERVICE_KEY` must match the Communication Manager's `PROCESSING_SERVICE_KEY`.

## API

### `GET /health`

Health check.

### `POST /process`

**Headers:** `X-Service-Key: <shared secret>`

**Body:**

```json
{
  "jobId": "uuid",
  "videoRef": "https://example.com/video.webm",
  "callbackUrl": "http://localhost:5001/api/internal/jobs/<jobId>/complete"
}
```

**Response (202):**

```json
{
  "mode": "async",
  "message": "Processing started",
  "estimatedDelayMs": 5000
}
```

The server then POSTs to `callbackUrl`:

```json
{
  "jobId": "uuid",
  "status": "completed",
  "result": { "text": "Analysis result: pedestrian crosswalk intention signal" }
}
```

## Final week integration

Replace this service with the real processing server. It must implement the same `POST /process` contract and callback format.
