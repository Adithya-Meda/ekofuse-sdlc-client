FROM node:25-alpine@sha256:bdf2cca6fe3dabd014ea60163eca3f0f7015fbd5c7ee1b0e9ccb4ced6eb02ef4 AS runner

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
