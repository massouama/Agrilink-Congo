#!/usr/bin/env bash
# backup.sh [prod|preprod]   saves the database, keeps 14 days
set -euo pipefail
cd /opt/agrilink
ENV=${1:-prod}
[[ $ENV == prod || $ENV == preprod ]] || { echo "Environnement attendu : prod ou preprod" >&2; exit 1; }
FILE=backups/$ENV-$(date +%Y%m%d-%H%M%S).dump
umask 077
docker compose exec -T db pg_dump -U postgres -Fc "agrilink_$ENV" </dev/null > "$FILE.part"
mv "$FILE.part" "$FILE"
find backups -name "$ENV-*" -mtime +14 -delete
echo "Sauvegarde : $FILE ($(du -h "$FILE" | cut -f1))"
