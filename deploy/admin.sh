#!/usr/bin/env bash
# admin.sh [prod|preprod]   creates an administrator, or resets their password
set -euo pipefail
cd /opt/agrilink
ENV=${1:-prod}
[[ $ENV == prod || $ENV == preprod ]] || { echo "Environnement attendu : prod ou preprod" >&2; exit 1; }
IMAGE=$(sed -n 's/^IMAGE=//p' .env)
TAG=$(sed -n "s/^${ENV^^}_TAG=//p" .env)
[[ $TAG != none ]] || { echo "Mettez d'abord le site en ligne ($ENV)." >&2; exit 1; }
read -rp "Email : " email
read -rsp "Mot de passe (12 caractères minimum) : " password; echo
read -rsp "Encore une fois : " again; echo
[[ $password == "$again" ]] || { echo "Les mots de passe sont différents." >&2; exit 1; }
printf '%s\n%s\n' "$email" "$password" |
  docker run --rm -i --network agrilink_data --env-file "$ENV.env" "$IMAGE:tools-$TAG" npm run -s db:admin
