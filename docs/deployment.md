# Deployment

Aasaas runs on a Linux server with Docker, behind the Caddy web server. It keeps to its own folder, `/opt/aasaas`, so it can share a server with other applications.

```text
/opt/aasaas/.env       secrets, readable only by root
/opt/aasaas/app        the code
/opt/aasaas/backups    database backups, daily and before each release, kept for 14 days
/etc/caddy/aasaas.caddy   address and HTTPS
```

## How a release reaches the site

```mermaid
flowchart LR
  P[Push to main] --> C[Lint, types, tests, build]
  P --> B[Browser tests]
  C & B --> I[GitHub builds the image]
  I -->|SSH, restricted user| S[aasaas-deploy on the server]
  S --> K[Back up the database] --> N[Start the new version]
  N -->|healthy over HTTPS| L[Live]
  N -->|not healthy| R[Start the previous version]
```

- Pull requests run the checks but never deploy.
- One deployment runs at a time. GitHub queues them, and the server has its own lock.
- The site reports its version at `/api/health`, so each deployment proves that the new code is the one answering.
- The database volume and `.env` are not part of a release.

**Why it is safe to give GitHub a key.** The key belongs to the user `aasaas-deploy`. It has no password and is not in the `docker` group, and its key can start only `/usr/local/sbin/aasaas-deploy`. It cannot open a shell, copy files or read the secrets. It also cannot change `compose.yml`: when that file changes, the deployment stops until an administrator runs `deploy/install.sh`.

GitHub needs three Actions secrets: `DEPLOY_HOST`, `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS` (the server's public host key, so the pipeline cannot be tricked into connecting to another machine).

## First setup

1. Point the domain at the server with a DNS `A` record.
2. In Resend, add the domain and create the DNS records it shows.
3. On the server, create `/opt/aasaas/.env` with permission `600`:

   ```bash
   APP_URL=https://aasaas.org
   BETTER_AUTH_SECRET=        # openssl rand -hex 32
   MONGO_ROOT_PASSWORD=       # openssl rand -hex 32
   APP_DB_PASSWORD=           # openssl rand -hex 32
   MONGODB_URI=mongodb://aasaas:<APP_DB_PASSWORD>@db:27017/aasaas
   EMAIL_FROM="Aasaas <no-reply@aasaas.org>"
   ```

4. Create `/etc/caddy/aasaas.caddy`, then add `import /etc/caddy/aasaas.caddy` to the Caddyfile. Copy the Caddyfile first.

   ```text
   aasaas.org {
       encode zstd gzip
       handle_path /media/* {
           root * /opt/aasaas/media
           header Cache-Control "public, max-age=86400"
           header X-Content-Type-Options nosniff
           file_server
       }
       handle {
           reverse_proxy 127.0.0.1:3400
       }
   }
   ```

   Run `caddy validate --config /etc/caddy/Caddyfile`, and only if it passes `systemctl reload caddy`. Caddy requests and renews the free certificate itself.
5. Create a key for deployments and install the server side. This also adds the daily backup.

   ```bash
   ssh-keygen -t ed25519 -N "" -f deploy_key
   ADMIN=root@server ADMIN_KEY=~/.ssh/admin_key deploy/install.sh deploy_key.pub
   gh secret set DEPLOY_SSH_KEY < deploy_key
   gh secret set DEPLOY_HOST --body "server address"
   ssh-keyscan -t ed25519 "server address" | gh secret set DEPLOY_KNOWN_HOSTS
   rm deploy_key
   ```

   Compare the scanned host key with `/etc/ssh/ssh_host_ed25519_key.pub` on the server.
6. Push to `main`.

## Add or change an API key

On the server:

```bash
/opt/aasaas/app/deploy/set-secret.sh RESEND_API_KEY     # also OPENAI_API_KEY, OPENAI_API_KEY_BACKUP and TAVILY_API_KEY
```

`OPENAI_API_KEY_BACKUP` is optional. It belongs to a second OpenAI account and is used only when the first has no credit.

For "Continue with Google", create an OAuth client (type: web application) at console.cloud.google.com with the redirect address `https://aasaas.org/api/auth/callback/google`. Save `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` the same way. The button appears when both are set.

The script asks for the key without showing it, saves it and restarts the app. Registration stays closed until `RESEND_API_KEY` is set, because every account must confirm its email. Also set a monthly budget in the OpenAI project, as a second limit.

Check the OpenAI key and models: `docker exec aasaas-worker-1 node_modules/.bin/tsx src/check-ai.ts`

## The film

The film on the home page is not in the repository or the app image, because it would make every release larger. Caddy sends it from `/opt/aasaas/media`:

- `aasaas-film-1080.mp4`
- `aasaas-film-720.mp4`, for phones

To replace the film, copy both files there with `scp` and make them readable with `chmod 644`. Browsers keep the old film for up to a day. For development, put the same files in `public/media`, which Git ignores. Without them the page says that the film could not be played.

## Go back to the previous version

A release that does not become healthy is replaced by the previous version automatically. The site can be unreachable for up to two minutes while that happens. To go back by hand, run this on the server:

```bash
aasaas-deploy status
aasaas-deploy rollback
```

The next push to `main` deploys again, so also revert the faulty commit: `git revert <commit>`. A rollback changes the code, not the data. If a release damaged data, restore the backup that was made just before it.

## Logs and health

```bash
docker ps --filter name=aasaas                 # state of web, worker and database
docker logs --since 1h aasaas-web-1            # also aasaas-worker-1 and aasaas-db-1
tail -50 /opt/aasaas/deploy.log                # deployments
```

Docker keeps up to 30 MB of logs per container and starts containers again after a crash or a server restart.

## Restore a backup

This replaces the current data.

```bash
docker stop aasaas-web-1 aasaas-worker-1
docker exec -i aasaas-db-1 sh -c 'mongorestore --archive --gzip --drop \
  --authenticationDatabase admin -u root -p "$MONGO_INITDB_ROOT_PASSWORD"' < /opt/aasaas/backups/FILE.gz
docker start aasaas-web-1 aasaas-worker-1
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
