# Deployment

Aasaas runs on a Linux server with Docker, behind the Caddy web server. It keeps to its own folder, `/opt/aasaas`, so it can share a server with other applications.

```text
/opt/aasaas/.env       secrets, readable only by root
/opt/aasaas/app        the code
/opt/aasaas/backups    daily database backups, kept for 14 days
/etc/caddy/aasaas.caddy   address and HTTPS
```

## First setup

1. Point the domain at the server with a DNS `A` record.
2. In Resend, add the domain and create the DNS records it shows.
3. On the server, create `/opt/aasaas/.env` with permission `600`:

   ```bash
   APP_URL=https://aasaas.org
   BETTER_AUTH_SECRET=        # openssl rand -hex 32
   MONGO_ROOT_PASSWORD=       # openssl rand -hex 32
   APP_DB_PASSWORD=       # openssl rand -hex 32
   MONGODB_URI=mongodb://aasaas:<APP_DB_PASSWORD>@db:27017/aasaas
   RESEND_API_KEY=            # add with the script below
   EMAIL_FROM="Aasaas <no-reply@aasaas.org>"
   ```

   `deploy/set-secret.sh RESEND_API_KEY` asks for a key and saves it without showing it on the screen. Use it for `OPENAI_API_KEY` and `TAVILY_API_KEY` too. Also set a monthly budget in the OpenAI project, as a second limit.

4. Create `/etc/caddy/aasaas.caddy`, then add `import /etc/caddy/aasaas.caddy` to the Caddyfile. Copy the Caddyfile first.

   ```text
   aasaas.org {
       encode zstd gzip
       reverse_proxy 127.0.0.1:3400
   }
   ```

   Run `caddy validate --config /etc/caddy/Caddyfile`, and only if it passes `systemctl reload caddy`. Caddy requests and renews the free certificate itself.
5. Add the backup to `/etc/cron.d/aasaas-backup`:

   ```text
   20 2 * * * root /opt/aasaas/app/deploy/backup.sh
   ```

## Release a new version

```bash
DEPLOY_HOST=root@server DEPLOY_KEY=~/.ssh/key deploy/deploy.sh
```

It sends the committed code, builds it, restarts the containers and waits until they are healthy. If the build fails, the running version is not touched.

**Check the AI key and models:** `docker compose --env-file /opt/aasaas/.env run --rm worker node_modules/.bin/tsx src/check-ai.ts`

**Go back:** the previous code is in `/opt/aasaas/app.old`. Swap the folders and run `docker compose --env-file /opt/aasaas/.env up -d --build` in `app`.

## Restore a backup

This replaces the current data.

```bash
docker compose --env-file /opt/aasaas/.env stop web worker
docker exec -i aasaas-db-1 sh -c 'mongorestore --archive --gzip --drop \
  --authenticationDatabase admin -u root -p "$MONGO_INITDB_ROOT_PASSWORD"' < /opt/aasaas/backups/FILE.gz
docker compose --env-file /opt/aasaas/.env start web worker
```

The backups are on the same server. Copy one elsewhere before the exam in case the server itself is lost.

## Monthly cost

| Item | Extra cost |
|---|---|
| Server | None, already paid |
| Database, HTTPS certificate | None |
| Domain | None with an existing domain, otherwise about $1 |
| Resend and Tavily | None within the free limits |
| OpenAI | $10-25, with a limit in the app |
