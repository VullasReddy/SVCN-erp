from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException

from app import feenest
from app.auth import get_current_user, require_roles
from app.config import settings
from app.database import db

router = APIRouter(prefix="/api/feenest", tags=["FeeNest"])
OFFICE = ["Super Admin", "Principal", "Accountant"]


def _fail(code: int, data: Any):
    msg = data.get("error") if isinstance(data, dict) else str(data)
    raise HTTPException(status_code=code if code >= 400 else 502, detail=msg if isinstance(msg, str) else str(msg))


@router.get("/status")
async def status(current_user: Dict[str, Any] = Depends(require_roles(OFFICE))) -> Dict[str, Any]:
    if not feenest.configured():
        return {"connected": False, "message": "Add FEENEST_URL and FEENEST_API_KEY to backend/.env"}
    code, data = await feenest.call("GET", "/api/v1/students/?page=1")
    ok = code == 200
    return {"connected": ok, "url": settings.FEENEST_URL,
            "office_url": f"{settings.FEENEST_URL}/c/{settings.FEENEST_COLLEGE}/login/",
            "students_in_feenest": len(data.get("students", [])) if ok else None,
            "message": "Connected" if ok else (data.get("error") if isinstance(data, dict) else "Error")}


@router.post("/sync")
async def sync(current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Accountant"]))) -> Dict[str, Any]:
    if not feenest.configured():
        raise HTTPException(503, "FeeNest is not connected. Add FEENEST_URL and FEENEST_API_KEY to backend/.env")
    added = changed = 0
    failed = []
    for s in await db.collection("students").find_list():
        code, data = await feenest.push_student(s)
        if code == 201:
            added += 1
        elif code == 200:
            changed += 1
        else:
            failed.append({"student_id": s.get("student_id"), "error": data.get("error") if isinstance(data, dict) else str(data)})
            if code in (401, 403, 502, 503):
                break
    return {"added": added, "updated": changed, "failed": failed}


@router.get("/payments")
async def payments(since: Optional[str] = None,
                   current_user: Dict[str, Any] = Depends(require_roles(OFFICE))) -> Dict[str, Any]:
    code, data = await feenest.call("GET", "/api/v1/payments/" + (f"?since={since}" if since else ""))
    if code != 200:
        _fail(code, data)
    return data


@router.get("/my-fees")
async def my_fees(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    if current_user.get("role") not in ("Student", "Parent") or not current_user.get("student_id"):
        raise HTTPException(403, "Only students and parents have a fee account.")
    if not feenest.configured():
        return {"connected": False}
    code, data = await feenest.call("GET", f"/api/v1/students/{current_user['student_id']}/")
    if code == 404:
        s = await db.collection("students").find_one({"student_id": current_user["student_id"]})
        if s:
            await feenest.push_student(s)
            code, data = await feenest.call("GET", f"/api/v1/students/{current_user['student_id']}/")
    if code != 200:
        _fail(code, data)
    data["connected"] = True
    return data
