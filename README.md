# ekoFuse Microservices (Docker & Kubernetes)

Containerized microservices edition of ekoFuse (AI-assisted recycling & waste-disposal advisor), decoupled from AWS Amplify/SAM/Lambda and governed by [`Adithya-Meda/sdlc-central-hub`](https://github.com/Adithya-Meda/sdlc-central-hub).

## Microservices Architecture

- `services/web-ui`: Non-root Nginx (`101:101`) serving the frontend UI, security headers, `/healthz`, and `/api/` reverse proxy.
- `services/analyze-api`: Node.js 20 REST gateway (`POST /api/analyze`, `GET /healthz`) handling payload validation and microservice orchestration.
- `services/vision-service`: Node.js 20 label extraction service (`POST /detect`, `GET /healthz`) using Gemini Vision when `GEMINI_API_KEY` is provided, with deterministic offline fallback.
- `services/advisor-service`: Node.js 20 municipal waste advisor (`POST /advise`, `GET /healthz`) with consistency validation and offline fallback when `GEMINI_API_KEY` is unset.
- `deploy/docker-compose.yml`: Local multi-container stack.
- `deploy/helm/ekofuse/`: Kubernetes Helm chart (`Deployment`, `Service`, `Ingress`, `HPA`, `NetworkPolicy`) hardened to the Kubernetes Restricted pod security profile (`runAsNonRoot`, `readOnlyRootFilesystem`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, `seccompProfile: RuntimeDefault`).

## Local Testing

```bash
# Unit tests per service
node --test services/analyze-api/test/*.test.js
node --test services/vision-service/test/*.test.js
node --test services/advisor-service/test/*.test.js

# Local containers
docker compose -f deploy/docker-compose.yml up --build
```

## AI SDLC Governance

Configured via a single file: `.github/sdlc-config.yml` (backed by `Adithya-Meda/sdlc-central-hub`). Notice this repo has no `.github/copilot-instructions.md` by design, so central fallback standards (`default-engineering-standards.md`) apply automatically until a repo-level file is added.
