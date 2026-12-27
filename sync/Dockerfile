# Multi-stage build for @jellite/sync (compiled TypeScript: dist/index.js).
# Run as an on-demand job via Docker Compose (--profile sync) or `docker run`.
FROM node:24-alpine AS build
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY sync/package.json sync/
COPY upnp/package.json upnp/
RUN npm ci --workspace sync --include-workspace-root=false
COPY sync sync
RUN npm run build --workspace sync

FROM node:24-alpine AS deps
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY sync/package.json sync/
COPY upnp/package.json upnp/
RUN npm ci --omit=dev --workspace sync --include-workspace-root=false

FROM node:24-alpine AS runtime
LABEL org.opencontainers.image.source="https://github.com/jellite/jellite-cloud-server"
LABEL org.opencontainers.image.description="Jellite sync: library indexer and Google Drive / GCS uploader"
LABEL org.opencontainers.image.licenses="MIT"
WORKDIR /app
ENV NODE_ENV=production
ENV DB_PATH=/app/data/jellite.sqlite
RUN mkdir -p /app/data /music /secrets
COPY --from=build /app/sync/package.json ./package.json
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/sync/dist ./dist
ENTRYPOINT ["node", "dist/index.js"]
