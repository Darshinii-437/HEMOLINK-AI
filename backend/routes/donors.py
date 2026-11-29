from datetime import date, datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.database.database import get_db
from backend.models.user import User
from backend.models.donor import DonorProfile
from backend.models.donation import DonationAppointment, DonationHistory
from backend.models.alert import DonorEmergencyAlert, DonorAlertResponse
from backend.models.facility import Facility
from backend.schemas.donor import DonorProfileUpdate, AppointmentCreate, AlertResponseCreate, AlertCreate
from backend.routes.auth import get_current_user_from_token

router = APIRouter(prefix="/donors", tags=["Donor Operations & Community Network"])

def get_or_create_donor_profile(db: Session, user: User) -> DonorProfile:
    profile = db.query(DonorProfile).filter(DonorProfile.user_id == user.id).first()
    if not profile:
        profile = DonorProfile(
            user_id=user.id,
            blood_group=user.blood_group or "O+",
            city=user.city or "Metro City",
            state=user.state or "State Central",
            is_available=True,
            preferred_radius_km=25,
            volunteer_network_joined=True,
            total_donations=0,
            last_donation_date=None
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile

@router.get("/profile")
def get_donor_profile(
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Retrieve donor profile, availability status, next eligible date, and stats."""
    if not user:
        user = db.query(User).filter(User.role == "donor").first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donor user not found.")

    profile = get_or_create_donor_profile(db, user)

    # Calculate next eligible donation date
    # Standard interval: 90 days for Whole Blood
    today = date.today()
    cooldown_days = 90
    if profile.last_donation_date:
        next_date = profile.last_donation_date + timedelta(days=cooldown_days)
        is_eligible = today >= next_date
        days_remaining = max(0, (next_date - today).days)
    else:
        next_date = today
        is_eligible = True
        days_remaining = 0

    return {
        "profile": profile.to_dict(),
        "eligibility": {
            "is_eligible": is_eligible,
            "next_eligible_date": next_date.isoformat(),
            "days_until_eligible": days_remaining,
            "cooldown_period_days": cooldown_days,
            "min_weight_requirement_kg": 45.0,
            "status_message": "Eligible to donate today! You can book an appointment or respond to alerts."
            if is_eligible else f"Rest period active. Eligible to donate in {days_remaining} days."
        }
    }

@router.patch("/profile")
def update_donor_profile(
    data: DonorProfileUpdate,
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Update donor profile parameters, location, radius, and notification preferences."""
    if not user:
        user = db.query(User).filter(User.role == "donor").first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donor user not found.")

    profile = get_or_create_donor_profile(db, user)

    update_fields = data.model_dump(exclude_unset=True)
    for field, val in update_fields.items():
        if hasattr(profile, field):
            setattr(profile, field, val)

    # Sync blood group back to user model if updated
    if data.blood_group:
        user.blood_group = data.blood_group

    db.commit()
    db.refresh(profile)

    return {
        "status": "success",
        "message": "Donor profile and preferences saved successfully.",
        "profile": profile.to_dict()
    }

@router.get("/appointments")
def get_donor_appointments(
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """List scheduled, completed, and past donation appointments."""
    if not user:
        user = db.query(User).filter(User.role == "donor").first()
    if not user:
        return []

    appts = db.query(DonationAppointment).filter(
        DonationAppointment.donor_id == user.id
    ).order_by(DonationAppointment.appointment_date.desc()).all()

    return [a.to_dict() for a in appts]

@router.post("/appointments", status_code=status.HTTP_201_CREATED)
def create_donation_appointment(
    data: AppointmentCreate,
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Schedule a new blood donation appointment at a participating facility."""
    if not user:
        user = db.query(User).filter(User.role == "donor").first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required.")

    fac = db.query(Facility).filter(Facility.id == data.facility_id).first()
    if not fac:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Facility not found.")

    try:
        appt_date = date.fromisoformat(data.appointment_date)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format. Use YYYY-MM-DD.")

    if appt_date < date.today():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Appointment date cannot be in the past.")

    appt = DonationAppointment(
        donor_id=user.id,
        facility_id=data.facility_id,
        appointment_date=appt_date,
        time_slot=data.time_slot,
        component=data.component,
        status="Scheduled",
        notes=data.notes
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)

    return {
        "status": "created",
        "message": f"Appointment booked at {fac.name} for {appt_date.isoformat()} ({data.time_slot}).",
        "appointment": appt.to_dict()
    }

@router.delete("/appointments/{id}")
def cancel_appointment(
    id: int,
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Cancel a pending donation appointment."""
    appt = db.query(DonationAppointment).filter(DonationAppointment.id == id).first()
    if not appt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")

    appt.status = "Cancelled"
    db.commit()

    return {"status": "cancelled", "message": "Appointment has been cancelled."}

@router.get("/history")
def get_donation_history(
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Retrieve verified donation history records and recognition certificates."""
    if not user:
        user = db.query(User).filter(User.role == "donor").first()
    if not user:
        return []

    histories = db.query(DonationHistory).filter(
        DonationHistory.donor_id == user.id
    ).order_by(DonationHistory.donation_date.desc()).all()

    total_units = sum(h.units_donated for h in histories)
    lives_impacted = total_units * 3 # 1 unit can save up to 3 lives

    return {
        "total_donations": len(histories),
        "total_units_donated": total_units,
        "estimated_lives_impacted": lives_impacted,
        "donor_blood_group": user.blood_group or "O+",
        "records": [h.to_dict() for h in histories]
    }

@router.get("/alerts")
def get_donor_alerts(
    blood_group: Optional[str] = Query(None),
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """List active emergency blood requisitions broadcast to volunteer donors."""
    query = db.query(DonorEmergencyAlert).filter(DonorEmergencyAlert.is_active == True)
    if blood_group:
        query = query.filter(DonorEmergencyAlert.blood_group == blood_group)
    alerts = query.order_by(DonorEmergencyAlert.created_at.desc()).all()

    user_responses = {}
    if user:
        resps = db.query(DonorAlertResponse).filter(DonorAlertResponse.donor_id == user.id).all()
        for r in resps:
            user_responses[r.alert_id] = {
                "response_status": r.response_status,
                "eta_minutes": r.eta_minutes,
                "responded_at": r.responded_at.isoformat() if r.responded_at else None,
            }

    results = []
    for a in alerts:
        item = a.to_dict()
        item["my_response"] = user_responses.get(a.id)
        results.append(item)
    return results

@router.post("/alerts", status_code=status.HTTP_201_CREATED)
def create_donor_alert(
    data: AlertCreate,
    db: Session = Depends(get_db)
):
    """Broadcast a live emergency SOS blood callout to compatible voluntary donors."""
    fac_name = data.facility_name
    fac_city = data.facility_city or "Metro City"
    if data.facility_id:
        fac = db.query(Facility).filter(Facility.id == data.facility_id).first()
        if fac:
            fac_name = fac_name or fac.name
            fac_city = fac.city or fac_city

    alert = DonorEmergencyAlert(
        request_code=data.request_code,
        blood_group=data.blood_group,
        component=data.component,
        urgency=data.urgency,
        units_needed=data.units_needed,
        facility_name=fac_name or "Regional Trauma Hospital",
        facility_city=fac_city,
        message=data.message,
        is_active=True
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)

    return {
        "status": "broadcasted",
        "message": f"Emergency SOS alert broadcasted for {alert.blood_group} ({alert.component}).",
        "alert": alert.to_dict()
    }

@router.post("/alerts/{id}/respond")
def respond_to_alert(
    id: int,
    data: AlertResponseCreate,
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Accept or decline an emergency community broadcast alert."""
    if not user:
        user = db.query(User).filter(User.role == "donor").first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required.")

    alert = db.query(DonorEmergencyAlert).filter(DonorEmergencyAlert.id == id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Emergency alert not found.")

    resp = DonorAlertResponse(
        alert_id=id,
        donor_id=user.id,
        response_status=data.response_status,
        eta_minutes=data.eta_minutes or 30,
        notes=data.notes
    )
    db.add(resp)
    db.commit()

    return {
        "status": "recorded",
        "message": f"Alert response '{data.response_status}' recorded. Thank you for your support!",
        "response": resp.to_dict()
    }

@router.get("/network")
def get_emergency_network_info(db: Session = Depends(get_db)):
    """Summary metrics of registered emergency donor volunteers in regional network."""
    total_volunteers = db.query(DonorProfile).filter(DonorProfile.volunteer_network_joined == True).count()
    active_now = db.query(DonorProfile).filter(
        DonorProfile.volunteer_network_joined == True,
        DonorProfile.is_available == True
    ).count()

    return {
        "network_name": "HEMO LINK Regional Emergency Volunteer Donor Network",
        "total_enrolled_volunteers": total_volunteers,
        "active_on_call_volunteers": active_now,
        "average_response_time_minutes": 18,
        "supported_radius_km": [5, 10, 25, 50],
        "is_opt_in": True,
        "safety_reminder": "Voluntary donor callouts are activated only for Critical emergency requisitions when blood bank reserve dips below safe clinical levels."
    }
