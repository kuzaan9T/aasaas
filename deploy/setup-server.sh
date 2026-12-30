#!/usr/bin/env bash
# Runs on the server as root, started by install.sh. Safe to repeat.
set -euo pipefail
: "${PUBLIC_KEY:?}"
umask 022
user=aasaas-deploy
from=/opt/aasaas/app/deploy

install -o root -g root -m 755 "$from/aasaas-deploy" /usr/local/sbin/aasaas-deploy
echo '20 2 * * * root /opt/aasaas/app/deploy/backup.sh' > /etc/cron.d/aasaas-backup

# The user has no password and is not in the docker group, which would equal root access.
id "$user" > /dev/null 2>&1 || useradd --system --create-home --home-dir "/var/lib/$user" --shell /bin/sh "$user"
passwd -l "$user" > /dev/null

# "restrict" and "command" allow this key to do one thing only. root owns the file,
# so the user cannot loosen its own rules.
home=/var/lib/$user
chown root:root "$home" && chmod 755 "$home"
install -d -o root -g root -m 755 "$home/.ssh"
echo "restrict,command=\"sudo -n /usr/local/sbin/aasaas-deploy \\\"\$SSH_ORIGINAL_COMMAND\\\"\" $PUBLIC_KEY" > "$home/.ssh/authorized_keys"
chmod 644 "$home/.ssh/authorized_keys"

rule=$(mktemp)
echo "$user ALL=(root) NOPASSWD: /usr/local/sbin/aasaas-deploy" > "$rule"
visudo -cqf "$rule" && install -o root -g root -m 440 "$rule" /etc/sudoers.d/aasaas-deploy
rm -f "$rule"
echo "Server setup is complete."
