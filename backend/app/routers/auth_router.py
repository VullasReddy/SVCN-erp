from datetime import datetime
from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field

from app.auth import (
    ALL_ROLES,
    ROLE_PERMISSIONS,
    create_access_token,
    get_current_user,
    hash_password,
    require_roles,
    verify_password,
)
from app.database import db

router = APIRouter(prefix="/api/auth", tags=["Authentication & RBAC"])


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2)
    email: EmailStr
    password: str = Field(..., min_length=6)
    role: str
    phone: str = Field(..., min_length=8)
    company_name: str = ""
    course_applied: str = "B.Tech"
    department_applied: str = "CSE"


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    current_password: str = ""
    new_password: str = Field(..., min_length=6)


class CreateUserRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str
    designation: str
    department: str = "Administration"
    phone: str = ""
    student_id: str = ""


@router.post("/login")
async def login(payload: LoginRequest) -> Dict[str, Any]:
    user = await db.collection("users").find_one({"email": payload.email.lower().strip()})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.get("is_active", True):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")

    token = create_access_token({"sub": user["email"], "role": user["role"]})
    user_safe = {k: v for k, v in user.items() if k != "password_hash"}
    user_safe["permissions"] = ROLE_PERMISSIONS.get(user["role"], ROLE_PERMISSIONS["Student"])
    return {"access_token": token, "token_type": "bearer", "user": user_safe}


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register_account(payload: RegisterRequest) -> Dict[str, Any]:
    if payload.role not in ("Applicant", "Recruiter"):
        raise HTTPException(status_code=400, detail="Self-registration is available for Applicant or Recruiter accounts.")
    email_clean = payload.email.lower().strip()
    existing = await db.collection("users").find_one({"email": email_clean})
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    user_doc: Dict[str, Any] = {
        "name": payload.name.strip(),
        "email": email_clean,
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "designation": "Admission Applicant" if payload.role == "Applicant" else f"Recruiter • {payload.company_name or 'Partner'}",
        "department": payload.department_applied if payload.role == "Applicant" else "Placements",
        "phone": payload.phone.strip(),
        "avatar": f"https://api.dicebear.com/9.x/initials/svg?seed={payload.name[:2].upper()}&backgroundColor=131e3a",
        "is_active": True,
    }
    created_user = await db.collection("users").insert_one(user_doc)

    if payload.role == "Applicant":
        count = await db.collection("applicants").count_documents({})
        app_no = f"SVCN-APP-2026-{count + 101:03d}"
        await db.collection("applicants").insert_one({
            "application_no": app_no,
            "user_email": email_clean,
            "name": payload.name.strip(),
            "email": email_clean,
            "phone": payload.phone.strip(),
            "dob": "2008-05-15",
            "gender": "Not Specified",
            "course_applied": payload.course_applied or "B.Tech",
            "department_applied": payload.department_applied or "CSE",
            "tenth_pct": 0.0,
            "twelfth_pct": 0.0,
            "eapcet_rank": 0,
            "documents_submitted": "Pending Upload",
            "verification_status": "Pending Verification",
            "fee_paid": False,
            "fee_amount": 1000,
            "status": "New",
            "rejection_reason": "",
            "admission_number": "",
            "student_id": "",
            "created_at": datetime.now().strftime("%Y-%m-%d"),
        })
    elif payload.role == "Recruiter":
        comp_name = payload.company_name.strip() or f"{payload.name.strip()} Technologies"
        await db.collection("companies").insert_one({
            "name": comp_name,
            "industry": "Information Technology",
            "website": "https://example.com",
            "hr_name": payload.name.strip(),
            "hr_email": email_clean,
            "hr_phone": payload.phone.strip(),
            "verified": False,
            "status": "Pending Verification",
        })

    token = create_access_token({"sub": email_clean, "role": payload.role})
    user_safe = {k: v for k, v in created_user.items() if k != "password_hash"}
    user_safe["permissions"] = ROLE_PERMISSIONS[payload.role]
    return {"access_token": token, "token_type": "bearer", "user": user_safe}


@router.post("/reset-password")
async def reset_password(payload: ResetPasswordRequest) -> Dict[str, str]:
    email_clean = payload.email.lower().strip()
    user = await db.collection("users").find_one({"email": email_clean})
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email")
    if payload.current_password and not verify_password(payload.current_password, user.get("password_hash", "")):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    await db.collection("users").update_one(
        {"_id": user["_id"]},
        {"password_hash": hash_password(payload.new_password)},
    )
    return {"status": "ok", "message": f"Password updated for {email_clean}"}


@router.get("/me")
async def get_me(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    return current_user


@router.get("/roles")
async def list_roles() -> Dict[str, Any]:
    return {"roles": ALL_ROLES, "permissions": ROLE_PERMISSIONS}


@router.get("/users")
async def list_users(
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> List[Dict[str, Any]]:
    users = await db.collection("users").find_list()
    return [{k: v for k, v in u.items() if k != "password_hash"} for u in users]


@router.post("/users", status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: CreateUserRequest,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, Any]:
    if payload.role not in ALL_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of {ALL_ROLES}")
    existing = await db.collection("users").find_one({"email": payload.email.lower().strip()})
    if existing:
        raise HTTPException(status_code=409, detail="User with this email already exists")

    doc = {
        "name": payload.name.strip(),
        "email": payload.email.lower().strip(),
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "designation": payload.designation.strip(),
        "department": payload.department.strip(),
        "phone": payload.phone.strip(),
        "student_id": payload.student_id.strip(),
        "avatar": f"https://api.dicebear.com/9.x/initials/svg?seed={payload.name[:2].upper()}&backgroundColor=131e3a",
        "is_active": True,
    }
    created = await db.collection("users").insert_one(doc)
    return {k: v for k, v in created.items() if k != "password_hash"}
