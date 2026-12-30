#!/usr/bin/env bash
# Sends the committed code to the server, builds it there and restarts Aasaas.
# Usage: DEPLOY_HOST=root@server DEPLOY_KEY=~/.ssh/key deploy/deploy.sh
# It works only inside /opt/aasaas. The first setup is in docs/deployment.md.
set -euo pipefail
: "${DEPLOY_HOST:?}" "${DEPLOY_KEY:?}"
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
remote() { ssh -i "$DEPLOY_KEY" -o IdentitiesOnly=yes -o BatchMode=yes "$DEPLOY_HOST" "$@"; }

git archive --format=tar.gz HEAD | remote 'set -e
  rm -rf /opt/aasaas/app.new && mkdir -p /opt/aasaas/app.new
  tar -xz -C /opt/aasaas/app.new
  rm -rf /opt/aasaas/app.old
  [ ! -d /opt/aasaas/app ] || mv /opt/aasaas/app /opt/aasaas/app.old
  mv /opt/aasaas/app.new /opt/aasaas/app
  cd /opt/aasaas/app
  docker compose --env-file /opt/aasaas/.env build --quiet web
  docker compose --env-file /opt/aasaas/.env up -d --wait --wait-timeout 120
  docker compose --env-file /opt/aasaas/.env ps'
