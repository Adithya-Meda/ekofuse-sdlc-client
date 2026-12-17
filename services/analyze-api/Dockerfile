FROM node:20-alpine@sha256:fb4cd12c85ee03686f6af5362a0b0d56d50c58a04632e6c0fb8363f609372293 AS runner

WORKDIR /app
RUN addgroup -g 10001 appgroup && adduser -u 10001 -G appgroup -D appuser

COPY --chown=10001:10001 package.json ./
COPY --chown=10001:10001 src/ ./src/

USER 10001:10001
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

CMD ["node", "src/server.js"]
