#!/usr/bin/env bash
set -euo pipefail

image=${1:?Expected a Docker image tag}
docker build \
  --label "org.opencontainers.image.source=$GITHUB_SERVER_URL/$GITHUB_REPOSITORY" \
  --tag "$image" .

log_path=/tmp/website-test/consents.jsonl
container=$(docker run -d -p 127.0.0.1::3000 \
  -e "CONSENT_LOG_PATH=$log_path" "$image")

cleanup() {
  local status=$?
  if (( status != 0 )); then
    docker logs --tail 50 "$container" >&2 || true
  fi
  docker rm -f "$container" >/dev/null
}
trap cleanup EXIT

address=$(docker port "$container" 3000/tcp)
for path in / /sorach /sorach/catalog /cv /rice-calculator /legal /legal/consent /legal/personal-data /legal/font-license; do
  echo "Checking $path"
  status=$(curl --fail --silent --show-error --max-time 5 \
    --retry 15 --retry-all-errors --retry-delay 1 --retry-max-time 30 \
    --output /dev/null --write-out '%{http_code}' "http://$address$path")
  if [[ "$status" != 200 ]]; then
    echo "Expected HTTP 200 for $path, got $status" >&2
    exit 1
  fi
done

docker exec "$container" test -f "$log_path"
