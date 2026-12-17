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

Governed by [`Adithya-Meda/sdlc-central-hub`](https://github.com/Adithya-Meda/sdlc-central-hub) via `.github/sdlc-config.yml` (Copilot-only engine), repository memory in `.github/copilot-instructions.md`, PR review policy in `.github/REVIEW.md`, domain skills in `.github/skills/*/SKILL.md`, and Stage 6 bands in `.github/bands.yaml`.

- **Stage 1–2 (Plan & Design):** Capture intent with `.github/ISSUE_TEMPLATE/intent.yml` or `/intent` / `/research` / `/design`, or push `intent/*.md` to auto-generate a `documentation/features/*-spec.md` + `*-plan.md` PR via `sdlc-intent-design.yml`.
- **Stage 3–4 (Build & Test):** `/approve` commits the plan, `/implement` writes code, runs unit tests (`npm test`), runs `code-simplifier` and fresh-context `verifier`, and CI verifies UI CSP/asset wiring (`ui_visual_check.py`) plus continuous evals (`sdlc-agent-evals.yml`).
- **Stage 5–6 (Deploy & Maintain):** Dual-mode production approval gates (`CODEOWNERS` + Environment protection), staging rollback rehearsal, hourly Western Electric control bands (`sdlc-closed-loop.yml`), and Slack/GitHub ChatOps (`sdlc-chatops.yml`) writing post-mortems to `lessons/`.
