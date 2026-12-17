#!/bin/sh
set -eu

if [ "${API_UPSTREAM:-}" = "http://127.0.0.1:8083" ]; then
  exec nginx -c /etc/nginx/ecs-nginx.conf -g "daemon off;"
fi

exec nginx -g "daemon off;"
