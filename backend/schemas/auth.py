from typing import Optional
from pydantic import BaseModel, Field

class UserRegister(BaseModel):
    email: str = Field(..., min_length=5, description="Email address")
    password: str = Field(..., min_length=6, description="Password min length 6")
    full_name: str = Field(..., min_length=2)
    phone: str = Field(..., min_length=7)
    role: str = Field("donor", description="donor, hospital, blood_bank, admin")
    blood_group: Optional[str] = None
    city: str = "Metro City"
    state: str = "State Central"

class UserLogin(BaseModel):
    email: str = Field(..., min_length=5)
    password: str

class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5)

class ResetPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5)
    otp_code: str
    new_password: str = Field(..., min_length=6)

class OTPVerifyRequest(BaseModel):
    email: str = Field(..., min_length=5)
    otp_code: str

class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    phone: str
    role: str
    blood_group: Optional[str] = None
    city: str
    state: str
    is_verified: bool
    is_demo: bool
    created_at: Optional[str] = None

class AuthResponse(BaseModel):
    token: str
    user: UserResponse
    message: str
    demo_otp: Optional[str] = None
