# Technical Specification — ekoFuse Microservices Baseline
- **Source Intent:** `intent/0001-ekofuse-microservices-baseline.md`
- **Services:** `web-ui` (Nginx `:8080`), `analyze-api` (Node 20 gateway), `vision-service` (Node 20), `advisor-service` (Node 20).
- **Security Controls:** Relative `/api/*` proxy from `web-ui`, `{ error, requestId }` error envelope with `securityHeaders()`, strict CSP, non-root containers, and Restricted Kubernetes `securityContext`.
- **Verification:** Service `node --test` suites, UI CSP/asset-wiring check (`ui_visual_check.py`), Trivy/Gitleaks scans, and continuous evals under `evals/cases/`.
