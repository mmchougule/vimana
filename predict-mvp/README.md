Agentic Prediction Perps MVP
================================

Fast centralized MVP for binary perps on BTC with market-maker agents.

Quick start
-----------

1) Copy env file and set variables:

```
cp .env.example .env.local
```

Required:
- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_SERVICE_ROLE
- COINBASE_COMMERCE_WEBHOOK_SECRET (optional for local)
- APP_URL (defaults to http://localhost:3000)

2) Apply Supabase schema (run in SQL editor) from `supabase/schema.sql`.

3) Install and run:

```
npm i
npm run dev
```

4) Seed dev data (local only):

```
curl -X POST http://localhost:3000/api/admin/seed
```

5) Create rolling markets and quotes (dev):

```
curl -X POST http://localhost:3000/api/cron/tick
curl -X POST http://localhost:3000/api/agent/mm
```

6) Open http://localhost:3000 and:
- Enter email, click Dev seed to credit + create a test market
- Click Go Up/Down to place an order

Deployment
----------

- Push to Vercel and set env vars in project settings
- Vercel runs crons from `vercel.json`:
  - /api/cron/tick every 5m
  - /api/agent/mm every 1m
  - /api/resolve every 1m

Notes
-----

- Centralized demo. Use at your own risk.
- Fees taken on order fill based on market fee_bps.
- Agents provide basic liquidity; spreads widen when quiet.
