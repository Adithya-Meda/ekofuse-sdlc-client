FROM nginxinc/nginx-unprivileged:1.27-alpine@sha256:65e3e85dbaed8ba248841d9d58a899b6197106c23cb0ff1a132b7bfe0547e4c0

COPY --chown=101:101 nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=101:101 ecs-nginx.conf /etc/nginx/ecs-nginx.conf
COPY --chown=101:101 docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
COPY --chown=101:101 src/ /usr/share/nginx/html/

RUN chmod +x /usr/local/bin/docker-entrypoint.sh

USER 101:101
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
