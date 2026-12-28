# HEMO LINK AI (BloodLink AI) — Complete Platform Guide (Phases 1–9)

## Module Coverage Map

| Phase / Module | Implementation |
| --- | --- |
| Phase 1 / Module 1 — Auth & RBAC | Firebase Google Sign-In (`hemo-link-ai-8472-ea543`), Rust RS256 JWKS verification, separate org verification, `ProtectedRoute`, `RequireAdmin` |
| Phase 2 / Module 9 — Design System & i18n | Emerald/teal/mint/charcoal palette (`tokens.css`, `global.css`, `platform.css`), original SVG logo, `I18nProvider` (English / Tamil / Hindi without resetting state) |
| Phase 3 — Rust Backend API | Modular Axum 0.7 API (`auth`, `users`, `donors`, `requests`, `inventory`, `facilities`, `notifications`, `assistant`, `admin`) |
| Phase 4 — MySQL Database | Normalized OCI MySQL 8.0 schema (`backend/migrations/0001_init_schema.sql`) covering 15 tables with FKs, FEFO indexes, audit records, and `DomainRepository` traits |
| Phase 5 / Modules 2, 3, 6 — Donors, Requests & Consent Location | Voluntary donor portal + disclaimer, 8-state request workflow, confirmation-gated fulfillment, temporary consent-based location sharing auto-revoked on close |
| Phase 6 / Modules 4 & 5 — Inventory, FEFO & Expiry Monitor | Individual unit tracking, WHO/NBTC shelf-life rules, FEFO ordering, `Live`/`Recently Updated`/`Stale` freshness tiers, background Tokio expiry sweep (`jobs/expiry_monitor.rs`) |
| Phase 7 / Module 10 — Unified Agentic AI Assistant | ONE central orchestrator (`backend/src/agent/orchestrator.rs`) with modular `understand.rs` (grounded RAG), `guide.rs` (stateful resume), `act.rs` (role-checked tools + confirmation token gate), and `safety.rs` (clinical/organ guardrails) |
| Phase 8 — Voice & Multilingual AI | Single `UnifiedAssistantDrawer` integrating Web Speech API STT (`en-IN`/`ta-IN`/`hi-IN`), TTS output, and graceful text fallback |
| Phase 9 — Testing & OCI Deployment | Vitest frontend test suite (`frontend/src/__tests__/`), Rust integration tests (`backend/tests/auth_integration.rs`, `backend/tests/platform_integration.rs`), `backend/Dockerfile`, and `docker-compose.yml` |

## Oracle Cloud Infrastructure (OCI) Deployment Notes

1. Provision **OCI MySQL HeatWave / DB System** in a private subnet and apply `backend/migrations/0001_init_schema.sql`.
2. Deploy the Rust backend container (`backend/Dockerfile`, target `runtime`) behind an HTTPS Load Balancer or reverse proxy with TLS 1.3.
3. Configure secrets in OCI Vault / environment variables (`APP_ENV=production`, `FIREBASE_PROJECT_ID=hemo-link-ai-8472-ea543`, explicit HTTPS `ALLOWED_ORIGINS`). **Do not set `FIREBASE_AUTH_EMULATOR_HOST` in production** (server fails closed at startup).
4. Host `frontend/dist` on HTTPS CDN / Firebase Hosting / OCI Object Storage + CDN, and add the production hostname (without `https://`) to Firebase Authorized domains.
5. Never commit `.env` files, service account JSON keys, or database credentials.

## Verification & Evaluation Metrics

- **Authentication & RBAC:** Token RS256/claim rejection tests, admin self-assignment refusal, org pending-verification lock, suspended account blocking.
- **Inventory & Expiry Safety:** FEFO order verification (`expiry_date ASC`), automated overdue sweep, hard block against releasing expired units.
- **Consent & Privacy:** Zero unconsented alerts, temporary location sharing gated on acceptance + explicit opt-in, instant revocation and auto-stop on request close.
- **Agentic AI Reliability:** Clinical compatibility/diagnosis refusal, organ trading/matching refusal, stateful multi-turn workflow resume, mandatory confirmation gate on mutating tools, and tool audit logs.
- **Operational Disclaimer:** Do not claim percentage reductions in blood wastage or emergency response time until measured against verified operational records after deployment.
