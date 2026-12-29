#!/usr/bin/env bash
# Prepares an Ubuntu or Debian VPS. Safe to run again: it keeps the secrets and the data.
#   sudo bash install.sh <domain> <email>
set -euo pipefail

DOMAIN=${1:?Usage: install.sh <domaine> <email>}
EMAIL=${2:?Usage: install.sh <domaine> <email>}
REPO=massouama/Agrilink-Congo
REF=${REF:-main}
DIR=/opt/agrilink

[[ $EUID -eq 0 ]] || { echo "À lancer avec sudo." >&2; exit 1; }
[[ $DOMAIN =~ ^([a-z0-9-]+\.)+[a-z]{2,}$ ]] || { echo "Domaine invalide : écrivez-le sans https:// ni www." >&2; exit 1; }

echo "1/5 Docker et pare-feu"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq ca-certificates curl openssl ufw unattended-upgrades cron sudo
if ! docker compose version >/dev/null 2>&1; then
  . /etc/os-release
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL "https://download.docker.com/linux/$ID/gpg" -o /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/$ID $VERSION_CODENAME stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -q
  apt-get install -yq docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi
for port in $(sshd -T 2>/dev/null | awk '$1=="port"{print $2}' | sort -u); do ufw allow "$port/tcp"; done
ufw allow OpenSSH; ufw allow 80/tcp; ufw allow 443
ufw --force enable

echo "2/5 Fichiers"
install -d -m 700 "$DIR" "$DIR/backups"
for f in compose.yml Caddyfile release.sh backup.sh admin.sh; do
  curl -fsSL "https://raw.githubusercontent.com/$REPO/$REF/deploy/$f" -o "$DIR/$f"
done
chmod 700 "$DIR"/*.sh
cd "$DIR"

echo "3/5 Secrets"
umask 077
password() { openssl rand -hex "${1:-24}"; }
PREPROD_PASSWORD=
if [[ ! -f .env ]]; then
  PREPROD_PASSWORD=$(password 8)
  HASH=$(docker run --rm caddy:2 caddy hash-password --plaintext "$PREPROD_PASSWORD")
  cat > .env <<ENV
IMAGE=ghcr.io/${REPO,,}
DOMAIN=$DOMAIN
ACME_EMAIL=$EMAIL
POSTGRES_PASSWORD=$(password)
PREPROD_USER=agrilink
PREPROD_HASH='$HASH'
PROD_TAG=none
PREPROD_TAG=none
ENV
fi
sed -i "s|^DOMAIN=.*|DOMAIN=$DOMAIN|; s|^ACME_EMAIL=.*|ACME_EMAIL=$EMAIL|" .env
for env in prod preprod; do
  host=$DOMAIN; [[ $env == preprod ]] && host=preprod.$DOMAIN
  if [[ ! -f $env.env ]]; then
    cat > "$env.env" <<ENV
DATABASE_URL=postgresql://agrilink_$env:$(password)@db:5432/agrilink_$env
AUTH_SECRET=$(password 32)
NEXT_PUBLIC_APP_URL=https://$host
EMAIL_FROM=Agrilink Congo <noreply@$DOMAIN>
RESEND_API_KEY=
CINETPAY_API_KEY=
CINETPAY_SITE_ID=
ENV
  fi
  sed -i "s|^NEXT_PUBLIC_APP_URL=.*|NEXT_PUBLIC_APP_URL=https://$host|" "$env.env"
done

echo "4/5 Base de données et serveur web"
docker compose up -d --wait db
for env in prod preprod; do
  name=agrilink_$env
  pass=$(sed -n "s|^DATABASE_URL=postgresql://$name:\([^@]*\)@.*|\1|p" "$env.env")
  # One user per database: pre-production cannot read production.
  docker compose exec -T db psql -qU postgres -v ON_ERROR_STOP=1 <<SQL
SELECT 'CREATE ROLE $name LOGIN' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='$name') \gexec
ALTER ROLE $name PASSWORD '$pass';
SELECT 'CREATE DATABASE $name OWNER $name' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname='$name') \gexec
REVOKE CONNECT ON DATABASE $name FROM PUBLIC;
SQL
done
docker compose up -d caddy
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile 2>/dev/null || true
echo "15 3 * * * root $DIR/backup.sh prod >> /var/log/agrilink-backup.log 2>&1" > /etc/cron.d/agrilink

echo "5/5 Accès de GitHub"
# This key can only start a release: no shell, no file access.
id deploy >/dev/null 2>&1 || useradd -m -s /bin/bash deploy
echo "deploy ALL=(root) NOPASSWD: $DIR/release.sh" > /etc/sudoers.d/agrilink
chmod 440 /etc/sudoers.d/agrilink
KEY=
if [[ ! -s /home/deploy/.ssh/authorized_keys ]]; then
  tmp=$(mktemp -d)
  ssh-keygen -qt ed25519 -N "" -C agrilink-github -f "$tmp/key"
  install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
  echo "restrict,command=\"sudo $DIR/release.sh \$SSH_ORIGINAL_COMMAND\" $(cat "$tmp/key.pub")" > /home/deploy/.ssh/authorized_keys
  chown deploy:deploy /home/deploy/.ssh/authorized_keys
  KEY=$(cat "$tmp/key")
  rm -rf "$tmp"
fi

IP=$(curl -4fsS https://api.ipify.org || hostname -I | awk '{print $1}')
echo
echo "================ SERVEUR PRÊT ================"
if [[ -n $PREPROD_PASSWORD ]]; then
  echo "Accès à la pré-prod (à noter, affiché une seule fois) :"
  echo "  utilisateur : agrilink"
  echo "  mot de passe : $PREPROD_PASSWORD"
  echo
fi
echo "À copier dans GitHub > Settings > Secrets and variables > Actions :"
echo
echo "--- OVH_HOST"
echo "$IP"
echo
echo "--- OVH_KNOWN_HOSTS"
echo "$IP $(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)"
if [[ -n $KEY ]]; then
  echo
  echo "--- OVH_SSH_KEY (affichée une seule fois ; ne l'envoyez à personne)"
  echo "$KEY"
fi
