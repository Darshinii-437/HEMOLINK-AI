from datetime import date, datetime, timezone, timedelta
from sqlalchemy.orm import Session
from backend.database.database import SessionLocal, init_db, reset_db
from backend.models.facility import Facility
from backend.models.inventory import Inventory
from backend.models.emergency_request import EmergencyRequest
from backend.models.status_history import RequestStatusHistory
from backend.models.inventory_transaction import InventoryTransaction
from backend.models.user import User
from backend.models.donor import DonorProfile
from backend.models.donation import DonationAppointment, DonationHistory
from backend.models.camp import DonationCamp, CampRegistration
from backend.models.organ import OrganPledge, OrganCoordination, OrganTransport
from backend.models.alert import DonorEmergencyAlert, DonorAlertResponse
from backend.routes.auth import hash_password

DEMO_FACILITIES = [
    {
        "id": 1,
        "name": "Metro General Hospital",
        "facility_type": "hospital",
        "address": "450 Medical Center Blvd",
        "city": "Metro City",
        "state": "State Central",
        "contact_phone": "+1-555-0111",
        "contact_email": "emergency@metrogeneral.org",
        "latitude": 40.7128,
        "longitude": -74.0060,
        "is_verified": True,
        "is_demo": True
    },
    {
        "id": 2,
        "name": "St. Jude Trauma Care & Surgical Center",
        "facility_type": "hospital",
        "address": "88 Emergency Drive",
        "city": "Metro City",
        "state": "State Central",
        "contact_phone": "+1-555-0122",
        "contact_email": "trauma@stjudemed.org",
        "latitude": 40.7306,
        "longitude": -73.9866,
        "is_verified": True,
        "is_demo": True
    },
    {
        "id": 3,
        "name": "Apex Heart & Specialty Institute",
        "facility_type": "hospital",
        "address": "1200 Healthcare Parkway",
        "city": "North Suburb",
        "state": "State Central",
        "contact_phone": "+1-555-0133",
        "contact_email": "coordination@apexhealth.org",
        "latitude": 40.7589,
        "longitude": -73.9851,
        "is_verified": True,
        "is_demo": True
    },
    {
        "id": 4,
        "name": "Central Red Cross Blood Bank",
        "facility_type": "blood_bank",
        "address": "15 Red Cross Way",
        "city": "Metro City",
        "state": "State Central",
        "contact_phone": "+1-555-0144",
        "contact_email": "dispatch@centralbloodbank.org",
        "latitude": 40.7282,
        "longitude": -73.9942,
        "is_verified": True,
        "is_demo": True
    },
    {
        "id": 5,
        "name": "LifeSource Regional Blood Center",
        "facility_type": "blood_bank",
        "address": "330 Donor Ave",
        "city": "South Metro",
        "state": "State Central",
        "contact_phone": "+1-555-0155",
        "contact_email": "operations@lifesourcebank.org",
        "latitude": 40.6782,
        "longitude": -73.9442,
        "is_verified": True,
        "is_demo": True
    },
    {
        "id": 6,
        "name": "Suburban Community Blood Depot",
        "facility_type": "blood_bank",
        "address": "90 Pine Valley Rd",
        "city": "Valleyview",
        "state": "State Central",
        "contact_phone": "+1-555-0166",
        "contact_email": "stock@suburbanblood.org",
        "latitude": 40.8116,
        "longitude": -73.9465,
        "is_verified": False, # Unverified facility for testing filters
        "is_demo": True
    }
]

def seed_database(db: Session = None):
    close_at_end = False
    if db is None:
        db = SessionLocal()
        close_at_end = True

    try:
        # Check if facilities already seeded
        if db.query(Facility).count() > 0:
            print("Facilities already contain data. Checking Dhachaa module tables...")
            seed_dhachaa_data(db)
            return

        print("Seeding demo facilities...")
        for fac_data in DEMO_FACILITIES:
            fac = Facility(**fac_data)
            db.add(fac)
        db.commit()

        print("Seeding inventory across hospitals and blood banks...")
        today = date.today()

        inventory_templates = [
            # Central Red Cross Blood Bank (id: 4) - Rich stock
            {"facility_id": 4, "blood_group": "O-", "component": "RBC", "available": 14, "reserved": 2, "days": 21, "batch": "CRB-2401-O-", "status": "verified"},
            {"facility_id": 4, "blood_group": "O+", "component": "RBC", "available": 35, "reserved": 5, "days": 28, "batch": "CRB-2402-O+", "status": "verified"},
            {"facility_id": 4, "blood_group": "A+", "component": "RBC", "available": 24, "reserved": 3, "days": 18, "batch": "CRB-2403-A+", "status": "verified"},
            {"facility_id": 4, "blood_group": "A-", "component": "RBC", "available": 8, "reserved": 0, "days": 15, "batch": "CRB-2404-A-", "status": "verified"},
            {"facility_id": 4, "blood_group": "B+", "component": "RBC", "available": 19, "reserved": 2, "days": 25, "batch": "CRB-2405-B+", "status": "verified"},
            {"facility_id": 4, "blood_group": "B-", "component": "RBC", "available": 4, "reserved": 1, "days": 5, "batch": "CRB-2406-B-", "status": "verified"}, # Near expiry
            {"facility_id": 4, "blood_group": "AB+", "component": "RBC", "available": 12, "reserved": 0, "days": 30, "batch": "CRB-2407-AB+", "status": "verified"},
            {"facility_id": 4, "blood_group": "AB-", "component": "RBC", "available": 3, "reserved": 0, "days": 12, "batch": "CRB-2408-AB-", "status": "verified"},
            {"facility_id": 4, "blood_group": "O+", "component": "Platelets", "available": 9, "reserved": 1, "days": 4, "batch": "CRB-2409-PLT", "status": "verified"}, # Near expiry platelets
            {"facility_id": 4, "blood_group": "AB+", "component": "Plasma", "available": 18, "reserved": 0, "days": 180, "batch": "CRB-2410-PLS", "status": "verified"},

            # LifeSource Regional Blood Center (id: 5)
            {"facility_id": 5, "blood_group": "O-", "component": "RBC", "available": 9, "reserved": 1, "days": 14, "batch": "LSB-9901-O-", "status": "verified"},
            {"facility_id": 5, "blood_group": "O+", "component": "RBC", "available": 28, "reserved": 4, "days": 22, "batch": "LSB-9902-O+", "status": "verified"},
            {"facility_id": 5, "blood_group": "A+", "component": "RBC", "available": 15, "reserved": 0, "days": 20, "batch": "LSB-9903-A+", "status": "verified"},
            {"facility_id": 5, "blood_group": "B+", "component": "RBC", "available": 11, "reserved": 0, "days": 19, "batch": "LSB-9904-B+", "status": "verified"},
            {"facility_id": 5, "blood_group": "AB-", "component": "RBC", "available": 2, "reserved": 0, "days": 6, "batch": "LSB-9905-AB-", "status": "verified"}, # Near expiry
            {"facility_id": 5, "blood_group": "O-", "component": "Whole Blood", "available": 6, "reserved": 0, "days": 16, "batch": "LSB-9906-WB", "status": "verified"},

            # Metro General Hospital (id: 1) - Hospital on-site emergency blood bank
            {"facility_id": 1, "blood_group": "O-", "component": "RBC", "available": 3, "reserved": 2, "days": 8, "batch": "MGH-101-O-", "status": "verified"}, # Critically low
            {"facility_id": 1, "blood_group": "O+", "component": "RBC", "available": 12, "reserved": 1, "days": 17, "batch": "MGH-102-O+", "status": "verified"},
            {"facility_id": 1, "blood_group": "A+", "component": "RBC", "available": 7, "reserved": 0, "days": 11, "batch": "MGH-103-A+", "status": "verified"},
            {"facility_id": 1, "blood_group": "B+", "component": "RBC", "available": 5, "reserved": 0, "days": 14, "batch": "MGH-104-B+", "status": "verified"},
            {"facility_id": 1, "blood_group": "AB+", "component": "RBC", "available": 4, "reserved": 0, "days": 24, "batch": "MGH-105-AB+", "status": "verified"},
            {"facility_id": 1, "blood_group": "A-", "component": "RBC", "available": 1, "reserved": 0, "days": -2, "batch": "MGH-106-EXP", "status": "verified"}, # EXPIRED unit for test

            # St. Jude Trauma Care (id: 2)
            {"facility_id": 2, "blood_group": "O-", "component": "RBC", "available": 5, "reserved": 1, "days": 12, "batch": "STJ-201-O-", "status": "verified"},
            {"facility_id": 2, "blood_group": "O+", "component": "RBC", "available": 16, "reserved": 2, "days": 19, "batch": "STJ-202-O+", "status": "verified"},
            {"facility_id": 2, "blood_group": "A+", "component": "RBC", "available": 8, "reserved": 1, "days": 10, "batch": "STJ-203-A+", "status": "verified"},
            {"facility_id": 2, "blood_group": "B+", "component": "RBC", "available": 6, "reserved": 0, "days": 2, "batch": "STJ-204-B+", "status": "verified"}, # Critical near-expiry (<3d)

            # Suburban Community Blood Depot (id: 6) - Unverified stock
            {"facility_id": 6, "blood_group": "O-", "component": "RBC", "available": 10, "reserved": 0, "days": 25, "batch": "SCB-601-UNV", "status": "unverified"}
        ]

        for item in inventory_templates:
            exp_date = today + timedelta(days=item["days"])
            inv = Inventory(
                facility_id=item["facility_id"],
                blood_group=item["blood_group"],
                component=item["component"],
                available_units=item["available"],
                reserved_units=item["reserved"],
                expiry_date=exp_date,
                batch_number=item["batch"],
                verification_status=item["status"],
                is_demo=True
            )
            db.add(inv)
            db.flush()

            tx = InventoryTransaction(
                inventory_id=inv.id,
                transaction_type="add",
                units=item["available"],
                reason="Initial seed demo inventory",
                performed_by="System Seeder"
            )
            db.add(tx)

        db.commit()

        print("Seeding emergency blood requests...")
        demo_requests = [
            {
                "request_code": "LL-1001",
                "requesting_facility_id": 1, # Metro General
                "patient_id_anon": "PT-TRAUMA-91",
                "blood_group": "O-",
                "component": "RBC",
                "units_required": 4,
                "units_fulfilled": 0,
                "urgency": "Critical",
                "status": "Potential Source Found",
                "required_by": datetime.now(timezone.utc) + timedelta(hours=3),
                "contact_name": "Dr. Sarah Chen, Chief of Trauma Surgery",
                "contact_phone": "+1-555-0111 ext 4",
                "notes": "Emergency thoracotomy in OR-3. Immediate O- negative RBC units requested.",
                "matched_facility_id": 4, # Central Red Cross
                "is_demo": True
            },
            {
                "request_code": "LL-1002",
                "requesting_facility_id": 2, # St. Jude
                "patient_id_anon": "PT-ONCO-44",
                "blood_group": "A+",
                "component": "Platelets",
                "units_required": 2,
                "units_fulfilled": 0,
                "urgency": "Urgent",
                "status": "Awaiting Hospital Confirmation",
                "required_by": datetime.now(timezone.utc) + timedelta(hours=6),
                "contact_name": "Nurse Supervisor James Ward",
                "contact_phone": "+1-555-0122 ext 2",
                "notes": "Severe thrombocytopenia patient undergoing urgent bedside procedure.",
                "matched_facility_id": 4,
                "is_demo": True
            },
            {
                "request_code": "LL-1003",
                "requesting_facility_id": 3, # Apex Heart
                "patient_id_anon": "PT-CARD-12",
                "blood_group": "B+",
                "component": "RBC",
                "units_required": 3,
                "units_fulfilled": 3,
                "urgency": "Routine",
                "status": "Fulfilled",
                "required_by": datetime.now(timezone.utc) - timedelta(hours=12),
                "contact_name": "Dr. Aris Thorne",
                "contact_phone": "+1-555-0133 ext 1",
                "notes": "Scheduled elective coronary artery bypass graft. Units received and transfused.",
                "matched_facility_id": 5, # LifeSource
                "is_demo": True
            },
            {
                "request_code": "LL-1004",
                "requesting_facility_id": 1, # Metro General
                "patient_id_anon": "PT-PED-08",
                "blood_group": "AB-",
                "component": "RBC",
                "units_required": 2,
                "units_fulfilled": 0,
                "urgency": "Critical",
                "status": "Searching",
                "required_by": datetime.now(timezone.utc) + timedelta(hours=4),
                "contact_name": "Emergency Coordinator Elena Vance",
                "contact_phone": "+1-555-0111 ext 8",
                "notes": "Pediatric urgent transfusion. Searching regional blood banks for compatible units.",
                "matched_facility_id": None,
                "is_demo": True
            }
        ]

        for req_data in demo_requests:
            req = EmergencyRequest(**req_data)
            db.add(req)
            db.flush()

            # Add status history
            hist1 = RequestStatusHistory(
                request_id=req.id,
                previous_status=None,
                new_status="Submitted",
                updated_by="System (Creation)",
                notes="Initial emergency blood coordination request filed.",
                timestamp=datetime.now(timezone.utc) - timedelta(hours=5)
            )
            db.add(hist1)

            if req.status != "Submitted":
                hist2 = RequestStatusHistory(
                    request_id=req.id,
                    previous_status="Submitted",
                    new_status=req.status,
                    updated_by="Emergency Dispatcher",
                    notes=f"Lifecycle transitioned to {req.status}.",
                    timestamp=datetime.now(timezone.utc) - timedelta(hours=1)
                )
                db.add(hist2)

        seed_dhachaa_data(db)
        print("Demo data successfully seeded!")

    finally:
        if close_at_end:
            db.close()

def seed_dhachaa_data(db: Session):
    """Seed baseline demonstration accounts, camps, organ cases, and alerts for Dhachaa modules."""
    today = date.today()

    if db.query(User).count() == 0:
        print("Seeding Dhachaa demo users...")
        # 1. Primary demo donor
        user_donor = User(
            id=1,
            email="donor@lifelink.org",
            password_hash=hash_password("donor123"),
            full_name="Karthik Subramanian",
            phone="+91-98401-23456",
            role="donor",
            blood_group="O+",
            city="Metro City",
            state="State Central",
            is_verified=True,
            is_demo=True
        )
        # 2. Secondary donor (rare blood group)
        user_donor2 = User(
            id=2,
            email="ananya.donor@lifelink.org",
            password_hash=hash_password("donor123"),
            full_name="Ananya Iyer",
            phone="+91-98402-34567",
            role="donor",
            blood_group="A-",
            city="Metro City",
            state="State Central",
            is_verified=True,
            is_demo=True
        )
        # 3. Hospital coordinator
        user_hosp = User(
            id=3,
            email="hospital@metrogeneral.org",
            password_hash=hash_password("hospital123"),
            full_name="Dr. Sarah Chen",
            phone="+1-555-0111",
            role="hospital",
            blood_group="B+",
            city="Metro City",
            state="State Central",
            is_verified=True,
            is_demo=True
        )
        # 4. Admin
        user_admin = User(
            id=4,
            email="admin@lifelink.org",
            password_hash=hash_password("admin123"),
            full_name="Prof. Dhachaa (Director)",
            phone="+91-98400-00001",
            role="admin",
            blood_group="O-",
            city="Metro City",
            state="State Central",
            is_verified=True,
            is_demo=True
        )
        db.add_all([user_donor, user_donor2, user_hosp, user_admin])
        db.commit()

        # Seed Donor Profiles
        dp1 = DonorProfile(
            user_id=user_donor.id,
            blood_group="O+",
            date_of_birth=date(1996, 5, 14),
            gender="Male",
            weight_kg=68.5,
            last_donation_date=today - timedelta(days=95), # Eligible!
            is_available=True,
            preferred_radius_km=25,
            notify_email=True,
            notify_sms=True,
            notify_emergency=True,
            address="42 Green Glen Apartments, Outer Ring Rd",
            city="Metro City",
            state="State Central",
            emergency_contact_name="Lakshmi Subramanian",
            emergency_contact_phone="+91-98401-99999",
            total_donations=3,
            volunteer_network_joined=True
        )
        dp2 = DonorProfile(
            user_id=user_donor2.id,
            blood_group="A-",
            date_of_birth=date(1999, 11, 22),
            gender="Female",
            weight_kg=54.0,
            last_donation_date=today - timedelta(days=40), # Cooldown active
            is_available=True,
            preferred_radius_km=15,
            notify_email=True,
            notify_sms=True,
            notify_emergency=True,
            address="15 Lake View Road, Anna Nagar",
            city="Metro City",
            state="State Central",
            emergency_contact_name="Sanjay Iyer",
            emergency_contact_phone="+91-98402-88888",
            total_donations=2,
            volunteer_network_joined=True
        )
        db.add_all([dp1, dp2])
        db.commit()

        # Seed Donation Histories for Karthik
        hist1 = DonationHistory(
            donor_id=user_donor.id,
            facility_id=4,
            facility_name="Central Red Cross Blood Bank",
            donation_date=today - timedelta(days=95),
            component="Whole Blood",
            units_donated=1,
            certificate_code="CERT-2026-KR01",
            hemoglobin_g_dl="14.5"
        )
        hist2 = DonationHistory(
            donor_id=user_donor.id,
            facility_id=5,
            facility_name="LifeSource Regional Blood Center",
            donation_date=today - timedelta(days=210),
            component="Whole Blood",
            units_donated=1,
            certificate_code="CERT-2025-KR02",
            hemoglobin_g_dl="14.2"
        )
        hist3 = DonationHistory(
            donor_id=user_donor.id,
            facility_id=1,
            facility_name="Metro General Hospital",
            donation_date=today - timedelta(days=330),
            component="RBC",
            units_donated=1,
            certificate_code="CERT-2025-KR03",
            hemoglobin_g_dl="13.9"
        )
        db.add_all([hist1, hist2, hist3])

        # Seed an upcoming Appointment
        appt = DonationAppointment(
            donor_id=user_donor.id,
            facility_id=1,
            appointment_date=today + timedelta(days=5),
            time_slot="10:00 - 11:00 AM",
            component="Whole Blood",
            status="Scheduled",
            notes="Periodic regular donation. Donor reported healthy and eligible."
        )
        db.add(appt)
        db.commit()

    if db.query(DonationCamp).count() == 0:
        print("Seeding blood donation camps...")
        camp1 = DonationCamp(
            title="Metro Red Cross Mega Community Blood Drive",
            organizer_name="Indian Red Cross Society & Metro City Youth Forum",
            venue_address="Community Auditorium, 12 Gandhi Road",
            city="Metro City",
            state="State Central",
            start_date=today + timedelta(days=2),
            end_date=today + timedelta(days=3),
            time_schedule="09:00 AM - 05:00 PM",
            contact_phone="+1-555-0144",
            contact_email="camps@centralbloodbank.org",
            target_units=150,
            registered_count=42,
            latitude=40.7282,
            longitude=-73.9942,
            is_active=True,
            description="Annual city-wide voluntary blood donation drive organized in association with Central Red Cross. Walk-ins and pre-booked donors welcome."
        )
        camp2 = DonationCamp(
            title="Apex Healthcare Tech-Park Blood Donation Camp",
            organizer_name="Rotary Club Metro Central & Apex Heart Institute",
            venue_address="Tech Park Pavilion, Block B Ground Floor",
            city="North Suburb",
            state="State Central",
            start_date=today + timedelta(days=7),
            end_date=today + timedelta(days=7),
            time_schedule="10:00 AM - 04:00 PM",
            contact_phone="+1-555-0133",
            contact_email="csr@apexhealth.org",
            target_units=80,
            registered_count=28,
            latitude=40.7589,
            longitude=-73.9851,
            is_active=True,
            description="Corporate donor drive dedicated to cardiac surgery emergency buffer stocks."
        )
        camp3 = DonationCamp(
            title="St. Jude Trauma Care University Campus Blood Camp",
            organizer_name="St. Jude Trauma Care & State Medical College",
            venue_address="Medical College Sports Complex, Emergency Drive",
            city="Metro City",
            state="State Central",
            start_date=today + timedelta(days=14),
            end_date=today + timedelta(days=15),
            time_schedule="08:30 AM - 05:30 PM",
            contact_phone="+1-555-0122",
            contact_email="campusblood@stjudemed.org",
            target_units=200,
            registered_count=65,
            latitude=40.7306,
            longitude=-73.9866,
            is_active=True,
            description="Student and faculty donor drive focusing on rare blood groups (O-, A-, B-) and Platelets."
        )
        db.add_all([camp1, camp2, camp3])
        db.commit()

    if db.query(OrganPledge).count() == 0:
        print("Seeding demo organ pledges...")
        p1 = OrganPledge(
            full_name="Karthik Subramanian",
            email="donor@lifelink.org",
            phone="+91-98401-23456",
            date_of_birth="1996-05-14",
            blood_group="O+",
            organs_pledged="Kidneys, Liver, Heart, Corneas",
            city="Metro City",
            state="State Central",
            emergency_contact_name="Lakshmi Subramanian",
            emergency_contact_phone="+91-98401-99999",
            pledge_code="NOTTO-PLG-49102",
            verified_with_notto=True
        )
        p2 = OrganPledge(
            full_name="Dr. Ramesh Kumar",
            email="ramesh.k@med.org",
            phone="+91-98403-11223",
            date_of_birth="1982-08-19",
            blood_group="B+",
            organs_pledged="All Organs & Tissues",
            city="Metro City",
            state="State Central",
            emergency_contact_name="Priya Ramesh",
            emergency_contact_phone="+91-98403-22334",
            pledge_code="NOTTO-PLG-77291",
            verified_with_notto=True
        )
        db.add_all([p1, p2])
        db.commit()

    if db.query(OrganCoordination).count() == 0:
        print("Seeding active organ coordination & green corridor transport...")
        coord = OrganCoordination(
            case_code="ORG-HRT-8801",
            organ_type="Heart",
            donor_blood_group="O-",
            recipient_blood_group="O-",
            retrieval_hospital_id=1, # Metro General
            destination_hospital_id=3, # Apex Heart Institute
            urgency="Critical",
            status="In Transit",
            retrieval_time=datetime.now(timezone.utc) - timedelta(minutes=45),
            max_ischemia_hours=4.0,
            coordinator_name="Dr. V. Ramanathan, State NOTTO Officer",
            coordinator_phone="+1-555-0188",
            notes="Donor family consented. Rapid surgical retrieval completed. Police Green Corridor activated across 14.2 km corridor."
        )
        db.add(coord)
        db.flush()

        trans = OrganTransport(
            coordination_id=coord.id,
            tracking_code="TRK-GRN-9921",
            transport_mode="Green Corridor Road Express",
            current_stage="In Transit",
            origin_facility_name="Metro General Hospital",
            destination_facility_name="Apex Heart & Specialty Institute",
            distance_km=14.2,
            eta_minutes=16,
            cold_chain_temp_celsius=4.1,
            vehicle_registration="MED-GREEN-CORR-01",
            driver_pilot_contact="+1-555-0199",
            police_corridor_cleared=True,
            departure_time=datetime.now(timezone.utc) - timedelta(minutes=18),
            status_notes="Transit escort through City Flyover Corridor. 6 of 8 arterial junctions cleared without traffic stop."
        )
        db.add(trans)
        db.commit()

    if db.query(DonorEmergencyAlert).count() == 0:
        print("Seeding donor emergency alerts...")
        al1 = DonorEmergencyAlert(
            request_code="LL-1001",
            blood_group="O-",
            component="RBC",
            urgency="Critical",
            units_needed=4,
            facility_name="Metro General Hospital",
            facility_city="Metro City",
            distance_km=2.8,
            message="EMERGENCY ALERT: Immediate O- Negative RBC required for trauma laparotomy surgery at Metro General Hospital OR-3.",
            is_active=True,
            created_at=datetime.now(timezone.utc) - timedelta(minutes=30),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=4)
        )
        al2 = DonorEmergencyAlert(
            request_code="LL-1002",
            blood_group="A+",
            component="Platelets",
            urgency="Urgent",
            units_needed=2,
            facility_name="St. Jude Trauma Care & Surgical Center",
            facility_city="Metro City",
            distance_km=4.5,
            message="URGENT REQUISITION: A+ Platelet units needed for oncology bedside procedure at St. Jude Trauma Care.",
            is_active=True,
            created_at=datetime.now(timezone.utc) - timedelta(hours=1),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=5)
        )
        al3 = DonorEmergencyAlert(
            request_code="LL-1004",
            blood_group="AB-",
            component="RBC",
            urgency="Critical",
            units_needed=2,
            facility_name="Metro General Hospital",
            facility_city="Metro City",
            distance_km=2.8,
            message="CRITICAL CALLOUT: Pediatric urgent transfusion requires compatible AB- or O- RBC donor at Metro General.",
            is_active=True,
            created_at=datetime.now(timezone.utc) - timedelta(minutes=15),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=3)
        )
        db.add_all([al1, al2, al3])
        db.commit()

if __name__ == "__main__":
    init_db()
    seed_database()
