from app import feenest
import csv
import io
from datetime import datetime
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.auth import get_current_user, require_roles
from app.database import db


def _build_search_filter(
    q: Optional[str],
    search_fields: List[str],
    extra: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    filt: Dict[str, Any] = {}
    if extra:
        for k, v in extra.items():
            if v is not None and v != "" and v != "All":
                filt[k] = v
    if q and q.strip():
        pattern = {"$regex": q.strip(), "$options": "i"}
        filt["$or"] = [{f: pattern} for f in search_fields]
    return filt


# ---------------- STUDENTS ----------------
class StudentPayload(BaseModel):
    student_id: str = Field(..., min_length=3)
    admission_number: str = Field(..., min_length=3)
    name: str = Field(..., min_length=2)
    photo: str = ""
    department: str = Field(..., min_length=2)
    course: str = "B.Tech"
    academic_year: str = "2026-27"
    semester: str = "V"
    section: str = "A"
    email: str = Field(..., min_length=5)
    phone: str = Field(..., min_length=8)
    parent_name: str = Field(..., min_length=2)
    parent_phone: str = Field(..., min_length=8)
    address: str = Field(..., min_length=4)
    attendance_pct: float = 90.0
    cgpa: float = 8.0
    fee_status: str = "Paid"
    fee_due: float = 0.0


students_router = APIRouter(prefix="/api/students", tags=["Student Directory"])


@students_router.get("")
async def list_students(
    q: Optional[str] = None,
    department: Optional[str] = None,
    semester: Optional[str] = None,
    fee_status: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    extra: Dict[str, Any] = {"department": department, "semester": semester, "fee_status": fee_status}
    if current_user["role"] in ("Student", "Parent") and current_user.get("student_id"):
        extra["student_id"] = current_user["student_id"]
    filt = _build_search_filter(q, ["student_id", "admission_number", "name", "department", "email", "parent_name"], extra)
    return await db.collection("students").find_list(filt)


@students_router.get("/{item_id}")
async def get_student(item_id: str, current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    doc = await db.collection("students").find_one({"_id": item_id})
    if not doc:
        doc = await db.collection("students").find_one({"student_id": item_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Student not found")
    return doc


@students_router.post("", status_code=status.HTTP_201_CREATED)
async def create_student(
    payload: StudentPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Accountant"])),
) -> Dict[str, Any]:
    existing = await db.collection("students").find_one({"student_id": payload.student_id.strip()})
    if existing:
        raise HTTPException(status_code=409, detail="Student ID already exists")
    doc = payload.model_dump()
    if not doc["photo"]:
        doc["photo"] = f"https://api.dicebear.com/9.x/avataaars/svg?seed={doc['student_id']}"
    doc["attendance_history"] = []
    doc["fee_history"] = []
    doc["exam_results"] = []
    saved = await db.collection("students").insert_one(doc)
    await feenest.push_quietly(saved)
    return saved


@students_router.put("/{item_id}")
async def update_student(
    item_id: str,
    payload: StudentPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Accountant"])),
) -> Dict[str, Any]:
    ok = await db.collection("students").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Student not found")
    saved = await db.collection("students").find_one({"_id": item_id})
    if saved:
        await feenest.push_quietly(saved)
    return saved  # type: ignore


@students_router.delete("/{item_id}")
async def delete_student(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("students").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"status": "deleted"}


# ---------------- FACULTY ----------------
class FacultyPayload(BaseModel):
    employee_id: str = Field(..., min_length=3)
    name: str = Field(..., min_length=2)
    department: str
    designation: str
    qualification: str = "M.Tech"
    experience_years: int = 5
    email: str
    phone: str
    status: str = "Active"


faculty_router = APIRouter(prefix="/api/faculty", tags=["Faculty & Staff"])


@faculty_router.get("")
async def list_faculty(
    q: Optional[str] = None,
    department: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    filt = _build_search_filter(q, ["employee_id", "name", "department", "designation", "email"], {"department": department})
    return await db.collection("faculty").find_list(filt)


@faculty_router.post("", status_code=status.HTTP_201_CREATED)
async def create_faculty(
    payload: FacultyPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD"])),
) -> Dict[str, Any]:
    return await db.collection("faculty").insert_one(payload.model_dump())


@faculty_router.put("/{item_id}")
async def update_faculty(
    item_id: str,
    payload: FacultyPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD"])),
) -> Dict[str, Any]:
    ok = await db.collection("faculty").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Faculty not found")
    return await db.collection("faculty").find_one({"_id": item_id})  # type: ignore


@faculty_router.delete("/{item_id}")
async def delete_faculty(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("faculty").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Faculty not found")
    return {"status": "deleted"}


# ---------------- ATTENDANCE ----------------
class AttendancePayload(BaseModel):
    date: str
    department: str
    semester: str
    section: str = "A"
    subject: str
    student_id: str
    student_name: str
    status: str = "Present"
    marked_by: str = ""


class BulkAttendanceItem(BaseModel):
    student_id: str
    student_name: str
    status: str


class BulkAttendancePayload(BaseModel):
    date: str
    department: str
    semester: str
    section: str = "A"
    subject: str
    records: List[BulkAttendanceItem]


attendance_router = APIRouter(prefix="/api/attendance", tags=["Attendance Tracker"])


@attendance_router.get("")
async def list_attendance(
    q: Optional[str] = None,
    department: Optional[str] = None,
    date: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    extra: Dict[str, Any] = {"department": department, "date": date}
    if current_user["role"] in ("Student", "Parent") and current_user.get("student_id"):
        extra["student_id"] = current_user["student_id"]
    filt = _build_search_filter(q, ["student_id", "student_name", "subject", "department"], extra)
    return await db.collection("attendance").find_list(filt)


@attendance_router.post("", status_code=status.HTTP_201_CREATED)
async def mark_attendance(
    payload: AttendancePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    doc = payload.model_dump()
    if not doc["marked_by"]:
        doc["marked_by"] = current_user["name"]
    return await db.collection("attendance").insert_one(doc)


@attendance_router.post("/bulk", status_code=status.HTTP_201_CREATED)
async def mark_attendance_bulk(
    payload: BulkAttendancePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    created = []
    for item in payload.records:
        doc = {
            "date": payload.date,
            "department": payload.department,
            "semester": payload.semester,
            "section": payload.section,
            "subject": payload.subject,
            "student_id": item.student_id,
            "student_name": item.student_name,
            "status": item.status,
            "marked_by": current_user["name"],
        }
        created.append(await db.collection("attendance").insert_one(doc))
    return {"inserted": len(created)}


@attendance_router.put("/{item_id}")
async def update_attendance(
    item_id: str,
    payload: AttendancePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    ok = await db.collection("attendance").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Record not found")
    return await db.collection("attendance").find_one({"_id": item_id})  # type: ignore


@attendance_router.delete("/{item_id}")
async def delete_attendance(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("attendance").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"status": "deleted"}


# ---------------- EXAMS ----------------
class ExamPayload(BaseModel):
    exam_code: str
    title: str
    department: str
    semester: str
    subject_code: str
    subject_name: str
    exam_date: str
    session: str = "FN (10:00 AM - 01:00 PM)"
    room: str = "Block A"
    status: str = "Scheduled"


exams_router = APIRouter(prefix="/api/exams", tags=["Exams & Grading"])


@exams_router.get("")
async def list_exams(
    q: Optional[str] = None,
    department: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    filt = _build_search_filter(q, ["exam_code", "title", "subject_name", "subject_code", "department"], {"department": department})
    return await db.collection("exams").find_list(filt)


@exams_router.post("", status_code=status.HTTP_201_CREATED)
async def create_exam(
    payload: ExamPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    return await db.collection("exams").insert_one(payload.model_dump())


@exams_router.put("/{item_id}")
async def update_exam(
    item_id: str,
    payload: ExamPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    ok = await db.collection("exams").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Exam not found")
    return await db.collection("exams").find_one({"_id": item_id})  # type: ignore


@exams_router.delete("/{item_id}")
async def delete_exam(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("exams").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Exam not found")
    return {"status": "deleted"}


# ---------------- TIMETABLES ----------------
class TimetablePayload(BaseModel):
    department: str
    semester: str
    section: str = "A"
    day: str
    slot: str
    subject: str
    faculty: str
    room: str


timetables_router = APIRouter(prefix="/api/timetables", tags=["Timetables"])


@timetables_router.get("")
async def list_timetables(
    q: Optional[str] = None,
    department: Optional[str] = None,
    day: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    filt = _build_search_filter(q, ["subject", "faculty", "room", "department"], {"department": department, "day": day})
    return await db.collection("timetables").find_list(filt)


@timetables_router.post("", status_code=status.HTTP_201_CREATED)
async def create_timetable(
    payload: TimetablePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    return await db.collection("timetables").insert_one(payload.model_dump())


@timetables_router.put("/{item_id}")
async def update_timetable(
    item_id: str,
    payload: TimetablePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    ok = await db.collection("timetables").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Timetable slot not found")
    return await db.collection("timetables").find_one({"_id": item_id})  # type: ignore


@timetables_router.delete("/{item_id}")
async def delete_timetable(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD"])),
) -> Dict[str, str]:
    ok = await db.collection("timetables").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Timetable slot not found")
    return {"status": "deleted"}


# ---------------- COURSES & SYLLABUS ----------------
class CoursePayload(BaseModel):
    course_code: str
    title: str
    department: str
    semester: str
    credits: int = 3
    faculty: str
    units_completed: int = 0
    total_units: int = 5
    regulation: str = "SVCN-R23"


courses_router = APIRouter(prefix="/api/courses", tags=["Syllabus & Courses"])


@courses_router.get("")
async def list_courses(
    q: Optional[str] = None,
    department: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    filt = _build_search_filter(q, ["course_code", "title", "faculty", "department"], {"department": department})
    return await db.collection("courses").find_list(filt)


@courses_router.post("", status_code=status.HTTP_201_CREATED)
async def create_course(
    payload: CoursePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    return await db.collection("courses").insert_one(payload.model_dump())


@courses_router.put("/{item_id}")
async def update_course(
    item_id: str,
    payload: CoursePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty"])),
) -> Dict[str, Any]:
    ok = await db.collection("courses").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Course not found")
    return await db.collection("courses").find_one({"_id": item_id})  # type: ignore


@courses_router.delete("/{item_id}")
async def delete_course(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD"])),
) -> Dict[str, str]:
    ok = await db.collection("courses").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Course not found")
    return {"status": "deleted"}


# ---------------- PLACEMENTS ----------------
class PlacementPayload(BaseModel):
    company: str
    role: str
    package_lpa: float
    drive_date: str
    eligible_depts: str
    offers_count: int = 0
    status: str = "Upcoming"


placements_router = APIRouter(prefix="/api/placements", tags=["Placements & Training"])


@placements_router.get("")
async def list_placements(
    q: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    filt = _build_search_filter(q, ["company", "role", "eligible_depts"], {"status": status_filter})
    return await db.collection("placements").find_list(filt)


@placements_router.post("", status_code=status.HTTP_201_CREATED)
async def create_placement(
    payload: PlacementPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD"])),
) -> Dict[str, Any]:
    return await db.collection("placements").insert_one(payload.model_dump())


@placements_router.put("/{item_id}")
async def update_placement(
    item_id: str,
    payload: PlacementPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD"])),
) -> Dict[str, Any]:
    ok = await db.collection("placements").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Placement drive not found")
    return await db.collection("placements").find_one({"_id": item_id})  # type: ignore


@placements_router.delete("/{item_id}")
async def delete_placement(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("placements").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Placement drive not found")
    return {"status": "deleted"}


# ---------------- FEES ----------------
class FeePayload(BaseModel):
    receipt_no: str = ""
    student_id: str
    student_name: str
    department: str
    category: str = "Tuition"
    amount: float
    paid_amount: float
    due_date: str
    payment_date: str = ""
    mode: str = "UPI"
    status: str = "Paid"


fees_router = APIRouter(prefix="/api/fees", tags=["Fee Management"])


@fees_router.get("")
async def list_fees(
    q: Optional[str] = None,
    category: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    extra: Dict[str, Any] = {"category": category, "status": status_filter}
    if current_user["role"] in ("Student", "Parent") and current_user.get("student_id"):
        extra["student_id"] = current_user["student_id"]
    filt = _build_search_filter(q, ["receipt_no", "student_id", "student_name", "department"], extra)
    return await db.collection("fees").find_list(filt)


@fees_router.post("", status_code=status.HTTP_201_CREATED)
async def create_fee(
    payload: FeePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Accountant"])),
) -> Dict[str, Any]:
    doc = payload.model_dump()
    if not doc["receipt_no"]:
        doc["receipt_no"] = f"SVCN-FEE-{datetime.now().strftime('%m%d%H%M')}"
    if not doc["payment_date"] and doc["paid_amount"] > 0:
        doc["payment_date"] = datetime.now().strftime("%Y-%m-%d")
    if doc["paid_amount"] >= doc["amount"]:
        doc["status"] = "Paid"
    elif doc["paid_amount"] > 0:
        doc["status"] = "Partial"
    else:
        doc["status"] = "Pending"
    created = await db.collection("fees").insert_one(doc)
    # Sync student fee status if student exists
    stu = await db.collection("students").find_one({"student_id": doc["student_id"]})
    if stu:
        due = max(0.0, float(doc["amount"]) - float(doc["paid_amount"]))
        await db.collection("students").update_one(
            {"_id": stu["_id"]},
            {"fee_status": doc["status"], "fee_due": due},
        )
    return created


@fees_router.put("/{item_id}")
async def update_fee(
    item_id: str,
    payload: FeePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Accountant"])),
) -> Dict[str, Any]:
    doc = payload.model_dump()
    if doc["paid_amount"] >= doc["amount"]:
        doc["status"] = "Paid"
    elif doc["paid_amount"] > 0:
        doc["status"] = "Partial"
    else:
        doc["status"] = "Pending"
    ok = await db.collection("fees").update_one({"_id": item_id}, doc)
    if not ok:
        raise HTTPException(status_code=404, detail="Fee record not found")
    return await db.collection("fees").find_one({"_id": item_id})  # type: ignore


@fees_router.delete("/{item_id}")
async def delete_fee(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("fees").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Fee record not found")
    return {"status": "deleted"}


# ---------------- NOTICES & EVENTS ----------------
class NoticePayload(BaseModel):
    date: str = ""
    title: str
    category: str = "General"
    target: str = "All Batches"
    status: str = "Active"
    description: str = ""


notices_router = APIRouter(prefix="/api/notices", tags=["Notices & Circulars"])


@notices_router.get("")
async def list_notices(
    q: Optional[str] = None,
    category: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    filt = _build_search_filter(q, ["title", "category", "target", "description"], {"category": category})
    return await db.collection("notices").find_list(filt)


@notices_router.post("", status_code=status.HTTP_201_CREATED)
async def create_notice(
    payload: NoticePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD", "Faculty", "Accountant"])),
) -> Dict[str, Any]:
    doc = payload.model_dump()
    if not doc["date"]:
        doc["date"] = datetime.now().strftime("%b %d, %Y")
    return await db.collection("notices").insert_one(doc)


@notices_router.put("/{item_id}")
async def update_notice(
    item_id: str,
    payload: NoticePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD"])),
) -> Dict[str, Any]:
    ok = await db.collection("notices").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Notice not found")
    return await db.collection("notices").find_one({"_id": item_id})  # type: ignore


@notices_router.delete("/{item_id}")
async def delete_notice(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("notices").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Notice not found")
    return {"status": "deleted"}


# ---------------- HOSTEL & TRANSPORT ----------------
class HostelTransportPayload(BaseModel):
    type: str = "Hostel"
    code: str
    name: str
    capacity: int = 4
    occupied: int = 0
    warden_or_driver: str
    route_or_block: str
    fee_annual: float = 52000
    status: str = "Active"


hostel_router = APIRouter(prefix="/api/hostel-transport", tags=["Hostel & Transport"])


@hostel_router.get("")
async def list_hostel_transport(
    q: Optional[str] = None,
    type_filter: Optional[str] = Query(None, alias="type"),
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    filt = _build_search_filter(q, ["code", "name", "warden_or_driver", "route_or_block"], {"type": type_filter})
    return await db.collection("hostel_transport").find_list(filt)


@hostel_router.post("", status_code=status.HTTP_201_CREATED)
async def create_hostel_transport(
    payload: HostelTransportPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Accountant"])),
) -> Dict[str, Any]:
    return await db.collection("hostel_transport").insert_one(payload.model_dump())


@hostel_router.put("/{item_id}")
async def update_hostel_transport(
    item_id: str,
    payload: HostelTransportPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Accountant"])),
) -> Dict[str, Any]:
    ok = await db.collection("hostel_transport").update_one({"_id": item_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Record not found")
    return await db.collection("hostel_transport").find_one({"_id": item_id})  # type: ignore


@hostel_router.delete("/{item_id}")
async def delete_hostel_transport(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("hostel_transport").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"status": "deleted"}


# ---------------- EVENTS, SETTINGS & REPORTS ----------------
class EventPayload(BaseModel):
    month: str
    day: str
    title: str
    subtitle: str
    location: str = "SVCN Campus"
    type: str = "Academic"


class SettingsPayload(BaseModel):
    academic_year: str
    semester: str
    campus_status: str
    working_day_label: str
    todays_attendance_pct: float
    fee_target_cr: float


system_router = APIRouter(prefix="/api", tags=["Events, Settings & Reports"])


@system_router.get("/events")
async def list_events(current_user: Dict[str, Any] = Depends(get_current_user)) -> List[Dict[str, Any]]:
    return await db.collection("events").find_list()


@system_router.post("/events", status_code=status.HTTP_201_CREATED)
async def create_event(
    payload: EventPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "HOD"])),
) -> Dict[str, Any]:
    return await db.collection("events").insert_one(payload.model_dump())


@system_router.delete("/events/{item_id}")
async def delete_event(
    item_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, str]:
    ok = await db.collection("events").delete_one({"_id": item_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"status": "deleted"}


@system_router.get("/settings")
async def get_settings(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    cfg = await db.collection("settings").find_one({"_id": "sys-config"})
    return cfg or {}


@system_router.put("/settings")
async def update_settings(
    payload: SettingsPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal"])),
) -> Dict[str, Any]:
    await db.collection("settings").update_one({"_id": "sys-config"}, payload.model_dump())
    return await db.collection("settings").find_one({"_id": "sys-config"})  # type: ignore


EXPORT_COLLECTIONS = {
    "students": ("SVCN Student Directory Report", ["student_id", "admission_number", "name", "department", "course", "semester", "section", "phone", "attendance_pct", "cgpa", "fee_status"]),
    "faculty": ("SVCN Faculty & Staff Report", ["employee_id", "name", "department", "designation", "qualification", "experience_years", "email", "phone", "status"]),
    "attendance": ("SVCN Attendance Report", ["date", "department", "semester", "section", "subject", "student_id", "student_name", "status", "marked_by"]),
    "exams": ("SVCN Examinations Report", ["exam_code", "title", "department", "semester", "subject_code", "subject_name", "exam_date", "room", "status"]),
    "fees": ("SVCN Fee Collection Report", ["receipt_no", "student_id", "student_name", "department", "category", "amount", "paid_amount", "payment_date", "status"]),
    "placements": ("SVCN Placements & Training Report", ["company", "role", "package_lpa", "drive_date", "eligible_depts", "offers_count", "status"]),
    "notices": ("SVCN Notices & Circulars", ["date", "title", "category", "target", "status"]),
    "hostel_transport": ("SVCN Hostel & Transport Report", ["type", "code", "name", "capacity", "occupied", "warden_or_driver", "fee_annual", "status"]),
    "books": ("SVCN Central Library Inventory", ["isbn", "title", "author", "category", "total_copies", "available_copies", "shelf"]),
    "library_transactions": ("SVCN Library Issue & Return Report", ["book_title", "isbn", "borrower_id", "borrower_name", "issue_date", "due_date", "fine_amount", "status"]),
    "applicants": ("SVCN Admissions Report", ["application_no", "name", "course_applied", "department_applied", "eapcet_rank", "verification_status", "status", "admission_number"]),
    "exam_marks": ("SVCN Examination Results Report", ["exam_code", "student_id", "student_name", "department", "subject_code", "internal", "external", "total", "grade", "status"]),
    "job_applications": ("SVCN Placement Applications Report", ["company_name", "job_title", "student_id", "student_name", "department", "cgpa", "package_lpa", "status"]),
    "hr_payroll": ("SVCN HR & Payroll Report", ["employee_id", "name", "department", "designation", "basic_salary", "allowances", "deductions", "net_salary", "pay_month", "status"]),
    "audit_logs": ("SVCN ERP Audit Logs", ["timestamp", "actor_email", "actor_role", "action", "target", "details"]),
}


@system_router.get("/reports/export")
async def export_report(
    module: str = Query(..., description="Module collection name"),
    format: str = Query("csv", regex="^(csv|pdf)$"),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    if module not in EXPORT_COLLECTIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported export module: {module}")
    title, columns = EXPORT_COLLECTIONS[module]
    rows = await db.collection(module).find_list()

    if format == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([h.replace("_", " ").title() for h in columns])
        for r in rows:
            writer.writerow([r.get(c, "") for c in columns])
        buf.seek(0)
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="svcn_{module}_report.csv"'},
        )

    # PDF generation using ReportLab
    pdf_buf = io.BytesIO()
    doc = SimpleDocTemplate(pdf_buf, pagesize=landscape(A4), topMargin=28, bottomMargin=28, leftMargin=24, rightMargin=24)
    styles = getSampleStyleSheet()
    elements = [
        Paragraph("SREE VENKATESWARA COLLEGE OF ENGINEERING (AUTONOMOUS), NELLORE", styles["Title"]),
        Paragraph(f"{title} • Generated on {datetime.now().strftime('%d %b %Y, %I:%M %p')}", styles["Normal"]),
        Spacer(1, 14),
    ]
    table_data = [[c.replace("_", " ").upper() for c in columns]]
    for r in rows:
        table_data.append([str(r.get(c, ""))[:28] for c in columns])

    t = Table(table_data, repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#131E3A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    elements.append(t)
    doc.build(elements)
    pdf_buf.seek(0)
    return StreamingResponse(
        pdf_buf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="svcn_{module}_report.pdf"'},
    )
