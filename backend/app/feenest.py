"""Talks to FeeNest, the college's fee software, over its API (FEENEST_URL / FEENEST_API_KEY in .env).
ERP students are copied to FeeNest; fees, dues and payments live in FeeNest. Money goes straight to the college."""
import os
import re
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

import httpx

from app.config import settings

NOT_CONNECTED = "FeeNest is not connected yet. In the feenest folder, double-click connect_svcn_erp.bat"
SEM_YEAR = {"I": 1, "II": 1, "III": 2, "IV": 2, "V": 3, "VI": 3, "VII": 4, "VIII": 4}


# If .env has no FeeNest lines, the key file made by FeeNest's connect_svcn_erp.bat is read instead.
# Default place: the feenest folder next to this svcn-erp folder (Documents\feenest\svcn_api_key.txt).
KEY_FILE = Path(os.getenv("FEENEST_KEY_FILE", "") or Path(__file__).resolve().parents[3] / "feenest" / "svcn_api_key.txt")


def conf() -> Dict[str, str]:
    c = {"url": settings.FEENEST_URL, "key": settings.FEENEST_API_KEY, "college": settings.FEENEST_COLLEGE or "svcn"}
    if not c["key"] and KEY_FILE.is_file():
        vals = {}
        for line in KEY_FILE.read_text(encoding="utf-8", errors="ignore").splitlines():
            k, _, v = line.partition("=")
            vals[k.strip()] = v.strip()
        c = {"url": vals.get("FEENEST_URL", "").rstrip("/"), "key": vals.get("FEENEST_API_KEY", ""),
             "college": vals.get("FEENEST_COLLEGE", "svcn")}
    return c


def configured() -> bool:
    c = conf()
    return bool(c["url"] and c["key"])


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
    cf = conf()
    if not (cf["url"] and cf["key"]):
        return 503, {"error": NOT_CONNECTED}
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            r = await c.request(method, cf["url"] + path, json=body,
                                headers={"Authorization": f"Bearer {cf['key']}"})
        try:
            return r.status_code, r.json()
        except ValueError:
            return r.status_code, {"error": f"FeeNest answered {r.status_code}"}
    except httpx.HTTPError as e:
        return 502, {"error": f"Cannot reach FeeNest at {cf['url']}. Is FeeNest running? ({type(e).__name__})"}


async def get_raw(path: str) -> Tuple[int, bytes, str]:
    cf = conf()
    if not (cf["url"] and cf["key"]):
        return 503, b"", ""
    try:
        async with httpx.AsyncClient(timeout=20) as c:
            r = await c.get(cf["url"] + path, headers={"Authorization": f"Bearer {cf['key']}"})
        return r.status_code, r.content, r.headers.get("content-type", "")
    except httpx.HTTPError:
        return 502, b"", ""


async def push_student(s: Dict[str, Any]) -> Tuple[int, Any]:
    return await call("POST", "/api/v1/students/", to_feenest(s))


async def push_quietly(s: Dict[str, Any]) -> None:
    if configured():
        try:
            await push_student(s)
        except Exception:
            pass
