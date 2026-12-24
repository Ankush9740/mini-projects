# PARALLAX

Real-time quiz platform monorepo built for a one-day college event (target: 50 simultaneous participants).

## Architecture

- **Frontend (`frontend/`)**: React, Vite, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), React Router, Lucide React, native WebSocket client.
- **Backend (`backend/`)**: Node.js, Fastify, TypeScript, `@fastify/cors`, `@fastify/websocket`, `pg`, Zod, dotenv, `tsx`.
- **Database**: PostgreSQL (designed for Neon PostgreSQL hosting). The backend does not attempt to connect when `DATABASE_URL` is unset.
- **State & Quizzes**: REST API for standard operations, WebSockets for real-time sessions, backend-authoritative timers/scoring/validation, quiz definitions stored as JSON in `backend/quizzes/`.

## Directory Structure

```text
23-Sygma-Parallax-Quiz/
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/
│       ├── components/
│       │   ├── ui/
│       │   ├── participant/
│       │   ├── host/
│       │   └── leaderboard/
│       ├── pages/
│       ├── hooks/
│       ├── lib/
│       ├── styles/
│       └── types/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── websocket/
│   │   ├── database/
│   │   └── types/
│   ├── quizzes/
│   └── package.json
├── package.json
├── .gitignore
├── .env.example
└── README.md
```

## Prerequisites

- Node.js `>= 20.0.0`
- npm `>= 10` (bundled with Node.js)
- PostgreSQL / Neon database URL (optional during initial setup; required once persistence is enabled)

## Installation

Install dependencies for both workspaces from the repository root:

```bash
npm install
```

## Environment Setup

Copy the example environment file and adjust values as needed:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

| Variable | Description | Default |
| --- | --- | --- |
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | `development` |
| `HOST` | Backend bind address | `0.0.0.0` |
| `PORT` | Backend port | `3000` |
| `CORS_ORIGIN` | Comma-separated allowed CORS origins | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string (leave empty to skip DB init) | _(empty)_ |
| `DATABASE_SSL` | Enable SSL for PostgreSQL (`true` / `false`) | `true` |
| `VITE_API_URL` | Base REST API URL for the frontend | `http://localhost:3000` |
| `VITE_WS_URL` | Base WebSocket URL for the frontend | `ws://localhost:3000` |

## Development Commands

Run from the repository root (in separate terminals for frontend and backend):

```bash
# Start Vite frontend dev server (http://localhost:5173)
npm run dev:frontend

# Start Fastify backend dev server with watch mode (http://localhost:3000)
npm run dev:backend
```

## Type Checking & Builds

```bash
# Type-check both workspaces
npm run typecheck
npm run typecheck:frontend
npm run typecheck:backend

# Build both workspaces
npm run build
npm run build:frontend
npm run build:backend

# Run built backend / preview built frontend
npm run start:backend
npm run preview:frontend
```

## Health Check

With the backend running:

```bash
curl http://localhost:3000/health
```

Returns JSON with server status, uptime, timestamp, and whether `DATABASE_URL` is configured (`"configured"` or `"unconfigured"`).
