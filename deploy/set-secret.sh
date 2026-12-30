#!/usr/bin/env bash
# Saves an API key in /opt/aasaas/.env without showing it, then restarts the app with it.
# Usage on the server: /opt/aasaas/app/deploy/set-secret.sh RESEND_API_KEY
set -euo pipefail
name=${1:?Give the name of the setting}
file=/opt/aasaas/.env
[[ $name =~ ^[A-Z_]+$ ]] || { echo "Use a name such as RESEND_API_KEY"; exit 1; }
read -rsp "Paste the value of $name and press Enter: " value; echo
[[ $value =~ ^[A-Za-z0-9_.-]+$ ]] || { echo "That does not look like an API key. Nothing was saved."; exit 1; }
umask 077
{ grep -v "^$name=" "$file"; printf '%s=%s\n' "$name" "$value"; } > "$file.new"
mv "$file.new" "$file"
echo "$name was saved."
[ ! -s /opt/aasaas/current ] || /usr/local/sbin/aasaas-deploy reload
