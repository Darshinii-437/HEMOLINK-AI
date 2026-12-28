# HEMO LINK AI (BloodLink AI)

AI-powered blood donation coordination, inventory lifecycle monitoring, and emergency healthcare-support platform.

> **Current Stage:** Phase 1 — Authentication & RBAC Foundation (`docs/PHASE1_AUTH_ARCHITECTURE.md`)

## Prerequisites

- **Node.js** 20+ (verified with Node v24.13.1)
- **Rust toolchain** (`rustup`, `rustc`, `cargo`) + Windows MSVC C++ Build Tools (or Docker Desktop) to compile/run `backend/`
- **Firebase Project** with Google Sign-In enabled

## 1. Firebase Setup

1. Authenticate Firebase CLI (if configuring via CLI):
   ```powershell
   npx -y firebase-tools@latest login
   ```
2. Select an existing project or create a new one:
   ```powershell
   npx -y firebase-tools@latest use <YOUR_PROJECT_ID>
   # OR create a new project:
   npx -y firebase-tools@latest projects:create <unique-project-id> --display-name "HEMO LINK AI"
   ```
3. Register a Web App and retrieve its public config:
   ```powershell
   npx -y firebase-tools@latest apps:create web hemolink-web
   npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID>
   ```
4. Enable **Google Sign-In**:
   - Either update placeholders in `firebase.json` (`supportEmail` and `authorizedRedirectUris`) and run:
     ```powershell
     npx -y firebase-tools@latest deploy --only auth
     ```
   - Or enable Google under **Firebase Console → Authentication → Sign-in method**.
5. Confirm `localhost` (without `http://` or port) is listed under **Firebase Console → Authentication → Settings → Authorized domains**.

## 2. Environment Variables

### Backend (`backend/.env`)
```powershell
Copy-Item backend\.env.example backend\.env
```
Set `FIREBASE_PROJECT_ID=<YOUR_PROJECT_ID>`.

### Frontend (`frontend/.env`)
```powershell
Copy-Item frontend\.env.example frontend\.env
```
Fill in `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, and `VITE_FIREBASE_APP_ID`.

## 3. Running Phase 1 Locally

### Backend (Rust Axum — port `8080`)
```powershell
cd backend
cargo test
cargo run
```

### Frontend (React Vite — port `5173`)
```powershell
cd frontend
npm install
npm test
npm run build
npm run dev
```

Open `http://localhost:5173`.

## 4. Optional Local Auth Emulator Testing

To test without touching production Firebase users (development only — the backend refuses to start if `APP_ENV=production` with `FIREBASE_AUTH_EMULATOR_HOST` set):

```powershell
# Terminal 1: Firebase Auth Emulator
npx -y firebase-tools@latest emulators:start --only auth --project hemolink-dev

# Terminal 2: Rust Backend
$env:APP_ENV="development"
$env:FIREBASE_PROJECT_ID="hemolink-dev"
$env:FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"
cd backend; cargo run

# Terminal 3: React Frontend (set VITE_USE_FIREBASE_EMULATOR=true in frontend/.env)
cd frontend; npm run dev
```

## 5. Verification Checklist

- Unauthenticated visit to `/dashboard/donor` redirects to `/login`.
- Google Sign-In retrieves a real Firebase ID Token and calls `POST /api/v1/auth/session`.
- First-time user lands on `/onboarding` (`accountStatus: onboarding_required`).
- Selecting **Voluntary Donor** or **Patient** activates the matching dashboard immediately.
- Selecting **Hospital** or **Blood Bank** requires organization details and routes to `/verification-pending` (`verifiedRole: null`).
- Attempting to pass `"role": "admin"` to `POST /api/v1/auth/onboarding` returns `403 Forbidden`.
- Re-calling `POST /api/v1/auth/onboarding` returns `409 Conflict`.
- `GET /api/v1/admin/users` returns `403 Forbidden` for donors, patients, and pending organizations.
- `PATCH /api/v1/users/me` updates profile fields without changing role or verification status.
- Sign-Out records `auth.logout` audit event and clears Firebase session.
