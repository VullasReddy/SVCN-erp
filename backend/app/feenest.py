"""Talks to FeeNest, the college's fee software, over its API (FEENEST_URL / FEENEST_API_KEY in .env).
ERP students are copied to FeeNest; fees, dues and payments live in FeeNest. Money goes straight to the college."""
import re
from typing import Any, Dict, Optional, Tuple

import httpx

from app.config import settings

SEM_YEAR = {"I": 1, "II": 1, "III": 2, "IV": 2, "V": 3, "VI": 3, "VII": 4, "VIII": 4}


def configured() -> bool:
    return bool(settings.FEENEST_URL and settings.FEENEST_API_KEY)


def _phone(v: Any) -> str:
    d = re.sub(r"\D", "", str(v or ""))
    return d[-10:] if len(d) >= 10 else ""


def to_feenest(s: Dict[str, Any]) -> Dict[str, Any]:
    sem = str(s.get("semester", "")).strip().upper().replace("SEM", "").strip()
    return {
        "reg_no": str(s.get("student_id", "")).strip().upper(),
        "name": s.get("name", ""),
        "course": f"{s.get('course', 'B.Tech')} {s.get('department', '')}".strip(),
        "year": SEM_YEAR.get(sem, 1),
        "section": str(s.get("section", ""))[:5],
        "phone": _phone(s.get("phone")),
        "email": s.get("email", "") or "",
        "parent_name": s.get("parent_name", "") or "",
        "parent_phone": _phone(s.get("parent_phone")),
        "active": str(s.get("status", "Active")) != "Inactive",
    }


async def call(method: str, path: str, body: Optional[dict] = None) -> Tuple[int, Any]:
    if not configured():
        return 503, {"error": "FeeNest is not connected. Add FEENEST_URL and FEENEST_API_KEY to backend/.env"}
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            r = await c.request(method, settings.FEENEST_URL + path, json=body,
                                headers={"Authorization": f"Bearer {settings.FEENEST_API_KEY}"})
        try:
            return r.status_code, r.json()
        except ValueError:
            return r.status_code, {"error": f"FeeNest answered {r.status_code}"}
    except httpx.HTTPError as e:
        return 502, {"error": f"Cannot reach FeeNest at {settings.FEENEST_URL}: {type(e).__name__}"}


async def push_student(s: Dict[str, Any]) -> Tuple[int, Any]:
    return await call("POST", "/api/v1/students/", to_feenest(s))


async def push_quietly(s: Dict[str, Any]) -> None:
    if configured():
        try:
            await push_student(s)
        except Exception:
            pass
