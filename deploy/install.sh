#!/usr/bin/env bash
# Installs or updates the server side: compose.yml, the scripts, the daily backup and
# the restricted deployment user. An administrator runs it from their own computer
# at the first setup and after changing compose.yml or a file in deploy/.
#
# Usage: ADMIN=root@server ADMIN_KEY=~/.ssh/key deploy/install.sh path/to/deploy_key.pub
set -euo pipefail
: "${ADMIN:?}" "${ADMIN_KEY:?}"
cd "$(dirname "$0")/.."
public_key=$(cat "${1:?Give the public key of the deployment user}")
[[ $public_key =~ ^ssh-ed25519\ [A-Za-z0-9+/=]+ ]] || { echo "This is not an ed25519 public key."; exit 1; }
[ -z "$(git status --porcelain compose.yml deploy)" ] || { echo "Commit your changes first."; exit 1; }

git archive --format=tar HEAD compose.yml deploy |
  ssh -i "$ADMIN_KEY" -o IdentitiesOnly=yes "$ADMIN" "PUBLIC_KEY='${BASH_REMATCH[0]}' bash -c '
    set -euo pipefail
    umask 022
    mkdir -p /opt/aasaas/app && tar -xf - -C /opt/aasaas/app --no-same-owner
    exec bash /opt/aasaas/app/deploy/setup-server.sh'"
