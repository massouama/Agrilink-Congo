#!/usr/bin/env bash
# release.sh preprod sha-<commit>   puts a version in pre-production
# release.sh prod                   puts the pre-production version in production
# release.sh prod sha-<commit>      goes back to an earlier version
# A registry login "<user> <token>" may be given on standard input.
set -euo pipefail
cd /opt/agrilink

exec 9>.release.lock
flock -w 600 9 || { echo "Une autre mise en ligne est en cours." >&2; exit 1; }

ENV=${1:-}
TAG=${2:-}
[[ $ENV == prod || $ENV == preprod ]] || { echo "Environnement attendu : prod ou preprod" >&2; exit 1; }
current() { sed -n "s/^${1^^}_TAG=//p" .env; }
ROLLBACK=
if [[ $ENV == prod ]]; then
  if [[ -n $TAG ]]; then ROLLBACK=1; else TAG=$(current preprod); fi
fi
[[ $TAG =~ ^sha-[0-9a-f]{40}$ ]] || { echo "Version invalide : « $TAG »" >&2; exit 1; }

IMAGE=$(sed -n 's/^IMAGE=//p' .env)
TOOLS=$IMAGE:tools-$TAG
OLD=$(current "$ENV")
APP=app-$ENV

if [[ ! -t 0 ]] && read -rt 10 user token && [[ -n ${token:-} ]]; then
  export DOCKER_CONFIG=$(mktemp -d)
  trap 'rm -rf "$DOCKER_CONFIG"' EXIT
  docker login ghcr.io -u "$user" --password-stdin <<<"$token" >/dev/null
fi

docker pull -q "$IMAGE:$TAG"
docker pull -q "$TOOLS"
docker compose up -d --wait db </dev/null
tools() { docker run --rm -i --network agrilink_data --env-file "$ENV.env" "$TOOLS" "$@" </dev/null; }

[[ $ENV != prod || $OLD == none ]] || ./backup.sh prod
# Without --accept-data-loss, Prisma stops instead of dropping data.
# Going back keeps the newer schema: undoing it could delete data.
[[ -n $ROLLBACK ]] || tools npx prisma db push --skip-generate
if [[ $ENV == preprod ]]; then
  users=$(docker compose exec -T db psql -U postgres -d agrilink_preprod -tAc 'select count(*) from "User"' </dev/null)
  if [[ $users == 0 ]]; then tools npm run -s db:seed; tools npm run -s db:demo; fi
fi

set_tag() { sed -i "s/^${ENV^^}_TAG=.*/${ENV^^}_TAG=$1/" .env; }
start() { docker compose up -d --no-deps --wait --wait-timeout 120 "$APP" </dev/null; }
set_tag "$TAG"
if ! start; then
  docker compose logs --tail 40 "$APP" >&2 </dev/null
  set_tag "$OLD"
  if [[ $OLD == none ]]; then docker compose rm -sf "$APP" </dev/null; else start; fi
  echo "ÉCHEC : $ENV reste sur ${OLD}." >&2
  exit 1
fi
# Small disk: keep only the versions in use. Older ones stay on ghcr.io.
docker images "$IMAGE" --format '{{.Repository}}:{{.Tag}}' |
  grep -vF -e "$(current prod)" -e "$(current preprod)" | xargs -r docker rmi >/dev/null || true
docker image prune -f >/dev/null
echo "$ENV est en ligne sur $TAG"
