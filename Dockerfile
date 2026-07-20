# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Base image: Node 22 + pnpm (pinned by the "packageManager" field via corepack)
# ---------------------------------------------------------------------------
FROM node:22-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
# OpenSSL is required by the Prisma schema engine used for `migrate deploy`.
# Installing it here lets every stage detect the correct engine binary target.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /app

# ---------------------------------------------------------------------------
# prod-deps: production-only node_modules (no tsup/swc/typescript/etc.)
# Only manifests are copied first so this layer is cached until they change.
# ---------------------------------------------------------------------------
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json ./apps/server/package.json
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile

# ---------------------------------------------------------------------------
# build: full deps -> generate Prisma client -> bundle the app with tsup
# ---------------------------------------------------------------------------
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/server/package.json ./apps/server/package.json
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter server exec prisma generate
RUN pnpm --filter server build

# ---------------------------------------------------------------------------
# runtime: slim image with only what is needed to run the compiled server
# ---------------------------------------------------------------------------
FROM base AS runtime
ENV NODE_ENV=production

# Everything is owned by the non-root `node` user so the Prisma CLI can manage
# its engine directory at runtime (migrate deploy).
# Production dependencies, including the Prisma CLI (used for migrate deploy).
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=prod-deps --chown=node:node /app/apps/server/node_modules ./apps/server/node_modules

# Workspace manifests.
COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=node:node apps/server/package.json ./apps/server/package.json

# Compiled bundle + Prisma schema, migrations, generated client and config.
COPY --from=build --chown=node:node /app/apps/server/dist ./apps/server/dist
COPY --from=build --chown=node:node /app/apps/server/prisma ./apps/server/prisma
COPY --chown=node:node apps/server/prisma.config.ts ./apps/server/prisma.config.ts

# Entrypoint applies migrations before starting the server.
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

USER node
EXPOSE 3000
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "apps/server/dist/index.js"]