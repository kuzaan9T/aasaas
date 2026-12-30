#!/usr/bin/env bash
# Daily database backup, started by /etc/cron.d/aasaas-backup. Keeps 14 days.
# Restore: see docs/deployment.md
set -euo pipefail
umask 077
folder=/opt/aasaas/backups
file="$folder/aasaas-$(date -u +%Y%m%d-%H%M%S).gz"
mkdir -p "$folder"
docker exec aasaas-db-1 sh -c 'mongodump --quiet --archive --gzip --db aasaas \
  --authenticationDatabase admin -u root -p "$MONGO_INITDB_ROOT_PASSWORD"' > "$file.partial"
mv "$file.partial" "$file"
find "$folder" -name 'aasaas-*.gz' -mtime +14 -delete
