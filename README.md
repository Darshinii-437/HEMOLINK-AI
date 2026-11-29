# HEMO LINK: AI-Powered Emergency Blood & Organ Coordination Platform

[![Python](https://img.shields.io/badge/Python-3.12-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-61DAFB.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF.svg)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC.svg)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/Tests-29%2F29%20Passing-emerald.svg)](backend/tests/)

> **Collaborative Full-Stack Project:**  
> Co-Engineers: **Deepak** (Emergency Blood Engine, Hospital & Blood Bank Dashboards, Inventory Management, Compatibility Assistance, AI Predictions, Core Database) & **Dhachaa** (Public Portal, English/Tamil Language & Accessibility, Authentication & OTP, Donor Portal, Emergency Donor Alerts & Volunteer Network, Organ Donation & Green Corridor Transport, Universal Verification, Admin Management).

---

## 1. Project Overview & Architectural Mission

In high-acuity trauma and surgical emergencies, seconds determine patient survival. Traditional blood requisitions and organ logistics rely on fragmented phone calls between operating rooms, disconnected municipal blood banks, and transit authorities, resulting in critical delays, stock wastage, and uncoordinated emergency response.

**HEMO LINK** solves this coordination bottleneck with an integrated healthcare coordination network:
- **Emergency Requisition & Status Tracking:** Automated request dispatch, multi-factor algorithmic matching, and chronological audit trails.
- **Component-Specific Compatibility Assist:** ABO/Rh(D) antigen-antibody validation enforcing strict clinical safety boundaries.
- **Predictive AI Analytics:** Demand forecasting, shortage risk scoring (Days of Supply), and cold-chain expiry audits.
- **Donor Engagement & SOS Broadcasts:** Verified donor dashboard, emergency response radius selection, live SOS callout responses with ETA, and volunteer dispatch network.
- **Organ Logistics & Green Corridors:** NOTTO-compliant pledge registration with digital donor cards, ischemia clocks, and real-time police-escorted green corridor transport tracking.
- **Bilingual & Accessible Public Portal:** English and Tamil (`en` / `ta`) language switching, high-contrast mode, scalable typography, screen reader live alerts, and 24/7 emergency hotlines.
- **Universal Verification:** Public and clinical verification of facility accreditation, donor identity, and organ pledge credentials.

---

## 2. Master Route Architecture

| Module | Route(s) | Owner | Description |
|---|---|---|---|
| **Public Portal** | `/` | Dhachaa | Hero, live ticker, 60s eligibility quiz, 4-pillar overview |
| **Find Blood** | `/find-blood` | Dhachaa | Blood group & component filter, live inventory batch cards |
| **Blood Map** | `/blood-map` | Dhachaa | Interactive visual canvas map & accessible list view |
| **Donation Camps** | `/camps` | Dhachaa | Camp directory, target units, registration & pass generation |
| **Awareness & Education** | `/awareness` | Dhachaa | Compatibility matrix, myths vs facts, brain death facts |
| **Authentication** | `/login`, `/register`, `/forgot-password`, `/verify-otp` | Dhachaa | Role-aware authentication, demo OTP notification |
| **Donor Portal** | `/donor`, `/donor/profile`, `/donor/history`, `/donor/appointments` | Dhachaa | Donor dashboard, profile radius slider, clinical history |
| **Donor SOS Alerts** | `/donor/emergency-alerts`, `/donor/emergency-network` | Dhachaa | Active emergency broadcasts, ETA response, volunteer network |
| **Emergency Operations** | `/emergency/request`, `/emergency/track/:id`, `/emergency/compatibility` | Deepak | Core request broadcast, 7-stage timeline, RBC compatibility |
| **Hospital Operations** | `/hospital`, `/hospital/inventory`, `/hospital/requests`, `/hospital/network` | Deepak | Hospital dashboard, stock adjustments, facility network |
| **Blood Bank Operations**| `/bloodbank`, `/bloodbank/inventory`, `/bloodbank/requests` | Deepak | Blood bank stock, incoming hospital order fulfillment queue |
| **AI Intelligence** | `/ai`, `/ai/demand`, `/ai/shortage`, `/ai/expiry`, `/ai/source-recommendation` | Deepak | Rolling demand forecasts, Days of Supply, source ranking |
| **Organ Coordination** | `/organ`, `/organ/information`, `/organ/donate`, `/organ/coordination`, `/organ/transport` | Dhachaa | NOTTO pledge cards, ischemia limit clocks, green corridor tracking |
| **Verification & Admin**| `/verification/status`, `/admin`, `/admin/verification`, `/admin/analytics` | Shared / Dhachaa | Universal credential verification, license toggling, platform KPIs |

---

## 3. Technology Stack

### Frontend
- **Framework:** React 18 with Vite
- **Styling:** Tailwind CSS with custom healthcare palette (Navy `#0f172a`, crisp white, slate borders, restrained emergency red `#dc2626`)
- **Routing:** React Router DOM v6
- **Icons:** Lucide React
- **Bilingual Engine:** Custom English (`en`) & Tamil (`ta`) dictionary with persistent language switcher
- **Accessibility:** High-contrast CSS filter, scalable font sizing (`normal`, `large`, `xlarge`), ARIA live regions
- **API Client:** Centralized Axios / Fetch service layer (`services/api.js`, `authService.js`, `donorService.js`, `campService.js`, `organService.js`, `verificationService.js`)

### Backend
- **Framework:** Python 3.12 + FastAPI
- **Validation:** Pydantic V2
- **ORM / Database:** SQLAlchemy 2.0 with SQLite (`lifelink.db`)
- **Server:** Uvicorn ASGI
- **Data Science & AI:** NumPy, pandas, scikit-learn

---

## 4. Quick Start & Local Execution

### Prerequisites
- Python 3.10+ (tested with Python 3.12)
- Node.js 18+ (tested with Node v24)

### Step 1: Backend Setup & Execution
In a terminal at the `HEMO LINK` project root:
```bash
# 1. Install dependencies
python -m pip install -r backend/requirements.txt

# 2. Seed database with demo facilities, stock, camps, organ cases, and alerts
python -m backend.database.seed_data

# 3. Start the FastAPI server on port 8000
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
- API Health Check: `http://127.0.0.1:8000/api/health`
- Interactive Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc API Reference: `http://127.0.0.1:8000/redoc`

### Step 2: Frontend Setup & Execution
In a second terminal:
```bash
cd frontend

# 1. Install dependencies
cmd /c "npm install"

# 2. Start Vite dev server
cmd /c "npm run dev"
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## 5. Automated Test Suite (29/29 Passing)

The project includes 29 comprehensive automated tests verifying all endpoints and business rules:
```bash
python -m pytest backend/tests -v
```

### Test Summary:
- **`backend/tests/test_backend.py` (Deepak - 15 tests):**
  - Health check & AI model configuration
  - Emergency request creation, negative units prevention, invalid blood group validation
  - Tracking and lifecycle transitions (`Submitted` ➔ `Fulfilled`)
  - Inventory creation and check constraint tests preventing negative stock
  - Reservation logic and expired unit exclusion
  - Compatibility assist for Red Blood Cells (RBC) and rejection of unsupported fractions
  - Demand forecasting, shortage evaluation, expiry analysis, and multi-factor source recommendations
  - Automated emergency simulation workflow
- **`backend/tests/test_dhachaa.py` (Dhachaa - 14 tests):**
  - User registration with validation and password hashing
  - Login and JWT authentication token generation
  - Forgot password and OTP verification in honest development mode
  - Donor profile retrieval and preference updates (radius, availability, contact channel)
  - Appointment scheduling, listing, and cancellation
  - Donation history retrieval and clinical metrics
  - Emergency donor alert broadcasting and Accept/Decline responses with ETA
  - Volunteer network metrics
  - Donation camps listing, slot registration, and duplicate registration prevention
  - Organ pledge registration under NOTTO framework with unique reference generation
  - Organ coordination retrieval cases and ischemia limits
  - Organ transport stages advancement (`ORGAN_RETRIEVED` ➔ `TRANSPLANT_COMMENCED`)
  - Universal verification status check for facilities, donors, and organ pledges
  - Admin overview metrics and facility verification accreditation toggle

---

## 6. Safety, Privacy & Clinical Compliance

1. **Synthetic Data Tagging:** All seed data and simulated workflows are tagged with `is_demo: true` to clearly distinguish demo records from actual operations.
2. **Clinical Decision Support Notice:** Compatibility assistance is decision support only. Qualified laboratory staff must perform patient ABO/Rh verification, antibody screening, and crossmatching prior to transfusion.
3. **Organ Allocation Authority:** HEMO LINK provides auxiliary communication and transport tracking. Organ allocation and suitability decisions remain solely with official statutory transplant authorities (NOTTO / ROTTO / SOTTO).
4. **Honest Development Disclosures:** External SMS and email services honestly disclose development/demo mode instead of fabricating fake delivery confirmations.
