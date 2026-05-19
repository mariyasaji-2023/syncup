# SyncUp — Realtime Coaching Feed

Node.js + Express backend with MongoDB, Redis cache, and Socket.IO realtime updates.
Next.js + Tailwind CSS frontend.

## Architecture

```
POST /feed  →  Save to MongoDB  →  Bust Redis cache  →  io.emit('new_feed')
GET  /feed  →  Redis hit? return cache : query MongoDB → populate cache
Frontend    →  Socket.IO listens for 'new_feed'  →  prepend card instantly
```

## Quick Start

### 1. Start MongoDB & Redis

```bash
docker-compose up -d
```

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Backend runs on http://localhost:5000

### 3. Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Frontend runs on http://localhost:3000

## API

| Method | Route    | Description                             |
|--------|----------|-----------------------------------------|
| GET    | /feed    | Returns feeds (Redis cache → MongoDB)   |
| POST   | /feed    | Creates feed, busts cache, emits socket |
| GET    | /health  | Health check                            |

### POST /feed body

```json
{
  "title": "string (required)",
  "content": "string (required)",
  "author": "string (optional, defaults to Admin)"
}
```

## Pages

- **/** — Home: shows all feeds, receives realtime updates via Socket.IO
- **/admin** — Admin: form to post a new coaching update

## Features

- Redis caching with 60s TTL on GET /feed, auto-busted on POST
- Socket.IO realtime push — new feeds appear instantly without page refresh
- Duplicate socket event prevention via `seenIds` Set
- Auto-reconnect on disconnect (infinite retries with backoff)
- Skeleton loading states and error boundaries
- "New" badge on realtime-pushed cards (fades after 5s)
