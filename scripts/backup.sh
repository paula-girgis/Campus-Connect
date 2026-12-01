#!/usr/bin/env bash
set -euo pipefail
umask 077

database=${MONGO_DATABASE:-campus_connect}
if [[ ! $database =~ ^[A-Za-z0-9_-]+$ ]]; then
  echo 'MONGO_DATABASE must contain only letters, numbers, underscores, or hyphens.' >&2
  exit 2
fi

archive=${1:-backups/$database-$(date -u +%Y%m%dT%H%M%SZ).archive.gz}
if [[ -e $archive || -L $archive ]]; then
  echo 'Refusing to overwrite the backup archive.' >&2
  exit 2
fi

mkdir -p -- "$(dirname -- "$archive")"
temp=$(mktemp -- "${archive}.part.XXXXXX")
trap 'rm -f -- "$temp"' EXIT
docker compose exec -T mongo mongodump --db "$database" --archive --gzip > "$temp"
gzip --test -- "$temp"
ln -- "$temp" "$archive"
printf 'Backup written to %s\n' "$archive"
