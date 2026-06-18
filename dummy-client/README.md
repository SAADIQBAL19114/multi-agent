# Dummy Mobile Client

A minimal browser client that simulates the mobile app.

## How to run

Serve this folder with any static file server:

```bash
cd dummy-client
npx serve -l 3000 .
```

Open `http://localhost:3000`.

## Usage

1. Set Communication Manager URL to `http://localhost:5001`
2. Sign up or log in (uses `/api/jobs/auth/*`)
3. Upload a video file
4. Watch live job status via WebSocket
5. See the random processing result when complete

## Final week integration

The real mobile app should call the same endpoints:

- `POST /api/jobs/auth/login`
- `POST /api/jobs` (multipart video upload + JWT)
- `GET /api/jobs/:jobId` (optional polling fallback)
- WebSocket `ws://<manager>/ws?token=<jwt>`
