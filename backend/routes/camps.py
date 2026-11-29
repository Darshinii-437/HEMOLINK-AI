import secrets
from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from backend.database.database import get_db
from backend.models.camp import DonationCamp, CampRegistration
from backend.models.user import User
from backend.schemas.camp import CampCreate, CampRegistrationCreate
from backend.routes.auth import get_current_user_from_token

router = APIRouter(prefix="/camps", tags=["Blood Donation Camps"])

@router.get("")
def list_camps(
    city: Optional[str] = Query(None),
    active_only: bool = Query(True),
    db: Session = Depends(get_db)
):
    """Retrieve community blood donation camps scheduled across the region."""
    query = db.query(DonationCamp)
    if active_only:
        query = query.filter(DonationCamp.is_active == True)
    if city:
        query = query.filter(DonationCamp.city.ilike(f"%{city}%"))

    camps = query.order_by(DonationCamp.start_date.asc()).all()
    return [c.to_dict() for c in camps]

@router.get("/{id}")
def get_camp_details(id: int, db: Session = Depends(get_db)):
    """Retrieve detailed info for a single donation camp."""
    camp = db.query(DonationCamp).filter(DonationCamp.id == id).first()
    if not camp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation camp not found.")
    return camp.to_dict()

@router.post("", status_code=status.HTTP_201_CREATED)
def create_camp(data: CampCreate, db: Session = Depends(get_db)):
    """Register a new upcoming blood donation drive."""
    try:
        s_date = date.fromisoformat(data.start_date)
        e_date = date.fromisoformat(data.end_date)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format. Use YYYY-MM-DD.")

    camp = DonationCamp(
        title=data.title,
        organizer_name=data.organizer_name,
        venue_address=data.venue_address,
        city=data.city,
        state=data.state,
        start_date=s_date,
        end_date=e_date,
        time_schedule=data.time_schedule,
        contact_phone=data.contact_phone,
        contact_email=data.contact_email,
        target_units=data.target_units,
        registered_count=0,
        latitude=data.latitude,
        longitude=data.longitude,
        description=data.description
    )
    db.add(camp)
    db.commit()
    db.refresh(camp)

    return camp.to_dict()

@router.post("/{id}/register", status_code=status.HTTP_201_CREATED)
def register_for_camp(
    id: int,
    data: CampRegistrationCreate,
    response: Response,
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Register attendance for a blood donation camp with duplicate checking."""
    camp = db.query(DonationCamp).filter(DonationCamp.id == id).first()
    if not camp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation camp not found.")

    # Check for existing registration with same email or phone for this camp
    existing = db.query(CampRegistration).filter(
        CampRegistration.camp_id == id,
        (CampRegistration.email == data.email.lower()) | (CampRegistration.phone == data.phone)
    ).first()

    if existing and existing.status != "Cancelled":
        response.status_code = status.HTTP_200_OK
        return {
            "status": "already_registered",
            "message": f"You are already registered for this camp with Pass Code: {existing.registration_code}",
            "registration": existing.to_dict()
        }

    reg_code = f"CMP-{camp.id}-{secrets.token_hex(3).upper()}"
    donor_id = user.id if user else data.donor_id

    reg = CampRegistration(
        camp_id=id,
        donor_id=donor_id,
        full_name=data.full_name,
        email=data.email.lower(),
        phone=data.phone,
        blood_group=data.blood_group,
        preferred_time=data.preferred_time,
        status="Registered",
        registration_code=reg_code
    )
    db.add(reg)
    camp.registered_count += 1
    db.commit()
    db.refresh(reg)

    return {
        "status": "success",
        "message": f"Successfully registered for {camp.title}! Your pass code is {reg_code}.",
        "registration": reg.to_dict()
    }

@router.delete("/registrations/{reg_id}")
def cancel_camp_registration(reg_id: int, db: Session = Depends(get_db)):
    """Cancel a camp registration."""
    reg = db.query(CampRegistration).filter(CampRegistration.id == reg_id).first()
    if not reg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found.")

    reg.status = "Cancelled"
    if reg.camp and reg.camp.registered_count > 0:
        reg.camp.registered_count -= 1
    db.commit()

    return {"status": "cancelled", "message": "Camp registration cancelled."}

@router.get("/registrations/my")
def get_my_camp_registrations(
    user: Optional[User] = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Retrieve camp registrations for the current donor."""
    if not user:
        user = db.query(User).filter(User.role == "donor").first()
    if not user:
        return []

    regs = db.query(CampRegistration).filter(
        (CampRegistration.donor_id == user.id) | (CampRegistration.email == user.email)
    ).order_by(CampRegistration.registered_at.desc()).all()

    return [r.to_dict() for r in regs]
