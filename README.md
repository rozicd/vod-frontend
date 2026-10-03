# frontend

Angular web app for browsing/uploading/streaming content and conversing with
the AI agent (see root `../CLAUDE.md`).

## Status

Very simple skeleton: one component (`src/app/app.ts`) that lists
catalog-service entries and plays back ready ones via delivery-service. No
upload UI, no AI agent chat panel, no routing yet.

## Run locally (without Docker)

Needs the backend stack up first (`cd ../infra && docker compose up --build`),
since this just calls `catalog-service`/`delivery-service` directly from the
browser at their host-mapped ports.

```
npm install
npm start   # ng serve, http://localhost:4200
```

## Run via Docker Compose

Wired into `vod-infra/docker-compose.yml` as `frontend`, http://localhost:4200 —
see its `Dockerfile` (multi-stage: `npm ci && ng build`, then plain nginx
serving the static output).

## Config

`src/app/config.ts` hardcodes `CATALOG_BASE_URL`/`DELIVERY_BASE_URL` to the
host-mapped ports (`http://localhost:8001`/`:8003`) — deliberate for now,
see that file's comment. If these ever need to vary per environment, that's
the file to revisit (not currently using Angular's environment-file
replacement mechanism, to keep this genuinely simple for a single local-dev
target).
