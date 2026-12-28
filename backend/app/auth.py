from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import settings
from app.database import db

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

ALL_ROLES = [
    "Super Admin",
    "Principal",
    "HOD",
    "Faculty",
    "Accountant",
    "Librarian",
    "Admission Officer",
    "Examination Officer",
    "Placement Officer",
    "Student",
    "Parent",
    "Applicant",
    "Recruiter",
]

ROLE_PERMISSIONS: Dict[str, Dict[str, Any]] = {
    "Super Admin": {
        "modules": [
            "dashboard", "students", "faculty", "attendance", "exams",
            "timetables", "courses", "placements", "fees", "notices",
            "hostel_transport", "library", "admissions", "exam_officer",
            "placement_officer", "hr_payroll", "user_management",
            "audit_logs", "settings", "reports",
        ],
        "can_create": True,
        "can_edit": True,
        "can_delete": True,
        "can_export": True,
    },
    "Principal": {
        "modules": [
            "dashboard", "students", "faculty", "attendance", "exams",
            "timetables", "courses", "placements", "fees", "notices",
            "hostel_transport", "library", "admissions", "exam_officer",
            "placement_officer", "settings", "reports",
        ],
        "can_create": True,
        "can_edit": True,
        "can_delete": True,
        "can_export": True,
    },
    "HOD": {
        "modules": [
            "dashboard", "students", "faculty", "attendance", "exams",
            "timetables", "courses", "placements", "notices", "reports",
        ],
        "can_create": True,
        "can_edit": True,
        "can_delete": False,
        "can_export": True,
    },
    "Faculty": {
        "modules": [
            "dashboard", "students", "attendance", "exams",
            "timetables", "courses", "exam_officer", "notices", "reports",
        ],
        "can_create": True,
        "can_edit": True,
        "can_delete": False,
        "can_export": True,
    },
    "Accountant": {
        "modules": [
            "dashboard", "students", "fees", "hostel_transport", "notices", "reports",
        ],
        "can_create": True,
        "can_edit": True,
        "can_delete": False,
        "can_export": True,
    },
    "Librarian": {
        "modules": ["library", "notices", "reports"],
        "can_create": True,
        "can_edit": True,
        "can_delete": True,
        "can_export": True,
    },
    "Admission Officer": {
        "modules": ["admissions", "students", "notices", "reports"],
        "can_create": True,
        "can_edit": True,
        "can_delete": False,
        "can_export": True,
    },
    "Examination Officer": {
        "modules": ["exam_officer", "exams", "courses", "students", "notices", "reports"],
        "can_create": True,
        "can_edit": True,
        "can_delete": True,
        "can_export": True,
    },
    "Placement Officer": {
        "modules": ["placement_officer", "placements", "students", "notices", "reports"],
        "can_create": True,
        "can_edit": True,
        "can_delete": True,
        "can_export": True,
    },
    "Student": {
        "modules": [
            "student_portal", "attendance", "exams", "timetables",
            "courses", "placements", "fees", "notices", "hostel_transport",
        ],
        "can_create": False,
        "can_edit": False,
        "can_delete": False,
        "can_export": True,
    },
    "Parent": {
        "modules": [
            "dashboard", "attendance", "exams", "timetables", "fees", "notices", "hostel_transport",
        ],
        "can_create": False,
        "can_edit": False,
        "can_delete": False,
        "can_export": True,
    },
    "Applicant": {
        "modules": ["applicant_portal", "notices"],
        "can_create": True,
        "can_edit": True,
        "can_delete": False,
        "can_export": True,
    },
    "Recruiter": {
        "modules": ["recruiter_portal", "notices"],
        "can_create": True,
        "can_edit": True,
        "can_delete": False,
        "can_export": True,
    },
}


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


async def get_current_user(token: str = Depends(oauth2_scheme)) -> Dict[str, Any]:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        email: Optional[str] = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = await db.collection("users").find_one({"email": email})
    if user is None or not user.get("is_active", True):
        raise credentials_exception
    user_safe = {k: v for k, v in user.items() if k != "password_hash"}
    role_name = user_safe["role"]
    custom_perm = await db.collection("role_permissions").find_one({"role": role_name})
    if custom_perm:
        user_safe["permissions"] = {
            "modules": custom_perm.get("modules", []),
            "can_create": custom_perm.get("can_create", False),
            "can_edit": custom_perm.get("can_edit", False),
            "can_delete": custom_perm.get("can_delete", False),
            "can_export": custom_perm.get("can_export", True),
        }
    else:
        user_safe["permissions"] = ROLE_PERMISSIONS.get(role_name, ROLE_PERMISSIONS["Student"])
    return user_safe


def require_roles(allowed_roles: List[str]):
    async def role_checker(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        if current_user.get("role") not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{current_user.get('role')}' does not have permission for this action.",
            )
        return current_user
    return role_checker
