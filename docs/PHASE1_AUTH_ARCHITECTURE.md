# HEMO LINK AI (BloodLink AI) — Phase 1: Authentication Architecture

## 1. Architecture Overview

Phase 1 establishes centralized, zero-trust identity verification and role-based access control (RBAC) across three cleanly separated layers:

- **Identity Provider — Firebase Authentication (Google Sign-In):** Handles OAuth 2.0 consent, account lifecycle, short-lived signed RS256 ID Tokens (1 hour TTL), and silent refresh tokens. Firebase never stores application authorization privileges that bypass backend checks.
- **Client — React + TypeScript SPA (Vite):** Manages Firebase Auth session state (`onAuthStateChanged`), attaches a fresh ID Token (`Authorization: Bearer <idToken>`) on every API call, enforces UX route guards (`ProtectedRoute`), and presents role-appropriate screens. Client-side role checks are strictly for navigation UX — never a security boundary.
- **Resource Server — Rust + Axum API:** Acts as the authoritative security boundary. Verifies every Firebase ID Token cryptographically against Google's rotating public JWKS keys (`https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com`), enforces strict claim validation, maps Firebase `uid` to the application user profile, prevents privilege escalation during onboarding, gates protected endpoints by verified role and account status, and writes structured audit logs.

> **Persistence Strategy (Phase 1 -> Phase 4):** Phase 1 defines normalized `UserRepository` and `AuditRepository` traits backed by a thread-safe in-memory store (`InMemoryUserStore`) so authentication flows can run and be integration-tested before MySQL is provisioned. In Phase 4, `MySqlUserRepository` (SQLx on Oracle Cloud MySQL) replaces the adapter with zero changes to route handlers or auth middleware.

---

## 2. How Firebase, React, and Rust Communicate

```mermaid
sequenceDiagram
    actor User
    participant React as React Frontend (Vite)
    participant Firebase as Firebase Auth (Google OAuth)
    participant Rust as Rust Axum Backend
    participant JWKS as Google SecureToken JWKS
    participant Store as User & Audit Store (Phase 1: Memory / Phase 4: MySQL)

    User->>React: Click "Continue with Google"
    React->>Firebase: signInWithPopup(auth, GoogleAuthProvider)
    Firebase-->>React: UserCredential (uid, email, emailVerified, tokens)
    React->>Firebase: user.getIdToken()
    Firebase-->>React: Short-lived RS256 JWT (ID Token)
    React->>Rust: POST /api/v1/auth/session\nAuthorization: Bearer <ID Token>
    Rust->>JWKS: Fetch public keys (cached by Cache-Control max-age)
    JWKS-->>Rust: RSA JWKs (matched by header kid)
    Rust->>Rust: Verify RS256 signature, iss, aud, exp, iat, auth_time, sub
    Rust->>Store: Find or bootstrap user by firebase_uid (status: onboarding_required)
    Store-->>Rust: Application UserProfile
    Rust->>Store: Append audit event (auth.session_verified)
    Rust-->>React: 200 OK { user, nextStep }
    React->>User: Redirect to /onboarding, /verification-pending, or role dashboard
```

### Communication Rules

1. **No raw tokens in URLs or logs:** ID tokens travel exclusively in the `Authorization: Bearer <token>` HTTP header over HTTPS in production.
2. **Backend-driven session state:** Every authenticated app load calls `POST /api/v1/auth/session` so React always hydrates `onboardingCompleted`, `requestedRole`, `verifiedRole`, and `accountStatus` from the backend rather than trusting `localStorage`.
3. **Automatic token refresh:** `apiClient` retrieves `currentUser.getIdToken()` before each request (Firebase refreshes expiring tokens automatically) and retries once with `getIdToken(true)` on a `401 Unauthorized` response.
4. **Strict CORS allow-list:** The Rust backend allows only explicitly configured origins (`ALLOWED_ORIGINS`) with credentials enabled; wildcard `*` origins are rejected.

---

## 3. Authentication and Authorization Flow

1. **Landing / Login (`/login`):** Unauthenticated visitors see the login screen. Protected routes redirect here while preserving the intended path (`state.from`).
2. **Google Sign-In:** React runs `signInWithPopup` with `prompt: "select_account"`. Error codes (`auth/unauthorized-domain`, `auth/popup-closed-by-user`, `auth/popup-blocked`, `auth/network-request-failed`) map to clear, safe messages.
3. **Token Verification & Profile Bootstrap (`POST /api/v1/auth/session`):**
   - Backend validates JWT header (`alg == "RS256"`, non-empty `kid`) and claims (`aud == FIREBASE_PROJECT_ID`, `iss == https://securetoken.google.com/<FIREBASE_PROJECT_ID>`, `exp`, `iat`, `auth_time`, non-empty `sub <= 128 chars`).
   - New Firebase users receive a minimal profile with `account_status = onboarding_required`, `verified_role = null`, and `onboarding_completed = false`.
4. **Onboarding (`POST /api/v1/auth/onboarding`):**
   - User provides profile basics (`displayName`, `phone`, `preferredLanguage`) and selects a role: `donor`, `patient`, `hospital`, or `blood_bank`.
   - Selecting `admin` is strictly rejected (`403 Forbidden`) and audit-logged.
   - **Individual roles (`donor`, `patient`):** Granted `verified_role = requested_role` and `account_status = active`.
   - **Organization roles (`hospital`, `blood_bank`):** Require organization name, registration/license reference, and city. They are placed in **`account_status = pending_verification`**, **`verification_status = pending`**, and **`verified_role = null`**. They **cannot** access hospital or blood-bank APIs or dashboards until a verified platform administrator approves the organization separately.
5. **Protected Routes & RBAC:**
   - `onboarding_required` -> redirected to `/onboarding`.
   - `pending_verification` / `verification_rejected` -> redirected to `/verification-pending`.
   - `suspended` / `deactivated` -> redirected to `/account-restricted` (and backend returns `403 Forbidden` on protected routes).
   - `active` -> redirected to `/dashboard/{role}` matching the backend-verified role (`donor`, `patient`, `hospital`, `blood_bank`, or `admin`).
6. **Sign Out:** React notifies `POST /api/v1/auth/logout` for audit logging, clears React state, and executes Firebase `signOut(auth)`.

---

## 4. Folder Structure

```text
hemo-hackathon/
├── .gitignore
├── firebase.json
├── docs/
│   └── PHASE1_AUTH_ARCHITECTURE.md
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
│   ├── vite.config.ts
│   └── src/
│       ├── config/firebase.ts
│       ├── context/AuthContext.tsx
│       ├── services/{apiClient.ts, authApi.ts}
│       ├── components/brand/HemoLinkLogo.tsx
│       ├── components/common/{StatusBadge.tsx, LoadingScreen.tsx, ErrorBanner.tsx}
│       ├── components/auth/{ProtectedRoute.tsx, GoogleSignInButton.tsx}
│       ├── pages/{LoginPage, OnboardingPage, VerificationPendingPage, AccountRestrictedPage, UnauthorizedPage, DashboardShellPage}.tsx
│       ├── styles/{tokens.css, global.css}
│       ├── types/auth.ts
│       ├── utils/authErrors.ts
│       └── __tests__/
└── backend/
    ├── .env.example
    ├── Cargo.toml
    ├── src/
    │   ├── main.rs / lib.rs / config.rs / error.rs / state.rs
    │   ├── models/user.rs
    │   ├── auth/{verifier.rs, middleware.rs}
    │   ├── db/{mod.rs, memory.rs}
    │   └── routes/{mod.rs, health.rs, auth.rs, users.rs}
    └── tests/auth_integration.rs
```

---

## 5. Required Packages

### Frontend (`frontend/package.json`)
- `react`, `react-dom` — UI runtime.
- `react-router-dom` — Client routing and protected route guards.
- `firebase` — Modular Firebase Authentication Web SDK (`firebase/app`, `firebase/auth`).
- `lucide-react` — Crisp, lightweight SVG icon primitives.
- Dev/Test: `typescript`, `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`.

### Backend (`backend/Cargo.toml`)
- `axum` (`0.7`) — Modular HTTP router, extractors, and middleware.
- `tokio` (`1`) — Async runtime and graceful shutdown.
- `serde`, `serde_json` — Typed JSON serialization/deserialization.
- `jsonwebtoken` (`9`) — RS256 verification and `JwkSet` parsing (no OpenSSL dependency).
- `reqwest` (`0.12`, `rustls-tls`) — Async HTTPS client for Google JWKS key rotation.
- `tower-http` (`0.6`) — Explicit CORS allow-list and safe request tracing.
- `chrono`, `uuid`, `thiserror`, `tracing`, `tracing-subscriber`, `dotenvy`, `base64`.
- Dev/Test: `tower` (`util` feature for `oneshot` router integration tests).

---

## 6. Security Considerations

| Risk | Mitigation Implemented in Phase 1 |
| --- | --- |
| Forged or algorithm-confused JWT (`alg: none`, `HS256`) | Verifier checks header `alg == RS256`, requires valid `kid` from Google JWKS, rejects unsigned tokens outside non-prod emulator mode. |
| Cross-project token replay | Strict validation of `aud == FIREBASE_PROJECT_ID` and `iss == https://securetoken.google.com/<PROJECT_ID>`. |
| Stale/expired/clock-skewed tokens | Validates `exp`, `iat`, `auth_time` with bounded leeway (`60s`) and non-empty `sub` (`<= 128` chars). |
| Privilege escalation to Hospital / Blood Bank / Admin | `admin` rejected at API boundary (`403`). `hospital` / `blood_bank` receive `verified_role = null` and `account_status = pending_verification` until separate admin approval. |
| Emulator bypass leaking into production | Server refuses to boot (`ConfigError`) if `APP_ENV=production` and `FIREBASE_AUTH_EMULATOR_HOST` is set. |
| Sensitive credential or token leakage | `.env` gitignored; only public Firebase web keys live in Vite `VITE_*` vars; tracing configured with `include_headers(false)`; audit logs store metadata only, never JWTs. |
| Re-onboarding overwrite attack | `POST /api/v1/auth/onboarding` returns `409 Conflict` if onboarding was already submitted. |
| Unverified Google email abuse | `email_verified` claim is recorded on bootstrap and required before future org verification approval. |
| CORS wildcard + credentials vulnerability | Backend parses explicit `ALLOWED_ORIGINS` allow-list; rejects empty/wildcard credentials combos. |
| Personal data exposure (India DPDP Act alignment) | Phase 1 collects minimal profile fields, exposes `/users/me` solely to the authenticated owner, and gates `/admin/users` behind `RequireAdmin`. |
| JWKS refresh amplification (DoS) | Cached JWKS respects `Cache-Control: max-age` with a minimum cooldown (`30s`) before unknown-`kid` re-fetches. |

---

## 7. API Endpoints (Phase 1)

| Method & Path | Access | Purpose |
| --- | --- | --- |
| `GET /api/v1/health` | Public | Liveness probe and environment summary (no secrets). |
| `POST /api/v1/auth/session` | Valid Firebase ID Token | Verifies token, finds/creates profile, returns `{ user, nextStep }`. |
| `POST /api/v1/auth/onboarding` | Authenticated (`onboarding_required`) | Completes onboarding, enforces org pending verification and blocks `admin`. |
| `POST /api/v1/auth/logout` | Authenticated | Records `auth.logout` audit event prior to client sign-out. |
| `GET /api/v1/users/me` | Authenticated (not suspended/deactivated) | Returns own profile. |
| `PATCH /api/v1/users/me` | Authenticated (active) | Updates allowed self-service profile fields (`displayName`, `phone`, `preferredLanguage`). Cannot alter role or verification status. |
| `GET /api/v1/admin/users` | Verified `admin` (`active`) | Lists registered users (supports Phase 2+ admin verification panel). |
