# scruple-pool-dashboard

Web dashboard for a [scruple-pool](https://github.com/TekkadanPlays/scruple-pool) server: live pool stats, a connect guide for miners, and a per miner worker lookup. Static Preact app (TypeScript, Vite, bun) that reads the pool's public `/api/v1/*` endpoints.

## Develop

```bash
bun install
POOL_URL=https://your-pool.example bun run dev
bun test
bun run build
```

`POOL_URL` is the pool the dev server proxies `/api` to (default `https://scruple.eu`).

## Deploy

The built `dist/` is served as static files by any web server, with `/ws`, `/api/*` and `/healthz` proxied to the pool. `deploy/Caddyfile` is a working example with automatic TLS.

```bash
scripts/deploy.sh user@host [path/to/ssh-key]
```

This copies `dist/` to `/var/www/scruple-pool` on the host. Copy `deploy/Caddyfile` to `/etc/caddy/Caddyfile` once and change the domain.

## Pages

- `#/` dashboard: hashrate, workers, blocks, payouts, leaderboard (top miners by blocks, hashrate, best share)
- `#/connect` endpoint, mining command and GUI steps, with pool terms read from the API
- `#/miner/<address>` workers, balances and estimated next block share for one address
