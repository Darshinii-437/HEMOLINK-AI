from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database.database import Base

class OrganPledge(Base):
    __tablename__ = "organ_pledges"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=False)
    date_of_birth = Column(String(20), nullable=True)
    blood_group = Column(String(10), nullable=False)
    organs_pledged = Column(String(255), nullable=False) # e.g. "Kidneys, Liver, Heart, Corneas"
    address = Column(String(255), nullable=True)
    city = Column(String(60), nullable=False, default="Metro City")
    state = Column(String(60), nullable=False, default="State Central")
    emergency_contact_name = Column(String(100), nullable=False)
    emergency_contact_phone = Column(String(30), nullable=False)
    pledge_code = Column(String(50), unique=True, nullable=False)
    verified_with_notto = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "phone": self.phone,
            "date_of_birth": self.date_of_birth,
            "blood_group": self.blood_group,
            "organs_pledged": self.organs_pledged,
            "city": self.city,
            "state": self.state,
            "emergency_contact_name": self.emergency_contact_name,
            "emergency_contact_phone": self.emergency_contact_phone,
            "pledge_code": self.pledge_code,
            "verified_with_notto": self.verified_with_notto,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

class OrganCoordination(Base):
    __tablename__ = "organ_coordinations"

    id = Column(Integer, primary_key=True, index=True)
    case_code = Column(String(50), unique=True, index=True, nullable=False) # e.g. "ORG-2026-HRT"
    organ_type = Column(String(50), nullable=False) # Heart, Liver, Kidney, Lung, Pancreas
    donor_blood_group = Column(String(10), nullable=False)
    recipient_blood_group = Column(String(10), nullable=False)
    retrieval_hospital_id = Column(Integer, ForeignKey("facilities.id"), nullable=False)
    destination_hospital_id = Column(Integer, ForeignKey("facilities.id"), nullable=False)
    urgency = Column(String(20), default="Critical", nullable=False)
    status = Column(String(40), default="Retrieval Scheduled", nullable=False)
    # Statuses: Identified, Consented, Retrieval Scheduled, In Transit, Arrived, Transplant Underway, Completed
    retrieval_time = Column(DateTime, nullable=True)
    max_ischemia_hours = Column(Float, default=4.0, nullable=False)
    coordinator_name = Column(String(100), default="Dr. V. Ramanathan, State NOTTO Officer", nullable=False)
    coordinator_phone = Column(String(30), default="+1-555-0188", nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    retrieval_hospital = relationship("Facility", foreign_keys=[retrieval_hospital_id])
    destination_hospital = relationship("Facility", foreign_keys=[destination_hospital_id])
    transports = relationship("OrganTransport", back_populates="coordination", cascade="all, delete-orphan")

    def to_dict(self):
        retrieval_name = self.retrieval_hospital.name if self.retrieval_hospital else "Source Hospital"
        dest_name = self.destination_hospital.name if self.destination_hospital else "Destination Hospital"
        return {
            "id": self.id,
            "case_code": self.case_code,
            "organ_type": self.organ_type,
            "donor_blood_group": self.donor_blood_group,
            "recipient_blood_group": self.recipient_blood_group,
            "retrieval_hospital_id": self.retrieval_hospital_id,
            "retrieval_hospital_name": retrieval_name,
            "retrieval_facility_name": retrieval_name,
            "destination_hospital_id": self.destination_hospital_id,
            "destination_hospital_name": dest_name,
            "destination_facility_name": dest_name,
            "urgency": self.urgency,
            "status": self.status,
            "retrieval_time": self.retrieval_time.isoformat() if self.retrieval_time else None,
            "max_ischemia_hours": self.max_ischemia_hours,
            "ischemia_limit_hours": self.max_ischemia_hours,
            "coordinator_name": self.coordinator_name,
            "coordinator_phone": self.coordinator_phone,
            "notes": self.notes,
            "clinical_summary": self.notes or "Apnea test confirmed. Crossmatch compatible.",
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "transports": [t.to_dict() for t in self.transports] if self.transports else []
        }

class OrganTransport(Base):
    __tablename__ = "organ_transports"

    id = Column(Integer, primary_key=True, index=True)
    coordination_id = Column(Integer, ForeignKey("organ_coordinations.id"), nullable=False)
    tracking_code = Column(String(50), unique=True, index=True, nullable=False)
    transport_mode = Column(String(50), default="Green Corridor Road Express", nullable=False)
    current_stage = Column(String(50), default="Green Corridor Activated", nullable=False)
    # Stages: Dispatch Prepared, Green Corridor Activated, In Transit, Airport Transfer, Destination Arrival, Surgical Handoff
    origin_facility_name = Column(String(120), nullable=False)
    destination_facility_name = Column(String(120), nullable=False)
    distance_km = Column(Float, default=18.5, nullable=False)
    eta_minutes = Column(Integer, default=24, nullable=False)
    cold_chain_temp_celsius = Column(Float, default=4.0, nullable=False)
    vehicle_registration = Column(String(50), default="MED-EMERG-AMB-09", nullable=False)
    driver_pilot_contact = Column(String(50), default="+1-555-0199", nullable=False)
    police_corridor_cleared = Column(Boolean, default=True)
    departure_time = Column(DateTime, nullable=True)
    arrival_time = Column(DateTime, nullable=True)
    status_notes = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    coordination = relationship("OrganCoordination", back_populates="transports")

    def to_dict(self):
        coord_organ = self.coordination.organ_type if self.coordination else "HEART"
        coord_code = self.coordination.case_code if self.coordination else "ORG-CASE"
        coord_ischemia = self.coordination.max_ischemia_hours if self.coordination else 4.0
        return {
            "id": self.id,
            "coordination_id": self.coordination_id,
            "tracking_code": self.tracking_code,
            "tracking_number": self.tracking_code,
            "transport_mode": self.transport_mode,
            "current_stage": self.current_stage,
            "origin_facility_name": self.origin_facility_name,
            "origin_hospital": self.origin_facility_name,
            "destination_facility_name": self.destination_facility_name,
            "destination_hospital": self.destination_facility_name,
            "distance_km": self.distance_km,
            "eta_minutes": self.eta_minutes,
            "estimated_transit_minutes": self.eta_minutes,
            "cold_chain_temp_celsius": self.cold_chain_temp_celsius,
            "vehicle_registration": self.vehicle_registration,
            "police_escort_unit": f"{self.vehicle_registration} (Pilot Unit)",
            "driver_pilot_contact": self.driver_pilot_contact,
            "police_corridor_cleared": self.police_corridor_cleared,
            "organ_type": coord_organ,
            "case_code": coord_code,
            "ischemia_limit_hours": coord_ischemia,
            "departure_time": self.departure_time.isoformat() if self.departure_time else None,
            "arrival_time": self.arrival_time.isoformat() if self.arrival_time else None,
            "status_notes": self.status_notes,
            "notes": self.status_notes,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }
