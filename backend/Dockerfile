# Multi-stage build for @jellite/backend (compiled TypeScript: dist/server.js).
# Mount data/jellite.sqlite at /app/data/jellite.sqlite at runtime.
# (Cloud Run deploys append a final stage via infra/deploy.sh that copies the DB in.)
FROM node:24-alpine AS build
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY sync/package.json sync/
COPY upnp/package.json upnp/
RUN npm ci --workspace backend --include-workspace-root=false
COPY backend backend
RUN npm run build --workspace backend

FROM node:24-alpine AS deps
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY sync/package.json sync/
COPY upnp/package.json upnp/
RUN npm ci --omit=dev --workspace backend --include-workspace-root=false

FROM node:24-alpine AS runtime
LABEL org.opencontainers.image.source="https://github.com/jellite/jellite-cloud-server"
LABEL org.opencontainers.image.description="Jellite backend: Jellyfin-compatible API server backed by Google Drive + SQLite"
LABEL org.opencontainers.image.licenses="MIT"
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV DB_PATH=/app/data/jellite.sqlite
RUN mkdir -p /app/data
COPY --from=build /app/backend/package.json ./package.json
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/backend/dist ./dist
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" || exit 1
CMD ["node", "dist/server.js"]
