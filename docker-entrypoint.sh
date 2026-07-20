#!/bin/sh
# Applies pending Prisma migrations, then hands off to the container CMD
# (node apps/server/dist/index.js). Migration failure aborts startup so the
# API never runs against an unmigrated database.
set -e

echo "==> Applying database migrations (prisma migrate deploy)"
# Run from the server package so prisma picks up prisma.config.ts (schema +
# migrations paths). The Prisma CLI comes from the root production deps.
cd /app/apps/server
/app/node_modules/.bin/prisma migrate deploy
cd /app

echo "==> Starting API server"
exec "$@"