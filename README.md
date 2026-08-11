# Board — stage 1 starter

A minimal multi-tenant task board: React + Vite + TypeScript frontend, Node + Express + TypeScript backend, PostgreSQL, containerized, with Kubernetes manifests for cloud deployment.

This is deliberately small. It's meant to be **stage 1** of a bigger story you can tell in an architect interview: start here, then layer in the pieces from the earlier system-design conversation one at a time, visible in your commit history:

1. **Stage 1 (this repo)** — multi-tenant CRUD, JWT auth, Postgres, Docker, Kubernetes. Every table is already scoped by `workspace_id` and every query filters on it, so later stages don't need a data-model rewrite.
2. **Stage 2** — swap HTTP polling for real-time sync: add a WebSocket server, bring in Yjs for collaborative editing, add Redis for cross-instance pub/sub.
3. **Stage 3** — add background workers (BullMQ + Redis) for async jobs, add `pgvector` to Postgres, and wire up an LLM API for RAG-based semantic search across a workspace.

Each stage is a real, defensible increment. A good interviewer will ask "why did you build it in this order" — "I de-risked multi-tenancy and deployment first, then added real-time, then AI" is a strong answer.

## Project structure

```
board-app/
  backend/            Express + TypeScript API (auth, boards, cards)
  frontend/            React + Vite + TypeScript SPA
  k8s/                 Kubernetes manifests (Deployment, Service, Ingress, HPA)
  .github/workflows/   CI: builds and pushes Docker images
  docker-compose.yml   Local dev: Postgres + backend + frontend
```

## Run it locally

Requires Docker Desktop (or another Docker engine). Node 20+ only if you want to run things outside containers.

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend health check: http://localhost:4000/health
- Postgres: localhost:5432 (user/pass/db: `board`/`board`/`board`)

The frontend's nginx config proxies `/api/*` to the backend, so the browser never talks to the backend directly — the same pattern you'd use in production behind an ingress.

First run: register an account (this creates a workspace + user), then create a board and a few cards.

## Deploy to a cloud with Kubernetes

1. **Push images to a registry.** The included GitHub Actions workflow (`.github/workflows/ci-cd.yml`) builds both images and pushes them to GitHub Container Registry on every push to `main`. Update the `image:` fields in `k8s/backend.yaml` and `k8s/frontend.yaml` to match your GitHub username.
2. **Get a cluster.** Any managed Kubernetes works — GKE, EKS, AKS, or DigitalOcean Kubernetes are all reasonable for a portfolio project (DigitalOcean is usually the cheapest and simplest to spin up at this scale).
3. **Provision Postgres.** Don't run Postgres inside the cluster for anything beyond local dev — use a managed database (Cloud SQL, RDS, or DigitalOcean Managed Postgres) and put its connection string in the `Secret` in `k8s/backend.yaml`.
4. **Apply the manifests:**
   ```bash
   kubectl apply -f k8s/backend.yaml
   kubectl apply -f k8s/frontend.yaml
   kubectl apply -f k8s/ingress.yaml
   ```
5. You'll need an ingress controller on the cluster (e.g. `ingress-nginx`) and a DNS record pointing at its load balancer IP.

**Worth knowing for the interview:** full Kubernetes is genuinely more than this project needs at this scale. It's here because operating K8s is a skill worth demonstrating. The pragmatic alternative — and a good thing to say out loud unprompted — is a serverless container platform like Cloud Run or AWS Fargate, which gets you autoscaling and zero node management without owning a cluster. Knowing when *not* to reach for Kubernetes is as valuable a signal as knowing how to use it.

## Notes on the shortcuts taken here

- **JWT auth is hand-rolled** for this stage, to show you understand the mechanics. Stage 2+ is the natural point to swap in a managed provider (Clerk, WorkOS) — the same buy-vs-build trade-off as elsewhere in this design.
- **No ORM** — raw parameterized SQL via `pg`, to keep the data layer transparent. Prisma or Drizzle are reasonable additions once the schema stabilizes.
- **No automated tests included** — worth adding before you'd call this interview-ready; a couple of integration tests against the auth and boards routes would go a long way.
