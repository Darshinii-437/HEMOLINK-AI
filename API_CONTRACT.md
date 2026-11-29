# LIFE-LINK API Contract & Technical Specification

**Version:** 2.0.0 (Integrated Release)  
**Base URL:** `http://localhost:8000/api` (proxied in Vite as `/api`)  
**Interactive Docs:** `http://localhost:8000/docs` (Swagger UI) / `http://localhost:8000/redoc` (ReDoc)  
**Collaborative Authors:** Deepak (Emergency Blood Request, Hospital, Blood Bank, Inventory, AI) & Dhachaa (Public Portal, Donor, Organ Coordination, Verification, Admin, Auth)

---

## 1. System Philosophy & Clinical Boundaries

> [!IMPORTANT]
> **SAFETY & COMPLIANCE PRINCIPLE:**  
> LIFE-LINK is a coordination and operational decision-support platform. It does **not** replace laboratory crossmatching, make clinical diagnoses, or unilaterally authorize blood transfusions or organ allocation.
> - **Blood Transfusions:** Component-specific compatibility must be confirmed by qualified laboratory and blood-bank staff.
> - **Organ Allocation:** All organ donor matching and suitability decisions remain strictly with official statutory authorities (NOTTO / ROTTO / SOTTO) under the Transplantation of Human Organs and Tissues Act (THOTA) 1994.

All test and seed records are tagged with `is_demo: true` to prevent confusing synthetic records with actual clinical operations.

---

## 2. Deepak-Owned Core Emergency Endpoints

### 2.1 Facilities & Hospital Network
- `GET /api/health` — System health and AI engine status
- `GET /api/hospitals` — List all facilities with optional `?facility_type=hospital|blood_bank` filter
- `GET /api/hospitals/{id}` — Specific facility details
- `GET /api/hospitals/network` — Aggregated facility network stats

### 2.2 Blood Inventory Management
- `GET /api/blood/search?blood_group=O+&component=RBC&city=Chennai` — Search active non-expired stock
- `GET /api/blood/inventory` — Stratified inventory batches
- `GET /api/blood/inventory/summary` — Facility inventory summary
- `POST /api/blood/inventory` — Log new blood batch
- `PATCH /api/blood/inventory/{id}` — Adjust inventory quantities
- `POST /api/blood/inventory/{id}/reserve` — Reserve units for urgent case
- `POST /api/blood/inventory/{id}/release` — Release reserved stock

### 2.3 Emergency Request Lifecycle
- `POST /api/emergency/requests` — Submit emergency request (e.g. `LL-1001`)
- `GET /api/emergency/requests` — Filter active requisitions
- `GET /api/emergency/requests/{id}` — Fetch request and chronological timeline
- `PATCH /api/emergency/requests/{id}/status` — Advance lifecycle status:
  `Submitted` ➔ `Verification Pending` ➔ `Searching` ➔ `Potential Source Found` ➔ `Awaiting Hospital Confirmation` ➔ `Fulfilled` / `Cancelled`
- `POST /api/emergency/simulate` — Automated end-to-end 6-stage clinical dispatch simulation

### 2.4 Compatibility Assist
- `POST /api/compatibility/check` — Rule-based RBC ABO/Rh(D) compatibility validation
- `GET /api/compatibility/matrix` — Complete antigen/antibody compatibility matrix

### 2.5 AI & Predictive Intelligence
- `GET /api/ai/demand?horizon=7&component=RBC` — Weighted rolling demand forecast
- `GET /api/ai/shortage?horizon=7&component=RBC` — Days of supply (DoS) shortage risk evaluation
- `GET /api/ai/expiry` — FEFO shelf-life risk stratification
- `POST /api/ai/recommend-source` — Multi-factor source recommendation ranking

---

## 3. Dhachaa-Owned Module Endpoints

### 3.1 Authentication & Security (`/api/auth`)
- `POST /api/auth/register` — Register donor account with blood group and emergency opt-in
- `POST /api/auth/login` — Sign in and issue JWT bearer token
- `POST /api/auth/forgot-password` — Issue 6-digit OTP verification code (honest demo status included)
- `POST /api/auth/reset-password` — Verify OTP and set new password
- `POST /api/auth/verify-otp` — Verify user identity with OTP code
- `GET /api/auth/me` — Fetch currently authenticated user payload

### 3.2 Donor Portal (`/api/donors`)
- `GET /api/donors/profile` — Fetch donor eligibility, stats, and dispatch radius
- `PATCH /api/donors/profile` — Update availability, alert radius, and notification channels
- `GET /api/donors/appointments` — List donor's upcoming scheduled appointments
- `POST /api/donors/appointments` — Book new appointment with facility, date, slot, and component
- `DELETE /api/donors/appointments/{id}` — Cancel appointment
- `GET /api/donors/history` — Clinical history of past donations with hemoglobin and certificates
- `GET /api/donors/alerts` — Real-time emergency broadcasts near donor (filtered by blood group)
- `POST /api/donors/alerts/{id}/respond` — Respond to emergency alert (`ACCEPTED` with ETA mins or `DECLINED`)
- `GET /api/donors/network` — Volunteer fast-responder network metrics and active headcount

### 3.3 Blood Donation Camps (`/api/camps`)
- `GET /api/camps` — List all upcoming community blood donation camps
- `GET /api/camps/{id}` — Specific camp details, target units, and registered slots
- `POST /api/camps/{id}/register` — Register donor for camp (prevents duplicate registrations)
- `DELETE /api/camps/registrations/{id}` — Cancel camp registration
- `GET /api/camps/registrations/my` — Fetch active camp passes for the current user

### 3.4 Organ Donation & Green Corridor (`/api/organs`)
- `GET /api/organs/pledges` — List registered organ pledges (anonymized)
- `POST /api/organs/pledges` — Register official organ pledge under NOTTO framework (issues digital donor card ID e.g. `NOTTO-PLG-XXXX`)
- `GET /api/organs/coordination` — Authorized hospital coordination cases (Case code e.g. `ORG-HRT-8801`, ischemia limits)
- `POST /api/organs/coordination` — Initiate new retrieval and allocation case
- `GET /api/organs/transports` — Active green corridor transports with police escort telemetry
- `PATCH /api/organs/transports/{id}/stage` — Advance transport stages:
  `ORGAN_RETRIEVED` ➔ `PACKAGED_IN_PERFUSION` ➔ `GREEN_CORRIDOR_ACTIVE` ➔ `IN_TRANSIT` ➔ `ARRIVED_AT_DESTINATION` ➔ `TRANSPLANT_COMMENCED`

### 3.5 Universal Verification & Platform Administration (`/api/verification`, `/api/admin`)
- `GET /api/verification/check?query={query}` — Universal credential check for facility license, donor phone/email, or pledge reference code
- `GET /api/admin/overview` — Platform KPIs: donors, verified facilities, active emergencies, stock units, pledges
- `PATCH /api/admin/facilities/{id}/verify?verified=true|false` — Toggle official state accreditation status

---

## 4. Test Suite Verification

The integrated system is validated with 29 automated tests:
```bash
python -m pytest backend/tests -v
```
- 15 tests in `backend/tests/test_backend.py` (Deepak's Emergency & AI suite)
- 14 tests in `backend/tests/test_dhachaa.py` (Dhachaa's Auth, Donor, Camp, Organ, & Verification suite)
- **100% Passing (29/29)**
