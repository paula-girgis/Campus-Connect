#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 3 || $1 != --replace ]]; then
  echo 'Usage: bash scripts/restore.sh --replace <source-database> <archive>' >&2
  exit 2
fi

source_database=$2
target_database=${MONGO_DATABASE:-campus_connect}
archive=$3
if [[ ! $source_database =~ ^[A-Za-z0-9_-]+$ || ! $target_database =~ ^[A-Za-z0-9_-]+$ ]]; then
  echo 'Database names must contain only letters, numbers, underscores, or hyphens.' >&2
  exit 2
fi

gzip --test -- "$archive"
docker compose exec -T mongo mongorestore --gzip --archive --dryRun \
  --nsInclude "$source_database.*" --nsFrom "$source_database.*" --nsTo "$target_database.*" \
  < "$archive"
docker compose exec -T mongo mongorestore --gzip --archive --drop --stopOnError \
  --nsInclude "$source_database.*" --nsFrom "$source_database.*" --nsTo "$target_database.*" \
  < "$archive"
