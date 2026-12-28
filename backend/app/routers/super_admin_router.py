from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field

from app.audit import log_audit
from app.auth import ALL_ROLES, ROLE_PERMISSIONS, hash_password, require_roles
from app.database import db

router = APIRouter(tags=["Super Admin Control Center"])


# ==============================================================================
# 1. HR & PAYROLL MANAGEMENT (/api/hr-payroll)
# ==============================================================================
class PayrollPayload(BaseModel):
    employee_id: str = Field(..., min_length=3)
    name: str = Field(..., min_length=2)
    department: str
    designation: str
    basic_salary: float = Field(..., ge=0)
    allowances: float = Field(0, ge=0)
    deductions: float = Field(0, ge=0)
    pay_month: str = "Dec 2026"
    status: str = "Pending"


@router.get("/api/hr-payroll")
async def list_payroll(
    q: Optional[str] = None,
    department: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Accountant"])),
) -> List[Dict[str, Any]]:
    rows = await db.collection("hr_payroll").find_list()
    if department and department != "All":
        rows = [r for r in rows if r.get("department") == department]
    if q and q.strip():
        ql = q.strip().lower()
        rows = [
            r for r in rows
            if ql in str(r.get("name", "")).lower()
            or ql in str(r.get("employee_id", "")).lower()
            or ql in str(r.get("designation", "")).lower()
        ]
    return rows


@router.post("/api/hr-payroll", status_code=status.HTTP_201_CREATED)
async def create_payroll(
    payload: PayrollPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Accountant"])),
) -> Dict[str, Any]:
    doc = payload.model_dump()
    doc["net_salary"] = max(0.0, float(doc["basic_salary"]) + float(doc["allowances"]) - float(doc["deductions"]))
    created = await db.collection("hr_payroll").insert_one(doc)
    await log_audit(current_user["email"], current_user["role"], "CREATE_PAYROLL", f"{doc['employee_id']} ({doc['name']})", f"Net ₹{doc['net_salary']}")
    return created


@router.put("/api/hr-payroll/{item_id}")
async def update_payroll(
    item_id: str,
    payload: PayrollPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Accountant"])),
) -> Dict[str, Any]:
    doc = payload.model_dump()
    doc["net_salary"] = max(0.0, float(doc["basic_salary"]) + float(doc["allowances"]) - float(doc["deductions"]))
    ok = await db.collection("hr_payroll").update_one({"_id": item_id}, doc)
    if not ok:
        raise HTTPException(status_code=404, detail="Payroll record not found")
    await log_audit(current_user["email"], current_user["role"], "UPDATE_PAYROLL", f"{doc['employee_id']} ({doc['name']})", f"Status: {doc['status']}")
    return await db.collection("hr_payroll").find_one({"_id": item_id})  # type: ignore


@router.post("/api/hr-payroll/{item_id}/pay")
async def mark_payroll_paid(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Accountant"])),
) -> Dict[str, Any]:
    rec = await db.collection("hr_payroll").find_one({"_id": item_id})
    if not rec:
        raise HTTPException(status_code=404, detail="Payroll record not found")
    await db.collection("hr_payroll").update_one({"_id": item_id}, {"status": "Paid"})
    await log_audit(current_user["email"], current_user["role"], "DISBURSE_SALARY", f"{rec['employee_id']} ({rec['name']})", f"Paid ₹{rec['net_salary']} for {rec['pay_month']}")
    return await db.collection("hr_payroll").find_one({"_id": item_id})  # type: ignore


@router.delete("/api/hr-payroll/{item_id}")
async def delete_payroll(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("hr_payroll").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Payroll record not found")
    await log_audit(current_user["email"], current_user["role"], "DELETE_PAYROLL", item_id, "Removed payroll entry")
    return {"status": "deleted"}


# ==============================================================================
# 2. USER, ROLE & PERMISSION MANAGEMENT (/api/admin)
# ==============================================================================
class AdminCreateUserPayload(BaseModel):
    name: str = Field(..., min_length=2)
    email: EmailStr
    password: str = Field(..., min_length=6)
    role: str
    designation: str = "Staff"
    department: str = "Administration"
    phone: str = ""
    student_id: str = ""


class AdminUpdateUserPayload(BaseModel):
    name: str
    role: str
    designation: str
    department: str
    phone: str = ""
    student_id: str = ""
    is_active: bool = True


class AdminResetPasswordPayload(BaseModel):
    new_password: str = Field(..., min_length=6)


class UpdateRolePermissionsPayload(BaseModel):
    modules: List[str]
    can_create: bool
    can_edit: bool
    can_delete: bool
    can_export: bool


@router.get("/api/admin/users")
async def admin_list_users(
    q: Optional[str] = None,
    role: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> List[Dict[str, Any]]:
    users = await db.collection("users").find_list()
    if role and role != "All":
        users = [u for u in users if u.get("role") == role]
    if q and q.strip():
        ql = q.strip().lower()
        users = [
            u for u in users
            if ql in str(u.get("name", "")).lower()
            or ql in str(u.get("email", "")).lower()
            or ql in str(u.get("role", "")).lower()
        ]
    return [{k: v for k, v in u.items() if k != "password_hash"} for u in users]


@router.post("/api/admin/users", status_code=status.HTTP_201_CREATED)
async def admin_create_user(
    payload: AdminCreateUserPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin"])),
) -> Dict[str, Any]:
    if payload.role not in ALL_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of {ALL_ROLES}")
    email_clean = payload.email.lower().strip()
    if await db.collection("users").find_one({"email": email_clean}):
        raise HTTPException(status_code=409, detail="User with this email already exists")

    doc = {
        "name": payload.name.strip(),
        "email": email_clean,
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
    await log_audit(current_user["email"], current_user["role"], "CREATE_USER", email_clean, f"Assigned role: {payload.role}")
    return {k: v for k, v in created.items() if k != "password_hash"}


@router.put("/api/admin/users/{user_id}")
async def admin_update_user(
    user_id: str,
    payload: AdminUpdateUserPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin"])),
) -> Dict[str, Any]:
    if payload.role not in ALL_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of {ALL_ROLES}")
    existing = await db.collection("users").find_one({"_id": user_id})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    await db.collection("users").update_one({"_id": user_id}, payload.model_dump())
    await log_audit(
        current_user["email"],
        current_user["role"],
        "UPDATE_USER",
        existing["email"],
        f"Role: {payload.role}, Active: {payload.is_active}",
    )
    updated = await db.collection("users").find_one({"_id": user_id})
    return {k: v for k, v in updated.items() if k != "password_hash"}  # type: ignore


@router.post("/api/admin/users/{user_id}/reset-password")
async def admin_reset_user_password(
    user_id: str,
    payload: AdminResetPasswordPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin"])),
) -> Dict[str, str]:
    existing = await db.collection("users").find_one({"_id": user_id})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    await db.collection("users").update_one({"_id": user_id}, {"password_hash": hash_password(payload.new_password)})
    await log_audit(current_user["email"], current_user["role"], "RESET_PASSWORD", existing["email"], "Password reset by Super Admin")
    return {"status": "ok", "message": f"Password reset for {existing['email']}"}


@router.get("/api/admin/permissions")
async def admin_get_permissions(
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, Any]:
    custom_rows = await db.collection("role_permissions").find_list()
    custom_map = {r["role"]: r for r in custom_rows}
    merged: Dict[str, Any] = {}
    for role in ALL_ROLES:
        if role in custom_map:
            cp = custom_map[role]
            merged[role] = {
                "modules": cp.get("modules", []),
                "can_create": cp.get("can_create", False),
                "can_edit": cp.get("can_edit", False),
                "can_delete": cp.get("can_delete", False),
                "can_export": cp.get("can_export", True),
            }
        else:
            merged[role] = ROLE_PERMISSIONS[role]
    return {"roles": ALL_ROLES, "permissions": merged}


@router.put("/api/admin/permissions/{role_name}")
async def admin_update_permissions(
    role_name: str,
    payload: UpdateRolePermissionsPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin"])),
) -> Dict[str, Any]:
    if role_name not in ALL_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role name")
    existing = await db.collection("role_permissions").find_one({"role": role_name})
    doc = {"role": role_name, **payload.model_dump()}
    if existing:
        await db.collection("role_permissions").update_one({"_id": existing["_id"]}, doc)
    else:
        await db.collection("role_permissions").insert_one(doc)
    await log_audit(current_user["email"], current_user["role"], "UPDATE_PERMISSIONS", role_name, f"Modules: {', '.join(payload.modules)}")
    return doc


# ==============================================================================
# 3. AUDIT LOGS & CONTROL CENTER SUMMARY
# ==============================================================================
@router.get("/api/admin/audit-logs")
async def list_audit_logs(
    q: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> List[Dict[str, Any]]:
    logs = await db.collection("audit_logs").find_list()
    logs.sort(key=lambda x: str(x.get("timestamp", "")), reverse=True)
    if q and q.strip():
        ql = q.strip().lower()
        logs = [
            l for l in logs
            if ql in str(l.get("actor_email", "")).lower()
            or ql in str(l.get("action", "")).lower()
            or ql in str(l.get("target", "")).lower()
            or ql in str(l.get("details", "")).lower()
        ]
    return logs


@router.get("/api/admin/control-center")
async def control_center_summary(
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, Any]:
    return {
        "students": await db.collection("students").count_documents({}),
        "faculty": await db.collection("faculty").count_documents({}),
        "users": await db.collection("users").count_documents({}),
        "applicants": await db.collection("applicants").count_documents({}),
        "books": await db.collection("books").count_documents({}),
        "exams": await db.collection("exams").count_documents({}),
        "companies": await db.collection("companies").count_documents({}),
        "jobs": await db.collection("jobs").count_documents({}),
        "fees": await db.collection("fees").count_documents({}),
        "hostel_transport": await db.collection("hostel_transport").count_documents({}),
        "hr_payroll": await db.collection("hr_payroll").count_documents({}),
        "notices": await db.collection("notices").count_documents({}),
        "audit_logs": await db.collection("audit_logs").count_documents({}),
    }
