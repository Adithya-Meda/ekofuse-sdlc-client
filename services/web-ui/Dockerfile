FROM nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e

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
