import pytest
import os
from datetime import date, timedelta
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

os.environ["DATABASE_URL"] = "sqlite:///./lifelink_dhachaa_test.db"

from backend.database.database import Base, get_db
from backend.models.facility import Facility
from backend.models.user import User
from backend.database.seed_data import seed_dhachaa_data
from backend.main import app

TEST_DATABASE_URL = "sqlite:///./lifelink_dhachaa_test.db"
test_engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_dhachaa_test_db():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()
    # Baseline facility for appointments & organ transport
    fac = Facility(
        id=1,
        name="Dhachaa Test Medical Center",
        facility_type="hospital",
        address="100 Test Blvd",
        city="Metro City",
        state="State Central",
        contact_phone="+1-555-9876",
        contact_email="test@hospital.org",
        latitude=40.7128,
        longitude=-74.0060,
        is_verified=True,
        is_demo=True
    )
    fac2 = Facility(
        id=3,
        name="Apex Test Institute",
        facility_type="hospital",
        address="300 Test Ave",
        city="Metro City",
        state="State Central",
        contact_phone="+1-555-9877",
        contact_email="apex@test.org",
        latitude=40.7589,
        longitude=-73.9851,
        is_verified=True,
        is_demo=True
    )
    db.add_all([fac, fac2])
    db.commit()

    # Seed demo users, camps, pledges, etc.
    seed_dhachaa_data(db)
    db.close()

    yield

    app.dependency_overrides.pop(get_db, None)
    Base.metadata.drop_all(bind=test_engine)
    if os.path.exists("./lifelink_dhachaa_test.db"):
        try:
            os.remove("./lifelink_dhachaa_test.db")
        except Exception:
            pass

# 1. Auth Flow Tests
def test_login_successful():
    res = client.post("/api/auth/login", json={
        "email": "donor@lifelink.org",
        "password": "donor123"
    })
    assert res.status_code == 200
    data = res.json()
    assert "token" in data
    assert data["user"]["email"] == "donor@lifelink.org"
    assert data["user"]["role"] == "donor"

def test_login_invalid_password():
    res = client.post("/api/auth/login", json={
        "email": "donor@lifelink.org",
        "password": "wrongpassword"
    })
    assert res.status_code == 401

def test_register_new_user():
    res = client.post("/api/auth/register", json={
        "email": "newdonor@test.org",
        "password": "securepassword123",
        "full_name": "Test New Donor",
        "phone": "+91-99887-76655",
        "role": "donor",
        "blood_group": "B+",
        "city": "Metro City",
        "state": "State Central"
    })
    assert res.status_code == 201
    data = res.json()
    assert "token" in data
    assert data["user"]["email"] == "newdonor@test.org"
    assert data["demo_otp"] is not None

def test_forgot_password_and_reset():
    # 1. Request forgot password
    forgot_res = client.post("/api/auth/forgot-password", json={
        "email": "donor@lifelink.org"
    })
    assert forgot_res.status_code == 200
    otp = forgot_res.json().get("demo_otp")
    assert otp is not None

    # 2. Reset password using OTP
    reset_res = client.post("/api/auth/reset-password", json={
        "email": "donor@lifelink.org",
        "otp_code": otp,
        "new_password": "newdonorpassword123"
    })
    assert reset_res.status_code == 200

    # 3. Verify login with new password
    login_res = client.post("/api/auth/login", json={
        "email": "donor@lifelink.org",
        "password": "newdonorpassword123"
    })
    assert login_res.status_code == 200

# 2. Donor Profile & Eligibility
def test_donor_profile_and_eligibility():
    res = client.get("/api/donors/profile")
    assert res.status_code == 200
    data = res.json()
    assert "profile" in data
    assert "eligibility" in data
    assert "is_eligible" in data["eligibility"]
    assert data["profile"]["user_id"] is not None

def test_update_donor_profile():
    update_res = client.patch("/api/donors/profile", json={
        "preferred_radius_km": 35,
        "is_available": True,
        "notify_sms": True
    })
    assert update_res.status_code == 200
    data = update_res.json()
    assert data["profile"]["preferred_radius_km"] == 35

# 3. Donor Appointments
def test_donor_appointment_schedule_and_cancel():
    appt_date = (date.today() + timedelta(days=10)).isoformat()
    res = client.post("/api/donors/appointments", json={
        "facility_id": 1,
        "appointment_date": appt_date,
        "time_slot": "11:00 - 12:00 PM",
        "component": "Whole Blood",
        "notes": "Testing appointment booking"
    })
    assert res.status_code == 201
    appt_id = res.json()["appointment"]["id"]

    # List appointments
    list_res = client.get("/api/donors/appointments")
    assert list_res.status_code == 200
    assert any(a["id"] == appt_id for a in list_res.json())

    # Cancel appointment
    del_res = client.delete(f"/api/donors/appointments/{appt_id}")
    assert del_res.status_code == 200

# 4. Donation History
def test_donor_history():
    res = client.get("/api/donors/history")
    assert res.status_code == 200
    data = res.json()
    assert data["total_donations"] >= 1
    assert data["estimated_lives_impacted"] >= 3

# 5. Emergency Alerts & Response
def test_donor_emergency_alerts_and_response():
    alerts_res = client.get("/api/donors/alerts")
    assert alerts_res.status_code == 200
    alerts = alerts_res.json()
    assert len(alerts) >= 1
    alert_id = alerts[0]["id"]

    # Respond: Accepted
    resp_res = client.post(f"/api/donors/alerts/{alert_id}/respond", json={
        "response_status": "Accepted",
        "eta_minutes": 25,
        "notes": "En route to donor center"
    })
    assert resp_res.status_code == 200
    assert resp_res.json()["response"]["response_status"] == "Accepted"

# 6. Camps & Registrations
def test_camps_flow():
    camps_res = client.get("/api/camps")
    assert camps_res.status_code == 200
    camps = camps_res.json()
    assert len(camps) >= 1
    camp_id = camps[0]["id"]

    # Register for camp
    reg_res = client.post(f"/api/camps/{camp_id}/register", json={
        "full_name": "Test Camp Attendee",
        "email": "attendee@test.org",
        "phone": "+91-99887-11223",
        "blood_group": "O+",
        "preferred_time": "10:30 AM"
    })
    assert reg_res.status_code == 201
    reg_code = reg_res.json()["registration"]["registration_code"]
    reg_id = reg_res.json()["registration"]["id"]

    # Duplicate registration check
    dup_res = client.post(f"/api/camps/{camp_id}/register", json={
        "full_name": "Test Camp Attendee",
        "email": "attendee@test.org",
        "phone": "+91-99887-11223",
        "blood_group": "O+",
        "preferred_time": "10:30 AM"
    })
    assert dup_res.status_code == 200
    assert dup_res.json()["status"] == "already_registered"

    # Cancel registration
    cancel_res = client.delete(f"/api/camps/registrations/{reg_id}")
    assert cancel_res.status_code == 200

# 7. Organ Pledge, Coordination & Transport Tracking
def test_organ_pledge():
    pledge_res = client.post("/api/organs/pledges", json={
        "full_name": "Anita Sharma",
        "email": "anita.sharma@test.org",
        "phone": "+91-98765-43210",
        "blood_group": "B+",
        "organs_pledged": "Kidneys, Liver, Corneas",
        "emergency_contact_name": "Vijay Sharma",
        "emergency_contact_phone": "+91-98765-43211"
    })
    assert pledge_res.status_code == 201
    data = pledge_res.json()
    assert data["pledge"]["pledge_code"].startswith("NOTTO-PLG-")

def test_organ_coordination_creation_and_listing():
    # Test creating case using frontend aliases
    res = client.post("/api/organs/coordination", json={
        "organ_type": "HEART",
        "donor_blood_group": "O+",
        "recipient_blood_group": "O+",
        "retrieval_facility_id": 1,
        "destination_facility_id": 3,
        "ischemia_limit_hours": 4.0,
        "clinical_summary": "Brain-stem death apnea test confirmed. NOTTO authorization active."
    })
    assert res.status_code == 201
    coord = res.json()
    assert coord["organ_type"] == "HEART"
    assert "case_code" in coord
    assert coord["retrieval_hospital_name"] != ""
    assert coord["retrieval_facility_name"] != ""
    assert coord["destination_hospital_name"] != ""
    assert coord["destination_facility_name"] != ""
    assert coord["max_ischemia_hours"] == 4.0
    assert coord["ischemia_limit_hours"] == 4.0

    # Test listing coordinations
    list_res = client.get("/api/organs/coordination")
    assert list_res.status_code == 200
    cases = list_res.json()
    assert len(cases) >= 1
    assert any(c["case_code"] == coord["case_code"] for c in cases)

def test_organ_transport_tracking_and_stage():
    transports_res = client.get("/api/organs/transports")
    assert transports_res.status_code == 200
    transports = transports_res.json()
    assert len(transports) >= 1
    t_id = transports[0]["id"]

    # Verify transport contains aliases
    t = transports[0]
    assert "tracking_number" in t
    assert "tracking_code" in t
    assert "origin_hospital" in t
    assert "destination_hospital" in t
    assert "organ_type" in t

    # Advance stage to Destination Arrival
    patch_res = client.patch(f"/api/organs/transports/{t_id}/stage", json={
        "current_stage": "Destination Arrival",
        "eta_minutes": 0,
        "cold_chain_temp_celsius": 4.0,
        "status_notes": "Ambulance arrived at Apex Heart Institute trauma bay."
    })
    assert patch_res.status_code == 200
    assert patch_res.json()["transport"]["current_stage"] == "Destination Arrival"

# 8. Verification & Admin Overview
def test_verification_lookup():
    # 1. Look up existing facility
    fac_res = client.get("/api/verification/check?query=Dhachaa Test")
    assert fac_res.status_code == 200
    assert fac_res.json()["is_verified"] is True
    assert fac_res.json()["entity_type"] == "Facility"

    # 2. Look up unknown
    unk_res = client.get("/api/verification/check?query=UNKNOWN_ENTITY_999")
    assert unk_res.status_code == 200
    assert unk_res.json()["is_verified"] is False

def test_admin_overview():
    res = client.get("/api/admin/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["total_facilities"] >= 2
    assert data["total_voluntary_donors"] >= 1
    assert data["total_active_camps"] >= 1
    assert data["total_organ_pledges"] >= 1

# 9. Signed Token & Real Workflow Validation
def test_signed_token_validation_and_invalid_otp_rejected():
    # Invalid bearer token must be rejected with 401
    me_bad = client.get("/api/auth/me", headers={"Authorization": "Bearer forged.token.sig"})
    assert me_bad.status_code == 401

    # Valid login returns signed JWT-format token accepted by /api/auth/me
    login_res = client.post("/api/auth/login", json={
        "email": "donor@lifelink.org",
        "password": "newdonorpassword123"
    })
    assert login_res.status_code == 200
    token = login_res.json()["token"]
    me_ok = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_ok.status_code == 200
    assert me_ok.json()["email"] == "donor@lifelink.org"

    # Hardcoded fallback OTP '123456' must not work without matching issued OTP
    bad_reset = client.post("/api/auth/reset-password", json={
        "email": "donor@lifelink.org",
        "otp_code": "123456",
        "new_password": "anotherpassword123"
    })
    assert bad_reset.status_code == 400

def test_create_and_list_donor_sos_alert():
    res = client.post("/api/donors/alerts", json={
        "blood_group": "AB-",
        "component": "RBC",
        "urgency": "Critical",
        "units_needed": 3,
        "facility_id": 1,
        "message": "Urgent AB- trauma surgery callout"
    })
    assert res.status_code == 201
    alert_id = res.json()["alert"]["id"]

    alerts_res = client.get("/api/donors/alerts?blood_group=AB-")
    assert alerts_res.status_code == 200
    assert any(a["id"] == alert_id for a in alerts_res.json())
