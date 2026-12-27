# Multi-stage build for @jellite/upnp (compiled TypeScript: dist/index.js).
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY sync/package.json sync/
COPY upnp/package.json upnp/
RUN npm ci --workspace upnp --include-workspace-root=false
COPY upnp upnp
RUN npm run build --workspace upnp

FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY sync/package.json sync/
COPY upnp/package.json upnp/
RUN npm ci --omit=dev --workspace upnp --include-workspace-root=false

FROM node:24-alpine AS runtime
LABEL org.opencontainers.image.source="https://github.com/jellite/jellite-cloud-server"
LABEL org.opencontainers.image.description="Jellite UPnP/DLNA MediaServer bridge with SSDP discovery"
LABEL org.opencontainers.image.licenses="MIT"
WORKDIR /app
ENV NODE_ENV=production
ENV UPNP_PORT=5050
COPY --from=build /app/upnp/package.json ./package.json
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/upnp/dist ./dist
EXPOSE 5050 1900/udp
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${UPNP_PORT}/device.xml" || exit 1
CMD ["node", "dist/index.js"]
