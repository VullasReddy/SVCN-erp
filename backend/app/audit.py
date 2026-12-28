from datetime import datetime
from typing import Any, Dict
from app.database import db


async def log_audit(
    actor_email: str,
    actor_role: str,
    action: str,
    target: str,
    details: str = "",
) -> None:
    await db.collection("audit_logs").insert_one({
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "actor_email": actor_email,
        "actor_role": actor_role,
        "action": action,
        "target": target,
        "details": details,
    })
