# LIFE-LINK API Contract & Technical Specification

**Version:** 1.0.0  
**Base URL:** `http://localhost:8000/api` (proxied in Vite as `/api`)  
**Interactive Docs:** `http://localhost:8000/docs` (Swagger UI) / `http://localhost:8000/redoc` (ReDoc)  
**Collaborators:** Deepak (Backend, Database, Emergency, Hospital, Blood Bank, AI) & Dhachaa (Frontend Donor, Organ, Public, Auth)

---

## 1. System Philosophy & Clinical Boundaries

> [!IMPORTANT]
> **SAFETY & COMPLIANCE PRINCIPLE:**  
> LIFE-LINK is a coordination and operational decision-support prototype. It does **not** provide verified real-time blood availability, authorize clinical transfusions, make independent clinical diagnoses, or bypass institutional laboratory crossmatching protocols.

All database records in this development release are explicitly tagged with `is_demo: true` and populated using synthetic demonstration data for college project evaluation.

---

## 2. Emergency Request Lifecycle Contract

Emergency blood requests advance through the following validated statuses:

```
[ Submitted ]
      │
      ▼
[ Verification Pending ] ───► [ Searching ]
                                    │
                                    ▼
                         [ Potential Source Found ]
                                    │
                                    ▼
                     [ Awaiting Hospital Confirmation ]
                                    │
                    ┌───────────────┴───────────────┐
                    ▼                               ▼
              [ Fulfilled ]                   [ Cancelled ]
```

### Supported Lifecycle Statuses
1. `Submitted`: Initial request saved in database with tracking code (e.g., `LL-1001`).
2. `Verification Pending`: For Critical urgency requests or pending physician authorization.
3. `Searching`: System query active across verified regional facilities.
4. `Potential Source Found`: Algorithmic matcher located compatible, non-expired stock in network.
5. `Awaiting Hospital Confirmation`: Source blood bank verified stock and hospital staff must confirm receipt.
6. `Fulfilled`: Transfusion units safely delivered and accepted by hospital.
7. `Cancelled`: Clinical request withdrawn or superseded.

---

## 3. Inventory Rules & Constraints

1. **Eligible Matching Stock**: Inventory units are counted as available for emergency matching **only** if:
   - `available_units > 0`
   - `expiry_date >= date.today()` (Strictly non-expired)
   - `verification_status == "verified"` (Quarantined or unverified units are excluded)
2. **Non-Negative Stock**: Database check constraints prevent `available_units < 0` or `reserved_units < 0`.
3. **Reservation Integrity**:
   - `available_units` and `reserved_units` are updated transactionally.
   - Reserving units moves them from `available_units` to `reserved_units`.
   - Expired units can never be reserved.
   - Units cannot be reserved in excess of currently available stock.

---

## 4. API Endpoints Specification

### 4.1 System & Health

#### `GET /api/health`
Check service health and operational environment.

**Response (200 OK):**
```json
{
  "status": "healthy",
  "service": "LIFE-LINK API",
  "version": "1.0.0",
  "environment": "development/college_demo",
  "database": "sqlite_ready",
  "mode": "decision_support_prototype"
}
```

---

### 4.2 Emergency Blood Coordination

#### `POST /api/emergency/requests`
Register a new emergency blood coordination requisition.

**Request Body:**
```json
{
  "hospital_id": 1,
  "blood_group": "O-",
  "component": "RBC",
  "units_required": 3,
  "urgency": "Critical",
  "required_by": "2026-10-16T22:00:00Z",
  "contact_name": "Dr. Sarah Chen",
  "contact_phone": "+1-555-0111",
  "patient_id_anon": "PT-TRAUMA-91",
  "notes": "Emergency laparotomy in OR-2"
}
```

**Response (201 Created):**
```json
{
  "request_id": "LL-1005",
  "id": 5,
  "status": "Potential Source Found",
  "message": "Emergency blood request registered successfully.",
  "blood_group": "O-",
  "component": "RBC",
  "units_required": 3,
  "urgency": "Critical",
  "potential_sources_found": 2
}
```

#### `GET /api/emergency/requests`
List all emergency requisitions with filtering.

**Query Parameters:**
- `facility_id` (int, optional): Filter by requesting facility.
- `urgency` (string, optional): `Routine`, `Urgent`, or `Critical`.
- `status` (string, optional): One of the 7 lifecycle statuses.
- `blood_group` (string, optional): `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`.
- `skip` (int, default: 0), `limit` (int, default: 100).

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "request_code": "LL-1001",
    "requesting_facility_id": 1,
    "requesting_facility_name": "Metro General Hospital",
    "patient_id_anon": "PT-TRAUMA-91",
    "blood_group": "O-",
    "component": "RBC",
    "units_required": 4,
    "units_fulfilled": 0,
    "urgency": "Critical",
    "status": "Potential Source Found",
    "contact_name": "Dr. Sarah Chen, Chief of Trauma Surgery",
    "contact_phone": "+1-555-0111 ext 4",
    "created_at": "2026-10-16T13:30:00Z",
    "status_history": [ ... ]
  }
]
```

#### `GET /api/emergency/requests/{id}`
Retrieve full details, matched sources, and complete audit history timeline by numeric ID or request code (e.g. `LL-1001`).

**Response (200 OK):** Includes full `status_history` list with timestamps and authors.

#### `PATCH /api/emergency/requests/{id}/status`
Update request lifecycle state with an audit trail note.

**Request Body:**
```json
{
  "new_status": "Awaiting Hospital Confirmation",
  "updated_by": "Central Blood Bank Dispatcher",
  "notes": "Verified cold storage batch CRB-2401-O- and prepared transit cooler.",
  "matched_facility_id": 4,
  "units_fulfilled": 3
}
```

#### `POST /api/emergency/simulate`
Execute an automated end-to-end emergency coordination simulation. Orchestrates requisition creation, compatibility check, AI multi-factor source scoring, batch reservation, and status progression to fulfillment.

**Request Body:**
```json
{
  "hospital_id": 1,
  "blood_group": "O-",
  "component": "RBC",
  "units_required": 2,
  "urgency": "Critical",
  "patient_id_anon": "SIM-EMERG-902",
  "auto_fulfill": true
}
```

**Response (201 Created):**
```json
{
  "request_code": "LL-1005",
  "request_id": 5,
  "status": "Fulfilled",
  "blood_group": "O-",
  "component": "RBC",
  "units_required": 2,
  "units_fulfilled": 2,
  "urgency": "Critical",
  "requesting_hospital": { "id": 1, "name": "Metro General Hospital", ... },
  "compatibility": { "is_compatible": true, ... },
  "matched_source": { "id": 4, "name": "Central Red Cross Blood Bank", "distance_km": 1.3, ... },
  "inventory_batch": { "batch_number": "CRB-2401-O-", "units_reserved": 2, ... },
  "dispatch_slip": { "slip_number": "DSP-49201", "cold_chain_temp_celsius": 4.2, ... },
  "status_timeline": [ ... ],
  "message": "Full end-to-end emergency simulation executed successfully."
}
```

---

### 4.3 Blood Inventory Management

#### `GET /api/blood/search`
Search verified, non-expired inventory across the network.

**Query Parameters:**
- `blood_group` (string, optional)
- `component` (string, optional)
- `facility_type` (string, optional): `hospital` or `blood_bank`
- `exclude_expired` (bool, default: true)

#### `GET /api/blood/inventory`
Full paginated inventory listing.

#### `GET /api/blood/inventory/summary`
Get aggregated inventory KPIs: `total_available_units`, `total_reserved_units`, `total_expired_units`, `near_expiry_units`, `by_blood_group`, `by_component`, and `low_stock_alerts`.

#### `POST /api/blood/inventory`
Add an inventory batch.

**Request Body:**
```json
{
  "facility_id": 1,
  "blood_group": "O+",
  "component": "RBC",
  "available_units": 8,
  "reserved_units": 0,
  "expiry_date": "2026-11-15",
  "batch_number": "BATCH-MGH-901",
  "verification_status": "verified"
}
```

#### `POST /api/blood/inventory/{id}/reserve`
Safely reserve stock for an emergency surgical hold.

**Request Body:**
```json
{
  "units": 2,
  "reason": "Reserved for OR-3 trauma surgery",
  "performed_by": "Nurse Supervisor"
}
```

#### `POST /api/blood/inventory/{id}/release`
Release previously reserved units back into active circulation.

---

### 4.4 Component Compatibility Assist

#### `POST /api/compatibility/check`
Component-aware compatibility evaluation.

**Request Body:**
```json
{
  "recipient_blood_group": "O+",
  "donor_blood_group": "O-",
  "component": "RBC"
}
```

**Response (200 OK):**
```json
{
  "recipient_blood_group": "O+",
  "donor_blood_group": "O-",
  "component": "RBC",
  "is_compatible": true,
  "supported": true,
  "compatibility_type": "Compatible RBC Alternative",
  "explanation": "Compatible alternative: Donor RBCs (O-) lack antigens corresponding to recipient circulating antibodies (Anti-A, Anti-B). Safe for emergency RBC transfusion protocol if exact match unavailable.",
  "antibody_antigen_details": "Recipient (O+): Antigens: Rh(D), Plasma Antibodies: Anti-A, Anti-B. Donor (O-): Antigens: None, Rh(D): Negative.",
  "compatible_donor_groups_for_recipient": [
    { "blood_group": "O-", "is_identical": false, "notes": "Compatible alternative RBC donor (Universal RBC donor)" },
    { "blood_group": "O+", "is_identical": true, "notes": "Identical match" }
  ],
  "is_authoritative": false,
  "clinical_disclaimer": "CLINICAL SAFETY WARNING: This tool provides preliminary decision-support logic based solely on standard ABO/Rh(D) antigen-antibody models for Red Blood Cells (RBC). It is NOT a transfusion authorization or clinical prescription. Qualified blood-bank and clinical staff MUST perform patient ABO/Rh verification, irregular red cell antibody screening, crossmatching, and suitability checks under applicable clinical protocols prior to issuing or infusing blood products."
}
```

---

### 4.5 AI & Predictive Intelligence

#### `GET /api/ai/demand?horizon=7&component=RBC`
Returns demand forecast by blood group, weekly averages, and daily trend curves for charting.

#### `GET /api/ai/shortage?horizon=7&component=RBC`
Evaluates Days of Supply (<2d: Critical, <5d: High, <10d: Moderate, >=10d: Low) by comparing eligible inventory against demand burn rate.

#### `GET /api/ai/expiry`
Deterministic shelf-life stratification: identifies expired units and batches with <3d, <7d, and <14d remaining.

#### `POST /api/ai/recommend-source`
Ranks candidate regional facilities using multi-factor scoring (Compatibility: 30%, Quantity Sufficiency: 25%, Shelf-life Buffer: 20%, Facility Verification: 15%, Distance Proximity: 10%).

---

## 5. Integration Guide for Dhachaa

Dhachaa can integrate her modules into the allocated stub files without modifying Deepak's core backend or shared state:

| Dhachaa's Feature Area | Target Component / File | Reserved Route(s) | Available Backend APIs |
|---|---|---|---|
| **Public Blood Search** | `frontend/src/pages/public/PublicPlaceholder.jsx` | `/public/search`, `/public/map` | `GET /api/blood/search`, `GET /api/hospitals/network` |
| **Donor Registration & Portal** | `frontend/src/pages/donor/DonorPlaceholder.jsx` | `/donor`, `/donor/profile`, `/donor/history` | Ready for custom donor tables or local state |
| **Organ Donation & Green Corridor**| `frontend/src/pages/organ/OrganPlaceholder.jsx` | `/organ`, `/organ/transport` | Ready for organ transport coordination screens |
| **Authentication & OTP** | `frontend/src/pages/auth/AuthPlaceholder.jsx` | `/auth/login`, `/auth/register` | Open demo mode currently active |
| **Admin Console** | `frontend/src/pages/admin/AdminPlaceholder.jsx` | `/admin` | `GET /api/hospitals`, `PATCH /api/blood/inventory/{id}` |
