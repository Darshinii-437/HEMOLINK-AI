import random
from datetime import datetime, timezone, date
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import desc
from fastapi import HTTPException, status

from backend.models.emergency_request import EmergencyRequest
from backend.models.status_history import RequestStatusHistory
from backend.models.inventory import Inventory
from backend.models.facility import Facility
from backend.schemas.emergency import (
    EmergencyRequestCreate, EmergencyRequestStatusUpdate,
    EmergencySimulationRequest
)
from backend.services.compatibility_service import get_compatible_rbc_donors, check_blood_compatibility
from backend.ai.source_recommendation import recommend_sources
from backend.schemas.ai import SourceRecommendationRequest
from backend.schemas.inventory import StockOperation
from backend.services.inventory_service import InventoryService

class EmergencyService:

    @staticmethod
    def generate_request_code(db: Session) -> str:
        last_req = db.query(EmergencyRequest).order_by(desc(EmergencyRequest.id)).first()
        next_num = 1001 if not last_req else last_req.id + 1001
        return f"LL-{next_num}"

    @staticmethod
    def create_request(db: Session, data: EmergencyRequestCreate) -> Dict[str, Any]:
        # Validate facility if provided
        fac_id = data.requesting_facility_id
        if fac_id:
            fac = db.query(Facility).filter(Facility.id == fac_id).first()
            if not fac:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Requesting facility with ID {fac_id} not found."
                )

        request_code = EmergencyService.generate_request_code(db)
        initial_status = "Verification Pending" if data.urgency == "Critical" else "Submitted"

        req = EmergencyRequest(
            request_code=request_code,
            requesting_facility_id=fac_id,
            patient_id_anon=data.patient_id_anon,
            blood_group=data.blood_group,
            component=data.component,
            units_required=data.units_required,
            units_fulfilled=0,
            urgency=data.urgency,
            status=initial_status,
            required_by=data.required_by,
            contact_name=data.contact_name or "Emergency Coordinator",
            contact_phone=data.contact_phone or "555-0100",
            notes=data.notes,
            is_demo=True
        )
        db.add(req)
        db.flush()

        # Add initial status history log
        history = RequestStatusHistory(
            request_id=req.id,
            previous_status=None,
            new_status=initial_status,
            updated_by="System (Creation)",
            notes=f"Emergency blood request initiated for {req.units_required} units of {req.blood_group} {req.component} ({req.urgency} urgency)."
        )
        db.add(history)

        # Count potential matching sources right away
        today = date.today()
        compatible_groups = [data.blood_group]
        if data.component == "RBC":
            compatible_groups = get_compatible_rbc_donors(data.blood_group)

        potential_sources_count = db.query(Inventory).filter(
            Inventory.blood_group.in_(compatible_groups),
            Inventory.component == data.component,
            Inventory.available_units > 0,
            Inventory.expiry_date >= today,
            Inventory.verification_status == "verified",
            Inventory.facility_id != fac_id if fac_id else True
        ).count()

        if potential_sources_count > 0 and initial_status == "Submitted":
            req.status = "Potential Source Found"
            history2 = RequestStatusHistory(
                request_id=req.id,
                previous_status="Submitted",
                new_status="Potential Source Found",
                updated_by="System (Matcher)",
                notes=f"Identified {potential_sources_count} potential source facility inventory record(s) matching request criteria."
            )
            db.add(history2)

        db.commit()
        db.refresh(req)

        return {
            "request_id": req.request_code,
            "id": req.id,
            "status": req.status,
            "message": "Emergency blood request registered successfully.",
            "blood_group": req.blood_group,
            "component": req.component,
            "units_required": req.units_required,
            "urgency": req.urgency,
            "potential_sources_found": potential_sources_count
        }

    @staticmethod
    def get_by_code_or_id(db: Session, identifier: str) -> EmergencyRequest:
        if identifier.isdigit():
            req = db.query(EmergencyRequest).filter(EmergencyRequest.id == int(identifier)).first()
        else:
            req = db.query(EmergencyRequest).filter(EmergencyRequest.request_code == identifier.strip().upper()).first()

        if not req:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Emergency request '{identifier}' not found."
            )
        return req

    @staticmethod
    def list_requests(
        db: Session,
        facility_id: Optional[int] = None,
        urgency: Optional[str] = None,
        status_filter: Optional[str] = None,
        blood_group: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[EmergencyRequest]:
        query = db.query(EmergencyRequest)

        if facility_id is not None:
            query = query.filter(EmergencyRequest.requesting_facility_id == facility_id)
        if urgency is not None:
            query = query.filter(EmergencyRequest.urgency == urgency.capitalize())
        if status_filter is not None:
            query = query.filter(EmergencyRequest.status == status_filter)
        if blood_group is not None:
            query = query.filter(EmergencyRequest.blood_group == blood_group.strip().upper())

        return query.order_by(desc(EmergencyRequest.created_at)).offset(skip).limit(limit).all()

    @staticmethod
    def update_request_status(
        db: Session,
        identifier: str,
        update_data: EmergencyRequestStatusUpdate
    ) -> EmergencyRequest:
        req = EmergencyService.get_by_code_or_id(db, identifier)

        prev_status = req.status
        new_status = update_data.new_status

        if prev_status == new_status and update_data.matched_facility_id is None:
            return req

        req.status = new_status
        req.updated_at = datetime.now(timezone.utc)

        if update_data.matched_facility_id is not None:
            req.matched_facility_id = update_data.matched_facility_id
        if update_data.units_fulfilled is not None:
            req.units_fulfilled = update_data.units_fulfilled
        elif new_status == "Fulfilled" and req.units_fulfilled == 0:
            req.units_fulfilled = req.units_required

        history = RequestStatusHistory(
            request_id=req.id,
            previous_status=prev_status,
            new_status=new_status,
            updated_by=update_data.updated_by or "Staff",
            notes=update_data.notes or f"Status changed from {prev_status} to {new_status}."
        )
        db.add(history)
        db.commit()
        db.refresh(req)
        return req

    @staticmethod
    def run_emergency_simulation(
        db: Session,
        sim_data: EmergencySimulationRequest
    ) -> Dict[str, Any]:
        hospital_id = sim_data.hospital_id or 1
        hospital = db.query(Facility).filter(Facility.id == hospital_id).first()
        if not hospital:
            hospital = db.query(Facility).filter(Facility.facility_type == "hospital").first()
            hospital_id = hospital.id if hospital else 1

        # 1. Compatibility analysis
        compat_result = check_blood_compatibility(
            recipient_group=sim_data.blood_group,
            donor_group=sim_data.blood_group,
            component=sim_data.component
        )
        compatible_groups = (
            get_compatible_rbc_donors(sim_data.blood_group)
            if sim_data.component.upper() == "RBC"
            else [sim_data.blood_group]
        )

        # 2. Create emergency request in database
        create_payload = EmergencyRequestCreate(
            hospital_id=hospital_id,
            blood_group=sim_data.blood_group,
            component=sim_data.component,
            units_required=sim_data.units_required,
            urgency=sim_data.urgency,
            patient_id_anon=sim_data.patient_id_anon or f"SIM-TRAUMA-{random.randint(100, 999)}",
            contact_name="Simulation Officer",
            contact_phone="555-0199",
            notes=f"Automated simulation requisition executed for clinical testing ({sim_data.urgency} urgency)."
        )
        created_info = EmergencyService.create_request(db, create_payload)
        req = db.query(EmergencyRequest).filter(EmergencyRequest.id == created_info["id"]).first()

        # 3. AI Source Recommendation
        ai_req = SourceRecommendationRequest(
            blood_group=sim_data.blood_group,
            component=sim_data.component,
            units_required=sim_data.units_required,
            urgency=sim_data.urgency,
            requesting_facility_id=hospital_id
        )
        ai_res = recommend_sources(db, ai_req)

        matched_source = None
        matched_inv_batch = None
        top_source = ai_res.sources[0] if ai_res.sources else None

        if top_source:
            dist_km = top_source.estimated_distance_km or 5.0
            eta_mins = max(10, int(round(dist_km * 2.2 + 8)))
            matched_source = {
                "id": top_source.facility_id,
                "name": top_source.facility_name,
                "facility_type": top_source.facility_type,
                "address": top_source.address,
                "contact_phone": top_source.contact_phone,
                "distance_km": dist_km,
                "eta_minutes": eta_mins,
                "match_score": top_source.recommendation_score,
                "match_type": "Exact Match" if top_source.is_exact_match else "Compatible Alternative",
                "available_units": top_source.eligible_units_available,
                "ranking_reasons": top_source.ranking_reasons
            }

            # Find matching inventory batch at top source facility
            today = date.today()
            inv_batch = db.query(Inventory).filter(
                Inventory.facility_id == top_source.facility_id,
                Inventory.blood_group.in_(compatible_groups),
                Inventory.component == sim_data.component,
                Inventory.available_units > 0,
                Inventory.expiry_date >= today,
                Inventory.verification_status == "verified"
            ).order_by(Inventory.expiry_date.asc()).first()

            if inv_batch:
                units_to_reserve = min(sim_data.units_required, inv_batch.available_units)
                # Reserve units in inventory
                InventoryService.reserve_units(
                    db=db,
                    inventory_id=inv_batch.id,
                    op=StockOperation(
                        units=units_to_reserve,
                        reason=f"Simulation lock for emergency requisition {req.request_code}",
                        performed_by="Emergency AI Coordinator"
                    )
                )
                matched_inv_batch = {
                    "inventory_id": inv_batch.id,
                    "batch_number": inv_batch.batch_number,
                    "blood_group": inv_batch.blood_group,
                    "units_reserved": units_to_reserve,
                    "expiry_date": str(inv_batch.expiry_date),
                    "verification_status": inv_batch.verification_status
                }

        # 4. Status Progression
        # Intermediate step: Searching
        EmergencyService.update_request_status(
            db=db,
            identifier=req.request_code,
            update_data=EmergencyRequestStatusUpdate(
                new_status="Searching",
                updated_by="AI Matching Engine",
                notes="Regional inventory scan executing across verified partner facilities."
            )
        )

        # Potential Source Found / Awaiting Hospital Confirmation
        confirmed_notes = (
            f"Allocated {matched_inv_batch['units_reserved']} unit(s) from {matched_source['name']} "
            f"(Batch {matched_inv_batch['batch_number']}, {matched_source['distance_km']} km away)."
            if matched_source and matched_inv_batch
            else "No immediate verified inventory match available in regional network."
        )

        EmergencyService.update_request_status(
            db=db,
            identifier=req.request_code,
            update_data=EmergencyRequestStatusUpdate(
                new_status="Awaiting Hospital Confirmation",
                updated_by="Dispatch Coordination",
                matched_facility_id=matched_source["id"] if matched_source else None,
                notes=confirmed_notes
            )
        )

        dispatch_slip = None
        if sim_data.auto_fulfill and matched_source:
            # Step 5: Cold chain dispatch & delivery -> Fulfilled
            EmergencyService.update_request_status(
                db=db,
                identifier=req.request_code,
                update_data=EmergencyRequestStatusUpdate(
                    new_status="Fulfilled",
                    updated_by="Receiving Transfusionist",
                    units_fulfilled=sim_data.units_required,
                    notes=f"Emergency blood component securely delivered and accepted by {hospital.name if hospital else 'Hospital'}. Cold-chain temperature verified at 4.2°C."
                )
            )

            # Generate dispatch manifest slip
            slip_num = f"DSP-{random.randint(10000, 99999)}"
            seal_hash = f"SEAL-{random.randint(1000, 9999)}-LL"
            dispatch_slip = {
                "slip_number": slip_num,
                "courier_callsign": "MedAir Express #4",
                "cold_chain_temp_celsius": 4.2,
                "security_seal_hash": seal_hash,
                "issued_at": datetime.now(timezone.utc),
                "transfusion_officer": "Dr. D. Sharma (Chief of Trauma)"
            }

        db.refresh(req)

        return {
            "request_code": req.request_code,
            "request_id": req.id,
            "status": req.status,
            "blood_group": req.blood_group,
            "component": req.component,
            "units_required": req.units_required,
            "units_fulfilled": req.units_fulfilled,
            "urgency": req.urgency,
            "requesting_hospital": {
                "id": hospital.id if hospital else hospital_id,
                "name": hospital.name if hospital else "Requesting Hospital",
                "address": hospital.address if hospital else "Medical Center",
                "contact_phone": hospital.contact_phone if hospital else "555-0100"
            },
            "compatibility": {
                "is_compatible": compat_result.is_compatible,
                "compatibility_type": compat_result.compatibility_type,
                "compatible_donor_groups": [d.blood_group for d in compat_result.compatible_donor_groups_for_recipient],
                "explanation": compat_result.explanation
            },
            "matched_source": matched_source,
            "inventory_batch": matched_inv_batch,
            "dispatch_slip": dispatch_slip,
            "status_timeline": [
                {
                    "id": h.id,
                    "request_id": h.request_id,
                    "previous_status": h.previous_status,
                    "new_status": h.new_status,
                    "updated_by": h.updated_by,
                    "notes": h.notes,
                    "timestamp": h.timestamp
                }
                for h in req.status_history
            ],
            "message": "Full end-to-end emergency simulation executed successfully."
        }

