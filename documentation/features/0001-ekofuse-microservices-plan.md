# Plan — ekoFuse Microservices Baseline

## Files that change
- `services/web-ui/src/index.html`
- `services/web-ui/src/app.js`
- `services/analyze-api/src/server.js`
- `services/vision-service/src/server.js`
- `services/advisor-service/src/server.js`

## Proof
All service unit tests pass (`node --test`), `ui_visual_check.py` passes, and `evals/cases/*.json` pass 100%.
