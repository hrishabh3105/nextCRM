# NextCRM

A multi-tenant WhatsApp automation CRM for e-commerce stores. Businesses connect their own WhatsApp Business number and Shopify store, then run campaigns and automated revenue flows (abandoned-cart recovery, COD confirmation, order updates, review requests) from one dashboard.

**Live demo:** https://nextcrm-ykk5.onrender.com/
**Demo Video** https://www.youtube.com/watch?v=pAEi8CX_b3U

## Screenshots

### Dashboard
![Dashboard](docs/screenshots/Dashboard1.jpg)

### Contacts
![Contacts](docs/screenshots/Contacts.jpg)

### Campaigns
![Campaigns](docs/screenshots/Campaigns.jpg)

### Journey Builder
![Journey Builder](docs/screenshots/Journeys.jpg)


### Journey Activity
![Dashboard](docs/screenshots/Journey_activity.png)

### Templates
![Contacts](docs/screenshots/Templates.jpg)

### Usage
![Campaigns](docs/screenshots/Usage.jpg)

## What it does

- **Multi-tenant from day one.** Every query is scoped to a workspace through a Prisma Client Extension that fails loudly rather than leaking across tenants. Cross-workspace isolation is covered by manual negative tests.
- **Auth.** Short-lived access token plus a rotating refresh token, stored in httpOnly cookies. Refresh tokens are hashed server-side, and reuse of an already-rotated token revokes every session.
- **Contacts.** CRUD, CSV import (upsert, per-row error reporting), typed custom attributes, opt-in tracking.
- **Channels.** Connect a Meta WhatsApp Business number. Access tokens are encrypted at rest with AES-256-GCM and never returned by the API.
- **Templates.** Create and submit to Meta for approval. Supports named placeholders, header, footer, buttons and image headers (Meta resumable upload + Cloudinary for send-time URLs). Tracks Meta category changes.
- **Campaigns.** Send to all opted-in contacts, a hand-picked list, or an attribute filter. Per-campaign variable mapping, live progress, cancel mid-send.
- **Journey engine.** Durable, versioned automations built from four step types (wait, send message, condition, exit), driven by delayed BullMQ jobs. Runs are idempotent, and duplicate active runs are prevented by database constraints.
- **Shopify integration.** HMAC-verified webhooks for orders and checkouts, which trigger the revenue flows.
- **Shared inbox.** Two-panel conversations view with the 24-hour customer-service-window indicator.
- **Safety checks before every send.** Consent model, 3-messages-per-24-hours frequency cap, and cost tracking per message from a rate card.

## Architecture

```mermaid
flowchart LR
  Browser[React dashboard] -->|cookies, /api/v1| API[Express API]
  Meta[Meta WhatsApp Cloud API] -->|webhooks| API
  Shopify[Shopify] -->|webhooks| API
  API --> PG[(Postgres - Neon)]
  API --> Q[(Redis - BullMQ queues)]
  Q --> W[Workers: campaign dispatch, send message, journey tick]
  W --> PG
  W -->|send messages| Meta
```

Monorepo layout:

| Path | Purpose |
|---|---|
| `apps/api` | Express + TypeScript REST API and webhook receivers |
| `apps/worker` | BullMQ workers (campaign dispatch, message send, journey ticks) |
| `apps/web` | React + Vite + Tailwind dashboard |
| `packages/db` | Prisma schema, migrations, tenant-scoped client |
| `packages/core` | Shared services (Meta/Shopify clients, journey engine, consent, encryption) |

## Tech stack

Node.js, Express, TypeScript, PostgreSQL, Prisma, Redis, BullMQ, React, Vite, Tailwind CSS, Zod, Meta WhatsApp Cloud API, Shopify Admin API, Cloudinary.

## How it is deployed (free tier)

- One Render web service runs the API, the workers and the built React app in a single process, so cookies stay same-origin.
- Neon provides Postgres and Redis Cloud provides the queue store.
- An uptime monitor pings `/health` to keep the free service awake.

Known limits of this setup: the free Redis has no persistence, and free services can restart. Queued jobs would be lost on a Redis restart, so this setup is for demonstration, not for production customers.

## Run it locally

Requirements: Node 22, a Postgres database, a Redis instance.

```bash
npm install
# copy apps/api/.env.example and apps/worker/.env.example to .env and fill them in
cd packages/db && npx prisma migrate deploy && npx prisma generate && cd ../..
npm run dev -w @nextcrm/api
npm run dev -w @nextcrm/worker
npm run dev -w @nextcrm/web
```

Receiving real webhooks locally needs a public tunnel (for example ngrok) and `PUBLIC_WEBHOOK_BASE_URL` set to its address.

## Status and roadmap

Built and tested against a real Meta WhatsApp test number and a Shopify development store. Not yet done: Shopify Protected Customer Data approval (needed before onboarding real merchants), an email channel, and Redis job persistence for production use.
