# Intent: ekoFuse Microservices AI-Native SDLC Baseline
Author: Platform Engineering. Status: accepted.

## Problem
Containerized ekoFuse microservices (`web-ui`, `analyze-api`, `vision-service`, `advisor-service`) need end-to-end Copilot-driven SDLC governance with deterministic guardrails, human approval gates, and closed-loop post-deploy monitoring.

## Proposed outcome
All changes follow the 6-stage GitHub Copilot SDLC loop (`intent` -> `spec` -> `plan` -> `implement/simplify/verify` -> `review/deploy` -> `closed-loop maintain`).

## Affected users and systems
`services/web-ui`, `services/analyze-api`, `services/vision-service`, `services/advisor-service`, `deploy/ecs`, `deploy/helm/ekofuse`.

## Constraints
- Copilot-only AI engine bounded by `policy/central-policy.yml`.
- Strict CSP (`script-src 'self'`, no `innerHTML`), non-root digest-pinned containers, and mandatory human `CODEOWNERS` approval for merges and production deployments.

## Open questions
None.
