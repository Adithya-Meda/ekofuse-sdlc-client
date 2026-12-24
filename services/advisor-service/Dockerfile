FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS runner

WORKDIR /app
RUN addgroup -g 10001 appgroup && adduser -u 10001 -G appgroup -D appuser

COPY --chown=10001:10001 package.json ./
COPY --chown=10001:10001 src/ ./src/

USER 10001:10001
ENV NODE_ENV=production
ENV PORT=8082
EXPOSE 8082

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8082/healthz || exit 1

CMD ["node", "src/server.js"]
