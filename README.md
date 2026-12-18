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

- **Stage 1 (Plan — `intent/*.md`):** Opening an Issue via `.github/ISSUE_TEMPLATE/intent.yml` (label `intent`) or commenting `/intent` automatically synthesizes `intent/issue-<N>-intent.md` and opens a PR for Product Owner approval.
- **Stage 2 (Design — `*-spec.md` & `*-plan.md`):** Merging `intent/*.md` to `main` automatically triggers `sdlc-intent-design.yml`, generating the technical spec, design review audit, and plan in a PR for Product Owner / Tech Lead review.
- **Stage 3 (Build — Implementation PR):** Merging `*-spec.md` or `*-plan.md` to `main` automatically triggers `sdlc-design-build.yml` (`coding` + AI build hooks + `code-simplifier` + `npm test` + `verifier`) and opens the Implementation PR.
- **Stage 4 (Test, Evals & Feedback Loop):** Opening the PR automatically runs `sdlc-ci-cd.yml` (unit tests, Copilot AI UI CSP/wiring check, plan-sync check, Trivy/Gitleaks), `sdlc-agent-evals.yml` (live Copilot evals), `sdlc-pr-review`, and `sdlc-autonomous-triage.yml` (using `.github/triage-playbooks.yml` to auto-fix code/CVE issues in a bounded loop or escalate infra/DB/vendor/secret failures with team runbooks). Review feedback (`changes_requested` / `@copilot`) automatically triggers `/babysit`.
- **Stage 5 (Release & Deploy):** Human `CODEOWNERS` merge triggers staging deployment + rollback rehearsal and pauses at the human `production` approval gate.
- **Stage 6 (Maintain & Closed Loop):** `sdlc-closed-loop.yml` (hourly + on failed `SDLC CI/CD`) and `sdlc-chatops.yml` monitor telemetry via Copilot AI, execute authorized rollbacks, write `lessons/*.md` + regression evals, and open `intent/breach-*.md` PRs to restart Stage 1 automatically.
