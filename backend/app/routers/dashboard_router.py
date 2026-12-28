from typing import Any, Dict
from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.database import db

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

DEPTS = ["CSE", "ECE", "EEE", "MECH", "CIVIL", "IT", "AI&DS"]


@router.get("/overview")
async def get_dashboard_overview(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    cfg = await db.collection("settings").find_one({"_id": "sys-config"}) or {}

    all_students = await db.collection("students").find_list()
    all_faculty = await db.collection("faculty").find_list()
    notices = await db.collection("notices").find_list()
    events = await db.collection("events").find_list()
    placements = await db.collection("placements").find_list()
    all_fees = await db.collection("fees").find_list()
    all_attendance = await db.collection("attendance").find_list()

    # Each role sees only its own slice: a student or parent sees one student,
    # an HOD or faculty member sees their department, office roles see the college.
    role = current_user.get("role", "")
    own_id = current_user.get("student_id")
    dept_scope = current_user.get("department") if role in ("HOD", "Faculty") else None
    if role in ("Student", "Parent"):
        students = [s for s in all_students if s.get("student_id") == own_id]
        fees = [f for f in all_fees if f.get("student_id") == own_id]
        attendance_rows = [a for a in all_attendance if a.get("student_id") == own_id]
        dept_scope = students[0].get("department") if students else current_user.get("department")
        faculty = [f for f in all_faculty if f.get("department") == dept_scope]
        scope_label = students[0].get("name", "My child") if students else "My account"
    elif dept_scope:
        students = [s for s in all_students if s.get("department") == dept_scope]
        fees = [f for f in all_fees if f.get("department") == dept_scope]
        attendance_rows = [a for a in all_attendance if a.get("department") == dept_scope]
        faculty = [f for f in all_faculty if f.get("department") == dept_scope]
        scope_label = f"{dept_scope} Department"
    else:
        students, fees, attendance_rows, faculty = all_students, all_fees, all_attendance, all_faculty
        scope_label = "Whole College"

    def is_pg(s: Dict[str, Any]) -> bool:
        return s.get("course", "B.Tech") not in ("B.Tech", "")

    pg_count = sum(1 for s in students if is_pg(s))
    ug_count = len(students) - pg_count
    total_students = len(students)

    def is_asst(f: Dict[str, Any]) -> bool:
        d = f.get("designation", "")
        return "Assistant" in d or "Asst" in d

    asst_count = sum(1 for f in faculty if is_asst(f))
    prof_count = sum(1 for f in faculty if "Professor" in f.get("designation", "") and not is_asst(f))
    total_faculty = len(faculty)

    fee_collected_inr = round(sum(max(0.0, float(f.get("paid_amount", 0) or 0)) for f in fees), 2)
    fee_target_inr = round(sum(max(0.0, float(f.get("amount", 0) or 0)) for f in fees), 2)
    fee_pct = round(min(100.0, fee_collected_inr / fee_target_inr * 100), 1) if fee_target_inr else 0.0
    fee_due_inr = max(0.0, round(fee_target_inr - fee_collected_inr, 2))

    def dept_ok(p: Dict[str, Any]) -> bool:
        return not dept_scope or dept_scope in str(p.get("eligible_depts", ""))

    scoped_placements = [p for p in placements if dept_ok(p)]
    total_offers = sum(int(p.get("offers_count", 0) or 0) for p in scoped_placements)
    highest_lpa = max([0.0] + [float(p.get("package_lpa", 0) or 0) for p in scoped_placements])

    dept_stats = []
    for d in ([dept_scope] if dept_scope else DEPTS):
        d_students = [s for s in students if s.get("department") == d]
        d_att = [a for a in attendance_rows if a.get("department") == d]
        cg = [float(s.get("cgpa", 0) or 0) for s in d_students if s.get("cgpa")]
        perf_val = round(min(100, sum(cg) / len(cg) * 10)) if cg else 0
        ap = [float(s.get("attendance_pct", 0) or 0) for s in d_students if s.get("attendance_pct") is not None]
        att_val = round(sum(ap) / len(ap)) if ap else 0
        if d_att:
            present = sum(1 for a in d_att if a.get("status") == "Present") / len(d_att) * 100
            att_val = round(present) if not ap else round(att_val * 0.7 + present * 0.3)
        dept_stats.append({"department": d, "performance": perf_val, "attendance": att_val})

    cat_totals: Dict[str, float] = {"Tuition": 0.0, "Hostel": 0.0, "Transport": 0.0, "Exams": 0.0}
    for f in fees:
        cat = f.get("category", "Tuition")
        cat_totals[cat if cat in cat_totals else "Tuition"] += float(f.get("paid_amount", 0) or 0)
    total_fee_sum = sum(cat_totals.values())
    colors = {"Tuition": "#A82424", "Hostel": "#131E3A", "Transport": "#D97706", "Exams": "#94A3B8"}
    fee_breakdown = [
        {"name": k, "value": round(v / total_fee_sum * 100) if total_fee_sum else 0, "amount": v, "color": colors[k]}
        for k, v in cat_totals.items()
    ]

    from datetime import date
    today = date.today().isoformat()
    todays = [a for a in attendance_rows if str(a.get("date", "")) == today]
    if todays:
        todays_att = round(sum(1 for a in todays if a.get("status") == "Present") / len(todays) * 100, 1)
    else:
        ap_all = [float(s.get("attendance_pct", 0) or 0) for s in students if s.get("attendance_pct") is not None]
        todays_att = round(sum(ap_all) / len(ap_all), 1) if ap_all else 0.0

    fee_collected_cr = round(fee_collected_inr / 10_000_000, 2)
    fee_target_cr = round(fee_target_inr / 10_000_000, 2)

    return {
        "college": {
            "name": cfg.get("college_name", "SREE VENKATESWARA COLLEGE OF ENGINEERING"),
            "short_name": cfg.get("short_name", "SVCN COLLEGE"),
            "subtitle": "SVCN Main Academic Block • Nellore Campus (Autonomous)",
            "accreditation": cfg.get("accreditation", "NAAC Accredited 'A' • NBA Accredited"),
            "academic_year": cfg.get("academic_year", "2026-27"),
            "semester": cfg.get("semester", "Odd Semester"),
            "campus_status": cfg.get("campus_status", "Active"),
            "todays_attendance_pct": todays_att,
            "working_day_label": cfg.get("working_day_label", "Regular Working Day"),
        },
        "kpis": {
            "total_students": total_students,
            "ug_students": ug_count,
            "pg_students": pg_count,
            "student_growth": "",
            "scope_label": scope_label,
            "fee_collected_inr": fee_collected_inr,
            "fee_target_inr": fee_target_inr,
            "fee_due_inr": fee_due_inr,
            "placement_drives": len(scoped_placements),
            "total_faculty": total_faculty,
            "professors": prof_count,
            "asst_professors": asst_count,
            "fee_collected_cr": fee_collected_cr,
            "fee_target_cr": fee_target_cr,
            "fee_pct": fee_pct,
            "placement_offers": total_offers,
            "highest_lpa": highest_lpa,
            "placement_pct": None,
        },
        "dept_stats": dept_stats,
        "fee_breakdown": fee_breakdown,
        "recent_notices": notices[:5],
        "upcoming_events": events[:5],
    }
