import base64
import hashlib
import hmac
import json
import os
import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session

from backend.database.database import get_db
from backend.models.user import User
from backend.models.donor import DonorProfile
from backend.schemas.auth import (
    UserRegister, UserLogin, ForgotPasswordRequest,
    ResetPasswordRequest, OTPVerifyRequest, UserResponse, AuthResponse
)

router = APIRouter(prefix="/auth", tags=["Authentication & User Management"])

TOKEN_SECRET = os.environ.get("LIFELINK_SECRET_KEY", "lifelink_hmac_prod_secret_key_2026_v1")
TOKEN_TTL_SECONDS = 60 * 60 * 24  # 24 hours


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(encoded: str) -> bytes:
    padding = "=" * (-len(encoded) % 4)
    return base64.urlsafe_b64decode(encoded + padding)


def hash_password(password: str) -> str:
    """Hash password with per-user random salt using PBKDF2-HMAC-SHA256."""
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return f"pbkdf2_sha256${salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify PBKDF2-HMAC-SHA256 hash, with legacy SHA-256 fallback for seeded accounts."""
    if not stored_hash:
        return False
    if stored_hash.startswith("pbkdf2_sha256$"):
        parts = stored_hash.split("$")
        if len(parts) != 3:
            return False
        _, salt, expected_hex = parts
        candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
        return hmac.compare_digest(candidate, expected_hex)
    legacy_salt = "lifelink_secure_salt_2026"
    legacy_candidate = hashlib.sha256((legacy_salt + password).encode("utf-8")).hexdigest()
    return hmac.compare_digest(legacy_candidate, stored_hash)


def create_access_token(user_id: int, role: str) -> str:
    """Create an HMAC-SHA256 signed JWT-format access token."""
    now_ts = int(datetime.now(timezone.utc).timestamp())
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload = _b64url_encode(
        json.dumps(
            {"sub": user_id, "role": role, "iat": now_ts, "exp": now_ts + TOKEN_TTL_SECONDS, "jti": secrets.token_hex(8)},
            separators=(",", ":"),
        ).encode("utf-8")
    )
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = _b64url_encode(hmac.new(TOKEN_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}"


def decode_access_token(token: str) -> dict:
    """Verify HMAC signature and expiration of a signed access token."""
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token.")
    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = _b64url_encode(hmac.new(TOKEN_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest())
    if not hmac.compare_digest(sig_b64, expected_sig):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature.")
    try:
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed authentication token.")
    exp = payload.get("exp")
    if not isinstance(exp, int) or int(datetime.now(timezone.utc).timestamp()) > exp:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication session expired.")
    return payload


def get_current_user_from_token(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> Optional[User]:
    if not authorization:
        return db.query(User).filter(User.role == "donor").first()

    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authorization scheme.")

    token = authorization[len("Bearer "):].strip()
    payload = decode_access_token(token)
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authenticated user no longer exists.")
    return user


def require_authenticated_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> User:
    if not authorization:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication credentials required.")
    user = get_current_user_from_token(authorization=authorization, db=db)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication credentials required.")
    return user

@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_user(data: UserRegister, db: Session = Depends(get_db)):
    """Register a new citizen donor, hospital coordinator, or volunteer."""
    existing = db.query(User).filter(User.email == data.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An account with email {data.email} already exists."
        )

    # Generate 6-digit OTP
    otp = f"{secrets.randbelow(900000) + 100000}"
    expires = datetime.now(timezone.utc) + timedelta(minutes=15)

    user = User(
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        full_name=data.full_name,
        phone=data.phone,
        role=data.role,
        blood_group=data.blood_group,
        city=data.city,
        state=data.state,
        is_verified=True,
        is_demo=True,
        otp_code=otp,
        otp_expires_at=expires
    )
    db.add(user)
    db.flush()

    # If role is donor, create baseline donor profile
    if data.role == "donor":
        profile = DonorProfile(
            user_id=user.id,
            blood_group=data.blood_group or "O+",
            city=data.city,
            state=data.state,
            is_available=True,
            preferred_radius_km=25,
            volunteer_network_joined=True
        )
        db.add(profile)

    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    return {
        "token": token,
        "user": user.to_dict(),
        "message": "User account registered successfully.",
        "demo_otp": otp
    }

@router.post("/login", response_model=AuthResponse)
def login_user(data: UserLogin, db: Session = Depends(get_db)):
    """Authenticate registered users and generate session token."""
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password credentials."
        )

    # Upgrade legacy SHA-256 hash transparently on login
    if not user.password_hash.startswith("pbkdf2_sha256$"):
        user.password_hash = hash_password(data.password)
        db.commit()
        db.refresh(user)

    token = create_access_token(user.id, user.role)
    return {
        "token": token,
        "user": user.to_dict(),
        "message": f"Welcome back, {user.full_name}!",
        "demo_otp": None
    }

@router.post("/forgot-password")
def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Initiate password recovery and generate time-bound OTP."""
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user:
        return {
            "status": "pending",
            "message": "If this email is registered, a password reset code has been sent.",
            "demo_otp": None,
            "is_demo_mode": False
        }

    otp = f"{secrets.randbelow(900000) + 100000}"
    user.otp_code = otp
    user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
    db.commit()

    return {
        "status": "success",
        "message": "Reset verification code generated.",
        "demo_otp": otp,
        "is_demo_mode": False
    }

@router.post("/reset-password")
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """Reset account password using verified OTP code."""
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account with this email does not exist."
        )

    now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
    exp = user.otp_expires_at.replace(tzinfo=None) if user.otp_expires_at else None
    if not user.otp_code or user.otp_code != data.otp_code or (exp and now_utc > exp):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset OTP code."
        )

    user.password_hash = hash_password(data.new_password)
    user.otp_code = None
    user.otp_expires_at = None
    db.commit()

    return {
        "status": "success",
        "message": "Password updated successfully. You can now login with your new credentials."
    }

@router.post("/verify-otp")
def verify_otp(data: OTPVerifyRequest, db: Session = Depends(get_db)):
    """Verify one-time passcode for multi-factor login or confirmation."""
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found."
        )

    now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
    exp = user.otp_expires_at.replace(tzinfo=None) if user.otp_expires_at else None
    if not user.otp_code or user.otp_code != data.otp_code or (exp and now_utc > exp):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification OTP code is invalid or has expired."
        )

    user.is_verified = True
    user.otp_code = None
    user.otp_expires_at = None
    db.commit()

    token = create_access_token(user.id, user.role)
    return {
        "status": "verified",
        "message": "OTP verification completed successfully.",
        "token": token,
        "user": user.to_dict()
    }

@router.get("/me", response_model=UserResponse)
def get_current_user_profile(user: User = Depends(require_authenticated_user)):
    """Get active authenticated session details."""
    return user.to_dict()