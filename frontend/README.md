# TechPath Frontend

Phase 0 React single-page application shell for TechPath.

## Stack

- React 19 (JavaScript)
- Vite
- Tailwind CSS 4 (`@tailwindcss/vite`)
- React Router
- TanStack Query
- Native `fetch` API client (`/api/v1`)
- Vitest + React Testing Library

## Local Development

1. Install dependencies (Windows PowerShell with `npm.cmd` if script execution policy blocks `npm.ps1`):

```powershell
cd E:\TechPath\frontend
& "C:\Program Files\nodejs\npm.cmd" install
```

2. Optional environment override (defaults work out of the box):

Copy `.env.example` to `.env` if you need to override the backend proxy target (`VITE_BACKEND_ORIGIN`, default `http://127.0.0.1:4000`) or API base path (`VITE_API_BASE_URL`, default `/api/v1`).

3. Start the dev server:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run dev
```

The app runs on `http://localhost:5173` and proxies `/api/*` requests to `http://127.0.0.1:4000`.

## Backend Coordination Contract (Phase 0)

The frontend expects the backend server to expose:

- `GET /api/v1/health/live` -> `200` JSON (e.g., `{ "status": "ok" }`)
- `GET /api/v1/health/ready` -> `200` JSON when PostgreSQL is reachable, or `503` JSON error envelope `{ "error": { "code", "message", "details?", "requestId?" } }`

## Verification Commands

```powershell
& "C:\Program Files\nodejs\npm.cmd" test
& "C:\Program Files\nodejs\npm.cmd" run build
```
