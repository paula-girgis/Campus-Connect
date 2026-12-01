# Campus Connect operations

## Docker Compose

Install Docker with the Compose plugin. Copy `.env.example` to `.env` and generate a unique `TOKEN_KEY` as described in the [README](../README.md). Compose serves the API on `127.0.0.1:3000` and connects to MongoDB on its private Compose network. The `mongo-data` volume persists across container restarts and ordinary `docker compose down` commands. Use this configuration for local development or a private demonstration.

```sh
docker compose up -d --build --wait
docker compose ps
curl --fail-with-body http://127.0.0.1:3000/health
docker compose logs --tail=100 api
```

Set `API_PORT` in your shell or `.env` to change the published port. Update `PUBLIC_BASE_URL` if it contains the old port. The Dockerfile runs the API as `node` and checks `/health` on the configured internal port. Both services restart unless stopped. Preserve the volume when replacing containers.

## Environment

| Variable | Purpose |
| --- | --- |
| `PORT` | API listen port. Defaults to `3000`, and Compose uses `3000` internally. |
| `CONNECTION_URL` | MongoDB connection URI, including database name. Compose constructs an internal URI using `MONGO_DATABASE`. |
| `TOKEN_KEY` | JWT signing key. Use a unique secret with at least 32 characters in production. |
| `BEARER_KEY` | Authorization scheme. Defaults to `Bearer`. |
| `SALT_ROUND` | bcrypt work factor. Defaults to `12`. |
| `CORS_ORIGINS` | Comma-separated exact frontend origins. An empty value disables cross-origin browser access. |
| `PUBLIC_BASE_URL` | Public API origin for activation links. Set this to the final HTTPS origin when using a custom domain. |
| `TRUST_PROXY_HOPS` | Trusted reverse proxy hop count. Match the deployment topology. Render deployments default to one hop. |
| `CLOUD_NAME`, `API_KEY`, `API_SECRET` | Cloudinary credentials for the application. |
| `EMAIL`, `EMAILPASSWORD` | Gmail address and app password when using Gmail SMTP. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend key and permitted sender for HTTPS mail delivery. Use on hosts that block outbound SMTP, including Render Free. |
| `API_IMAGE`, `API_PORT`, `MONGO_DATABASE` | Compose image tag, published port, and database selection. Defaults are `campus-connect:local`, `3000`, and `campus_connect`. |

For a public deployment, provision a managed MongoDB database, use the provider's secret store for keys and credentials, publish through HTTPS, and configure the frontend origin. On Render, use the Docker runtime with this repository's `Dockerfile` and set the health check path to `/health`. Set `CONNECTION_URL` to the managed database URI. For hosts requiring a proxy configuration, set `TRUST_PROXY_HOPS` to match the actual request path. Use the platform settings or your DNS provider to configure custom domains.

After deploying, check `/health` from the public URL and run the Postman login, listing, saved apartment, and chat flows with test accounts. Verify email delivery and an authorized image upload once the providers are configured. Inspect the API logs for database or integration errors.

## Upgrade existing listings

Older releases accepted the listing owner's `user_id` from the creation request. For each legacy listing, confirm the owner using independent operator records or account confirmation. Back up MongoDB, then use an operator-controlled MongoDB session to update the single verified listing by `_id`. Set `user_id` to the verified renter's `User` ObjectId and `ownershipVerified` to `true`. Check that exactly one document matches, and re-read it to confirm the assigned owner. Keep unresolved listings unverified and review them individually.

Legacy images with no recorded owner use the parent listing's verified owner. Deleting a legacy image without a stored `cloudinaryPublicId` removes the MongoDB record. To remove its media manually, confirm the Cloudinary account, `image` resource type, and full `public_id` in the provider's records. Apartment deletion can be retried by the owner if provider cleanup fails. While cleanup is pending, edits and uploads to that listing are blocked.

## Demo data

Use a separate Compose project and database. The following commands use Bash. Enter a local demo password with 8–32 characters, at least one lowercase letter, uppercase letter, digit, and a character from `@$!%?&`.

```sh
export COMPOSE_PROJECT_NAME=campus-connect-demo
export MONGO_DATABASE=campus_connect_demo
export API_PORT=3001
docker compose up -d --build --wait
read -rsp 'Demo password: ' DEMO_SEED_PASSWORD; printf '\n'
export DEMO_SEED_PASSWORD
docker compose exec -T \
  -e DEMO_SEED_PASSWORD \
  -e DEMO_DATABASE_URL=mongodb://mongo:27017/campus_connect_demo \
  api node scripts/seed-demo.js
unset DEMO_SEED_PASSWORD
curl --fail-with-body http://127.0.0.1:3001/health
```

Sign in at `http://127.0.0.1:3001` with `student@example.com` or `renter@example.com` and the password entered on the first seed run. The script prints the account IDs and apartment ID. It adds two activated accounts, one listing, a saved apartment, and a conversation. Re-running fills missing demo rows and preserves existing rows, including their passwords. Shut down the demo project with `docker compose down` while those variables are set, then run `unset COMPOSE_PROJECT_NAME MONGO_DATABASE API_PORT`.

## Back up and restore MongoDB

The Compose scripts require Bash and `gzip`. Run them from the repository root with the same Compose project and `MONGO_DATABASE` as the deployment. Export `MONGO_DATABASE` in the shell when using a non-default database so both Compose and the scripts use the same database. The archive contains database records, including account data and session records. Restrict access and store a copy in protected backup storage. Manage Cloudinary media backups with Cloudinary separately.

Pause API writes when taking a consistent snapshot of this standalone MongoDB service. Stop `api` for both backup and restore so clients cannot write during the operation.

```sh
docker compose stop api
bash scripts/backup.sh
docker compose start api
```

The command prints the archive's path. For a restore rehearsal, select a separate project and database such as `campus_connect_restore`, start MongoDB, and use the source database name recorded when the archive was created.

```sh
export COMPOSE_PROJECT_NAME=campus-connect-restore
export MONGO_DATABASE=campus_connect_restore
docker compose up -d --wait mongo
bash scripts/restore.sh --replace campus_connect backups/restore-input.archive.gz
docker compose exec -T mongo mongosh --quiet campus_connect_restore --eval 'db.getCollectionNames()'
docker compose down
unset COMPOSE_PROJECT_NAME MONGO_DATABASE
```

Use your archive's actual path in the restore command. In a live restore, first take a separate backup of the current database. With `api` stopped, run the same restore command against the live Compose project and database, then inspect the restored collections and start the API. Restore validates the compressed archive, runs a restore dry run, then replaces collections present in the archive. If an exact database snapshot is required, restore into a fresh database and switch `CONNECTION_URL` or `MONGO_DATABASE` after verification. Keep the original database available for rollback.

For hosted MongoDB, follow the provider's snapshot and restore procedure using a dedicated restoration target. Run post-restore verification before redirecting traffic.

## Roll back

Record the previous image or deployed revision and database snapshot before each release. On a managed host, use the provider's deployment history to redeploy the previous healthy revision. For Compose, keep prior immutable image tags and recreate only the API with the selected tag.

```sh
API_IMAGE=campus-connect:PREVIOUS_RELEASE docker compose up -d --no-build --wait api
curl --fail-with-body http://127.0.0.1:3000/health
```

Keep the existing MongoDB volume when rolling back application code. If a release changed stored data incompatibly, restore the pre-release snapshot into a separate database, verify it, then repoint the previous API version. Check login and listings before restoring traffic.
