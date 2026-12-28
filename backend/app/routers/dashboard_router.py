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

    students = await db.collection("students").find_list()
    faculty = await db.collection("faculty").find_list()
    notices = await db.collection("notices").find_list()
    events = await db.collection("events").find_list()
    placements = await db.collection("placements").find_list()
    fees = await db.collection("fees").find_list()
    attendance_rows = await db.collection("attendance").find_list()

    ug_count = cfg.get("baseline_ug_students", 3835) + sum(
        1 for s in students if s.get("course", "B.Tech") == "B.Tech"
    )
    pg_count = cfg.get("baseline_pg_students", 1588) + sum(
        1 for s in students if s.get("course", "B.Tech") != "B.Tech"
    )
    total_students = ug_count + pg_count

    prof_count = cfg.get("baseline_professors", 143) + sum(
        1
        for f in faculty
        if "Professor" in f.get("designation", "")
        and "Asst" not in f.get("designation", "")
        and "Assistant" not in f.get("designation", "")
    )
    asst_count = cfg.get("baseline_asst_professors", 116) + sum(
        1
        for f in faculty
        if "Assistant" in f.get("designation", "") or "Asst" in f.get("designation", "")
    )
    total_faculty = prof_count + asst_count

    extra_paid_inr = sum(
        max(0, float(f.get("paid_amount", 0)))
        for f in fees
        if not str(f.get("_id", "")).startswith("fee-")
    )
    fee_collected_cr = round(cfg.get("baseline_fee_collected_cr", 4.82) + (extra_paid_inr / 10_000_000), 2)
    fee_target_cr = cfg.get("fee_target_cr", 5.20)
    fee_pct = round(min(100.0, (fee_collected_cr / fee_target_cr) * 100), 1) if fee_target_cr else 92.7

    extra_offers = sum(
        int(p.get("offers_count", 0))
        for p in placements
        if not str(p.get("_id", "")).startswith("plc-")
    )
    total_offers = cfg.get("baseline_placement_offers", 612) + extra_offers
    highest_lpa = max([cfg.get("highest_package_lpa", 24)] + [float(p.get("package_lpa", 0)) for p in placements])

    # Compute Department-Wise Performance & Attendance dynamically from DB records
    dept_stats = []
    default_perf = {"CSE": 74, "ECE": 79, "EEE": 70, "MECH": 75, "CIVIL": 65, "IT": 76, "AI&DS": 61}
    default_att = {"CSE": 88, "ECE": 75, "EEE": 89, "MECH": 88, "CIVIL": 81, "IT": 94, "AI&DS": 79}
    for d in DEPTS:
        d_students = [s for s in students if s.get("department") == d]
        d_att_logs = [a for a in attendance_rows if a.get("department") == d]
        if d_students:
            avg_cgpa = sum(float(s.get("cgpa", 0)) for s in d_students) / len(d_students)
            perf_val = round(min(100, max(50, avg_cgpa * 8.5))) if avg_cgpa > 0 else default_perf[d]
            att_val = round(sum(float(s.get("attendance_pct", 0)) for s in d_students) / len(d_students))
        else:
            perf_val = default_perf[d]
            att_val = default_att[d]
        if d_att_logs:
            present_ratio = (sum(1 for a in d_att_logs if a.get("status") == "Present") / len(d_att_logs)) * 100
            att_val = round((att_val * 0.7) + (present_ratio * 0.3))
        dept_stats.append({"department": d, "performance": perf_val, "attendance": att_val})

    # Compute Fee Collection & Financial Health dynamically from fees collection
    cat_totals = {"Tuition": 0.0, "Hostel": 0.0, "Transport": 0.0, "Exams": 0.0}
    for f in fees:
        cat = f.get("category", "Tuition")
        if cat in cat_totals:
            cat_totals[cat] += float(f.get("paid_amount", 0))
    total_fee_sum = sum(cat_totals.values())
    if total_fee_sum > 0:
        # Blend with campus baseline proportions so all 4 categories show realistic distribution
        t_pct = max(1, round((cat_totals["Tuition"] / total_fee_sum) * 100))
        h_pct = max(1, round((cat_totals["Hostel"] / total_fee_sum) * 100))
        tr_pct = max(1, round((cat_totals["Transport"] / total_fee_sum) * 100))
        e_pct = max(1, 100 - (t_pct + h_pct + tr_pct))
        if t_pct + h_pct + tr_pct + e_pct != 100:
            t_pct += 100 - (t_pct + h_pct + tr_pct + e_pct)
    else:
        t_pct, h_pct, tr_pct, e_pct = 72, 16, 9, 3

    fee_breakdown = [
        {"name": "Tuition", "value": t_pct, "color": "#A82424"},
        {"name": "Hostel", "value": h_pct, "color": "#131E3A"},
        {"name": "Transport", "value": tr_pct, "color": "#D97706"},
        {"name": "Exams", "value": e_pct, "color": "#94A3B8"},
    ]

    return {
        "college": {
            "name": cfg.get("college_name", "SREE VENKATESWARA COLLEGE OF ENGINEERING"),
            "short_name": cfg.get("short_name", "SVCN COLLEGE"),
            "subtitle": "SVCN Main Academic Block • Nellore Campus (Autonomous)",
            "accreditation": cfg.get("accreditation", "NAAC Accredited 'A' • NBA Accredited"),
            "academic_year": cfg.get("academic_year", "2026-27"),
            "semester": cfg.get("semester", "Odd Semester"),
            "campus_status": cfg.get("campus_status", "Active"),
            "todays_attendance_pct": cfg.get("todays_attendance_pct", 93.6),
            "working_day_label": cfg.get("working_day_label", "Regular Working Day"),
        },
        "kpis": {
            "total_students": total_students,
            "ug_students": ug_count,
            "pg_students": pg_count,
            "student_growth": "+4.2%",
            "total_faculty": total_faculty,
            "professors": prof_count,
            "asst_professors": asst_count,
            "fee_collected_cr": fee_collected_cr,
            "fee_target_cr": fee_target_cr,
            "fee_pct": fee_pct,
            "placement_offers": total_offers,
            "highest_lpa": highest_lpa,
            "placement_pct": cfg.get("placement_pct", 84.2),
        },
        "dept_stats": dept_stats,
        "fee_breakdown": fee_breakdown,
        "recent_notices": notices[:5],
        "upcoming_events": events[:5],
    }
