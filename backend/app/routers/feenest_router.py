from typing import Any, Dict, Optional

import re
from urllib.parse import quote

from fastapi import APIRouter, Body, Depends, HTTPException
from fastapi.responses import Response

from app import feenest
from app.auth import get_current_user, require_roles
from app.database import db

router = APIRouter(prefix="/api/feenest", tags=["FeeNest"])
OFFICE = ["Super Admin", "Principal", "Accountant"]


def _fail(code: int, data: Any):
    msg = data.get("error") if isinstance(data, dict) else str(data)
    raise HTTPException(status_code=code if code >= 400 else 502, detail=msg if isinstance(msg, str) else str(msg))


@router.get("/status")
async def status(current_user: Dict[str, Any] = Depends(require_roles(OFFICE))) -> Dict[str, Any]:
    if not feenest.configured():
        return {"connected": False, "message": feenest.NOT_CONNECTED}
    code, data = await feenest.call("GET", "/api/v1/students/?page=1")
    ok = code == 200
    cf = feenest.conf()
    return {"connected": ok, "url": cf["url"],
            "office_url": f"{cf['url']}/c/{cf['college']}/login/",
            "students_in_feenest": len(data.get("students", [])) if ok else None,
            "message": "Connected" if ok else (data.get("error") if isinstance(data, dict) else "Error")}


@router.post("/sync")
async def sync(current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Accountant"]))) -> Dict[str, Any]:
    if not feenest.configured():
        raise HTTPException(503, feenest.NOT_CONNECTED)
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
    c2, hist = await feenest.call("GET", f"/api/v1/students/{_reg(current_user)}/payments/")
    data["payments"] = hist.get("payments", []) if c2 == 200 else []
    return data


# Paying happens right here in the ERP: FeeNest gives the college's UPI QR / bank details, the student pays
# in their own UPI or bank app straight to the college, then types the UTR. The accounts office checks it in FeeNest.
def _reg(user: Dict[str, Any]) -> str:
    sid = str(user.get("student_id") or "")
    if user.get("role") not in ("Student", "Parent") or not re.fullmatch(r"[A-Za-z0-9-]{3,20}", sid):
        raise HTTPException(403, "Only students and parents can pay fees.")
    return quote(sid)


def _pid(pid: str) -> str:
    if not re.fullmatch(r"[0-9a-fA-F-]{32,36}", pid):
        raise HTTPException(404, "No such payment.")
    return pid


@router.post("/my-fees/pay")
async def start_pay(body: Dict[str, Any] = Body(...), current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    reg = _reg(current_user)
    dues = body.get("dues") or {}
    if not isinstance(dues, dict) or not dues:
        raise HTTPException(400, "Select at least one fee.")
    code, data = await feenest.call("POST", f"/api/v1/students/{reg}/pay/",
                                    {"method": "bank" if body.get("method") == "bank" else "upi", "dues": dues})
    if code != 201:
        _fail(code, data)
    return data


@router.get("/my-fees/payments/{pid}")
async def payment(pid: str, current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    code, data = await feenest.call("GET", f"/api/v1/students/{_reg(current_user)}/payments/{_pid(pid)}/")
    if code != 200:
        _fail(code, data)
    return data


@router.post("/my-fees/payments/{pid}")
async def payment_update(pid: str, body: Dict[str, Any] = Body(...), current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    send = {"cancel": True} if body.get("cancel") else {"utr": str(body.get("utr", ""))[:30]}
    code, data = await feenest.call("POST", f"/api/v1/students/{_reg(current_user)}/payments/{_pid(pid)}/", send)
    if code != 200:
        _fail(code, data)
    return data


@router.get("/my-fees/payments/{pid}/receipt")
async def receipt(pid: str, current_user: Dict[str, Any] = Depends(get_current_user)) -> Response:
    code, content, ctype = await feenest.get_raw(f"/api/v1/students/{_reg(current_user)}/payments/{_pid(pid)}/receipt/")
    if code != 200 or "pdf" not in ctype:
        raise HTTPException(404, "The receipt is ready after the college confirms the payment.")
    return Response(content, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="receipt-{pid[:8]}.pdf"'})


@router.get("/waiting")
async def waiting(current_user: Dict[str, Any] = Depends(require_roles(OFFICE))) -> Dict[str, Any]:
    code, data = await feenest.call("GET", "/api/v1/payments/waiting/")
    if code != 200:
        _fail(code, data)
    return data


@router.post("/waiting/{pid}")
async def check(pid: str, body: Dict[str, Any] = Body(...),
                current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Accountant"]))) -> Dict[str, Any]:
    action = body.get("action")
    if action not in ("confirm", "reject"):
        raise HTTPException(400, 'action must be "confirm" or "reject"')
    code, data = await feenest.call("POST", f"/api/v1/payments/{_pid(pid)}/check/",
                                    {"action": action, "reason": str(body.get("reason", ""))[:200], "by": current_user.get("name", "")})
    if code != 200:
        _fail(code, data)
    return data
