#!/usr/bin/env bash
set -euo pipefail

host="${1:?usage: deploy.sh user@host [ssh-key]}"
key="${2:-}"
ssh_opts=(-o IdentitiesOnly=yes)
[ -n "$key" ] && ssh_opts+=(-i "$key")

cd "$(dirname "$0")/.."
bun install --frozen-lockfile
bun run build
tar -C dist -cf /tmp/scruple-pool-dist.tar .
scp -q "${ssh_opts[@]}" /tmp/scruple-pool-dist.tar "$host":/tmp/
scp -q "${ssh_opts[@]}" deploy/Caddyfile "$host":/tmp/scruple-pool.Caddyfile
ssh "${ssh_opts[@]}" "$host" '
  set -e
  sudo install -d -m 0755 /var/www/scruple-pool
  sudo rm -rf /var/www/scruple-pool/*
  sudo tar -C /var/www/scruple-pool -xf /tmp/scruple-pool-dist.tar
  sudo chmod -R a+rX /var/www/scruple-pool
  sudo install -m 0644 /tmp/scruple-pool.Caddyfile /etc/caddy/Caddyfile.new
  if ! sudo cmp -s /etc/caddy/Caddyfile.new /etc/caddy/Caddyfile; then
    sudo mv /etc/caddy/Caddyfile.new /etc/caddy/Caddyfile
    sudo caddy validate --config /etc/caddy/Caddyfile >/dev/null
    sudo systemctl reload caddy
  else
    sudo rm /etc/caddy/Caddyfile.new
  fi
  rm /tmp/scruple-pool-dist.tar /tmp/scruple-pool.Caddyfile
'
rm /tmp/scruple-pool-dist.tar
