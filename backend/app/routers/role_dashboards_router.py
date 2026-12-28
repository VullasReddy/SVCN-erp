from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.auth import get_current_user, hash_password, require_roles
from app.database import db

router = APIRouter(tags=["Role-Based Dashboards"])


def _calc_grade(total: int) -> tuple[str, int, bool]:
    if total >= 90:
        return "S", 10, False
    if total >= 80:
        return "A+", 9, False
    if total >= 70:
        return "A", 8, False
    if total >= 60:
        return "B", 7, False
    if total >= 50:
        return "C", 6, False
    if total >= 40:
        return "D", 5, False
    return "F", 0, True


# ==============================================================================
# 1. LIBRARY DASHBOARD (/api/library)
# ==============================================================================
class BookPayload(BaseModel):
    isbn: str = Field(..., min_length=4)
    title: str = Field(..., min_length=2)
    author: str = Field(..., min_length=2)
    category: str = "Computer Science"
    total_copies: int = Field(1, ge=1)
    available_copies: int = Field(1, ge=0)
    shelf: str = "GEN-1"


class IssueBookPayload(BaseModel):
    book_id: str
    borrower_id: str
    borrower_name: str
    borrower_role: str = "Student"
    due_days: int = 14


@router.get("/api/library/summary")
async def library_summary(
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Librarian"])),
) -> Dict[str, Any]:
    books = await db.collection("books").find_list()
    txs = await db.collection("library_transactions").find_list()
    total_books = sum(int(b.get("total_copies", 0)) for b in books)
    available_books = sum(int(b.get("available_copies", 0)) for b in books)
    issued_books = sum(1 for t in txs if t.get("status") in ("Issued", "Overdue"))
    overdue_books = sum(1 for t in txs if t.get("status") == "Overdue")
    total_fines = sum(float(t.get("fine_amount", 0)) for t in txs)
    return {
        "total_books": total_books,
        "available_books": available_books,
        "issued_books": issued_books,
        "overdue_books": overdue_books,
        "total_fines": total_fines,
        "unique_titles": len(books),
    }


@router.get("/api/library/books")
async def list_books(
    q: Optional[str] = None,
    category: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    books = await db.collection("books").find_list()
    if category and category != "All":
        books = [b for b in books if b.get("category") == category]
    if q and q.strip():
        ql = q.strip().lower()
        books = [
            b for b in books
            if ql in str(b.get("title", "")).lower()
            or ql in str(b.get("author", "")).lower()
            or ql in str(b.get("isbn", "")).lower()
        ]
    return books


@router.post("/api/library/books", status_code=status.HTTP_201_CREATED)
async def add_book(
    payload: BookPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Librarian"])),
) -> Dict[str, Any]:
    return await db.collection("books").insert_one(payload.model_dump())


@router.put("/api/library/books/{book_id}")
async def update_book(
    book_id: str,
    payload: BookPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Librarian"])),
) -> Dict[str, Any]:
    ok = await db.collection("books").update_one({"_id": book_id}, payload.model_dump())
    if not ok:
        raise HTTPException(status_code=404, detail="Book not found")
    return await db.collection("books").find_one({"_id": book_id})  # type: ignore


@router.delete("/api/library/books/{book_id}")
async def delete_book(
    book_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Librarian"])),
) -> Dict[str, str]:
    ok = await db.collection("books").delete_one({"_id": book_id})
    if not ok:
        raise HTTPException(status_code=404, detail="Book not found")
    return {"status": "deleted"}


@router.get("/api/library/transactions")
async def list_library_transactions(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    txs = await db.collection("library_transactions").find_list()
    if current_user["role"] == "Student" and current_user.get("student_id"):
        return [t for t in txs if t.get("borrower_id") == current_user["student_id"]]
    return txs


@router.post("/api/library/issue", status_code=status.HTTP_201_CREATED)
async def issue_book(
    payload: IssueBookPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Librarian"])),
) -> Dict[str, Any]:
    book = await db.collection("books").find_one({"_id": payload.book_id})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    avail = int(book.get("available_copies", 0))
    if avail <= 0:
        raise HTTPException(status_code=400, detail="No available copies to issue")

    await db.collection("books").update_one({"_id": payload.book_id}, {"available_copies": avail - 1})
    today = datetime.now()
    due = today + timedelta(days=payload.due_days)
    tx = {
        "book_id": payload.book_id,
        "book_title": book["title"],
        "isbn": book["isbn"],
        "borrower_id": payload.borrower_id.strip(),
        "borrower_name": payload.borrower_name.strip(),
        "borrower_role": payload.borrower_role,
        "issue_date": today.strftime("%Y-%m-%d"),
        "due_date": due.strftime("%Y-%m-%d"),
        "return_date": "",
        "fine_amount": 0,
        "status": "Issued",
    }
    return await db.collection("library_transactions").insert_one(tx)


@router.post("/api/library/return/{tx_id}")
async def return_book(
    tx_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Librarian"])),
) -> Dict[str, Any]:
    tx = await db.collection("library_transactions").find_one({"_id": tx_id})
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    if tx.get("status") == "Returned":
        raise HTTPException(status_code=400, detail="Book already returned")

    today_str = datetime.now().strftime("%Y-%m-%d")
    fine = float(tx.get("fine_amount", 0))
    try:
        due_dt = datetime.strptime(tx["due_date"], "%Y-%m-%d")
        days_late = max(0, (datetime.now() - due_dt).days)
        if days_late > 0:
            fine = float(days_late * 10)
    except Exception:
        pass

    await db.collection("library_transactions").update_one(
        {"_id": tx_id},
        {"return_date": today_str, "fine_amount": fine, "status": "Returned"},
    )
    book = await db.collection("books").find_one({"_id": tx["book_id"]})
    if book:
        avail = min(int(book.get("total_copies", 1)), int(book.get("available_copies", 0)) + 1)
        await db.collection("books").update_one({"_id": book["_id"]}, {"available_copies": avail})
    return await db.collection("library_transactions").find_one({"_id": tx_id})  # type: ignore


# ==============================================================================
# 2. ADMISSION OFFICER & APPLICANT PORTAL (/api/admissions)
# ==============================================================================
class ApplicantFormPayload(BaseModel):
    name: str
    phone: str
    dob: str = "2008-05-15"
    gender: str = "Male"
    course_applied: str = "B.Tech"
    department_applied: str = "CSE"
    tenth_pct: float = 85.0
    twelfth_pct: float = 85.0
    eapcet_rank: int = 15000
    documents_submitted: str = "SSC, Inter Memo, EAPCET Rank Card"
    fee_paid: bool = False


class ApproveAdmissionPayload(BaseModel):
    department: str
    course: str = "B.Tech"
    section: str = "A"
    semester: str = "I"


class RejectAdmissionPayload(BaseModel):
    reason: str = Field(..., min_length=3)


@router.get("/api/admissions/summary")
async def admissions_summary(
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Admission Officer"])),
) -> Dict[str, Any]:
    apps = await db.collection("applicants").find_list()
    return {
        "total_applications": len(apps),
        "new_applications": sum(1 for a in apps if a.get("status") == "New"),
        "pending_verification": sum(1 for a in apps if a.get("verification_status") == "Pending Verification"),
        "approved_applications": sum(1 for a in apps if a.get("status") == "Approved"),
        "rejected_applications": sum(1 for a in apps if a.get("status") == "Rejected"),
    }


@router.get("/api/admissions/applicants")
async def list_applicants(
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    apps = await db.collection("applicants").find_list()
    if current_user["role"] == "Applicant":
        return [a for a in apps if a.get("user_email") == current_user["email"]]
    if current_user["role"] not in ("Super Admin", "Principal", "Admission Officer"):
        raise HTTPException(status_code=403, detail="Not authorized to view applicant records")
    if status_filter and status_filter != "All":
        apps = [a for a in apps if a.get("status") == status_filter]
    return apps


@router.put("/api/admissions/applicants/{app_id}")
async def update_applicant_form(
    app_id: str,
    payload: ApplicantFormPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Admission Officer", "Applicant"])),
) -> Dict[str, Any]:
    existing = await db.collection("applicants").find_one({"_id": app_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Application not found")
    if current_user["role"] == "Applicant" and existing.get("user_email") != current_user["email"]:
        raise HTTPException(status_code=403, detail="Cannot edit another applicant's form")
    upd = payload.model_dump()
    if existing.get("status") == "New" and upd.get("fee_paid"):
        upd["status"] = "Pending Approval"
    await db.collection("applicants").update_one({"_id": app_id}, upd)
    return await db.collection("applicants").find_one({"_id": app_id})  # type: ignore


@router.post("/api/admissions/applicants/{app_id}/verify")
async def verify_applicant_docs(
    app_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Admission Officer"])),
) -> Dict[str, Any]:
    ok = await db.collection("applicants").update_one(
        {"_id": app_id},
        {"verification_status": "Verified", "status": "Pending Approval"},
    )
    if not ok:
        raise HTTPException(status_code=404, detail="Application not found")
    return await db.collection("applicants").find_one({"_id": app_id})  # type: ignore


@router.post("/api/admissions/applicants/{app_id}/approve")
async def approve_admission(
    app_id: str,
    payload: ApproveAdmissionPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Admission Officer"])),
) -> Dict[str, Any]:
    ap = await db.collection("applicants").find_one({"_id": app_id})
    if not ap:
        raise HTTPException(status_code=404, detail="Application not found")
    if ap.get("status") == "Approved" and ap.get("student_id"):
        raise HTTPException(status_code=400, detail="Applicant is already enrolled as a student")

    # Generate unique Admission Number & Student ID without duplicates
    stu_count = await db.collection("students").count_documents({})
    dept_code = {"CSE": "05", "ECE": "04", "EEE": "02", "MECH": "03", "CIVIL": "01", "IT": "12", "AI&DS": "42"}.get(
        payload.department, "05"
    )
    student_id = f"26JN1A{dept_code}{stu_count + 11:02d}"
    admission_no = f"SVCN-2026-{stu_count + 601:04d}"

    existing_stu = await db.collection("students").find_one({"email": ap["email"]})
    if not existing_stu:
        await db.collection("students").insert_one({
            "student_id": student_id,
            "admission_number": admission_no,
            "name": ap["name"],
            "photo": f"https://api.dicebear.com/9.x/avataaars/svg?seed={student_id}",
            "department": payload.department,
            "course": payload.course,
            "academic_year": "2026-27",
            "semester": payload.semester,
            "section": payload.section,
            "email": ap["email"],
            "phone": ap["phone"],
            "parent_name": f"Parent of {ap['name']}",
            "parent_phone": ap["phone"],
            "address": "Nellore, Andhra Pradesh",
            "attendance_pct": 100.0,
            "cgpa": 0.0,
            "fee_status": "Paid" if ap.get("fee_paid") else "Pending",
            "fee_due": 0 if ap.get("fee_paid") else 68000,
            "attendance_history": [],
            "fee_history": [],
            "exam_results": [],
        })
    else:
        student_id = existing_stu["student_id"]
        admission_no = existing_stu["admission_number"]

    # Upgrade applicant's user account or ensure student login exists
    existing_user = await db.collection("users").find_one({"email": ap["email"]})
    if existing_user:
        await db.collection("users").update_one(
            {"_id": existing_user["_id"]},
            {
                "role": "Student",
                "student_id": student_id,
                "department": payload.department,
                "designation": f"{payload.course} {payload.department} - Sec {payload.section}",
            },
        )
    else:
        await db.collection("users").insert_one({
            "name": ap["name"],
            "email": ap["email"],
            "password_hash": hash_password("Svcn@2026"),
            "role": "Student",
            "designation": f"{payload.course} {payload.department} - Sec {payload.section}",
            "department": payload.department,
            "student_id": student_id,
            "phone": ap["phone"],
            "avatar": f"https://api.dicebear.com/9.x/initials/svg?seed={ap['name'][:2].upper()}&backgroundColor=0f766e",
            "is_active": True,
        })

    await db.collection("applicants").update_one(
        {"_id": app_id},
        {
            "status": "Approved",
            "verification_status": "Verified",
            "admission_number": admission_no,
            "student_id": student_id,
            "department_applied": payload.department,
            "course_applied": payload.course,
        },
    )
    return await db.collection("applicants").find_one({"_id": app_id})  # type: ignore


@router.post("/api/admissions/applicants/{app_id}/reject")
async def reject_admission(
    app_id: str,
    payload: RejectAdmissionPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Admission Officer"])),
) -> Dict[str, Any]:
    ok = await db.collection("applicants").update_one(
        {"_id": app_id},
        {"status": "Rejected", "rejection_reason": payload.reason.strip()},
    )
    if not ok:
        raise HTTPException(status_code=404, detail="Application not found")
    return await db.collection("applicants").find_one({"_id": app_id})  # type: ignore


# ==============================================================================
# 3. EXAMINATION OFFICER DASHBOARD (/api/exam-officer)
# ==============================================================================
class MarksEntryPayload(BaseModel):
    exam_code: str = "R23-SEM5-END"
    student_id: str
    student_name: str
    department: str
    semester: str
    subject_code: str
    subject_name: str
    internal: int = Field(..., ge=0, le=30)
    external: int = Field(..., ge=0, le=70)
    credits: int = Field(3, ge=1, le=6)


class RevaluationPayload(BaseModel):
    subject_code: str
    subject_name: str
    reason: str


@router.get("/api/exam-officer/summary")
async def exam_officer_summary(
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Examination Officer", "Faculty"])),
) -> Dict[str, Any]:
    exams = await db.collection("exams").find_list()
    marks = await db.collection("exam_marks").find_list()
    revs = await db.collection("revaluations").find_list()
    return {
        "total_examinations": len(exams),
        "upcoming_exams": sum(1 for e in exams if e.get("status") in ("Scheduled", "Active")),
        "completed_examinations": sum(1 for e in exams if e.get("status") == "Completed"),
        "pending_marks_verification": sum(1 for m in marks if m.get("status") == "Pending Verification"),
        "published_results": sum(1 for m in marks if m.get("status") == "Published"),
        "backlog_count": sum(1 for m in marks if m.get("is_backlog")),
        "revaluation_requests": sum(1 for r in revs if r.get("status") == "Pending"),
    }


@router.get("/api/exam-officer/marks")
async def list_exam_marks(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> List[Dict[str, Any]]:
    marks = await db.collection("exam_marks").find_list()
    if current_user["role"] == "Student" and current_user.get("student_id"):
        return [m for m in marks if m.get("student_id") == current_user["student_id"] and m.get("status") == "Published"]
    return marks


@router.post("/api/exam-officer/marks", status_code=status.HTTP_201_CREATED)
async def submit_marks(
    payload: MarksEntryPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Examination Officer", "Faculty"])),
) -> Dict[str, Any]:
    total = payload.internal + payload.external
    grade, _, is_backlog = _calc_grade(total)
    doc = payload.model_dump()
    doc.update({
        "total": total,
        "grade": grade,
        "is_backlog": is_backlog,
        "submitted_by": current_user["name"],
        "status": "Pending Verification",
    })
    return await db.collection("exam_marks").insert_one(doc)


@router.post("/api/exam-officer/marks/{mark_id}/publish")
async def verify_and_publish_mark(
    mark_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Examination Officer"])),
) -> Dict[str, Any]:
    mark = await db.collection("exam_marks").find_one({"_id": mark_id})
    if not mark:
        raise HTTPException(status_code=404, detail="Mark entry not found")
    await db.collection("exam_marks").update_one({"_id": mark_id}, {"status": "Published"})

    # Sync to student's exam_results and recalculate CGPA
    stu = await db.collection("students").find_one({"student_id": mark["student_id"]})
    if stu:
        results = list(stu.get("exam_results") or [])
        results = [r for r in results if r.get("subject_code") != mark["subject_code"]]
        results.append({
            "semester": f"Sem {mark['semester']}",
            "subject_code": mark["subject_code"],
            "subject": mark["subject_name"],
            "internal": mark["internal"],
            "external": mark["external"],
            "total": mark["total"],
            "grade": mark["grade"],
        })
        avg_gp = round(sum(_calc_grade(int(r["total"]))[1] for r in results) / len(results), 2) if results else stu.get("cgpa", 0)
        await db.collection("students").update_one({"_id": stu["_id"]}, {"exam_results": results, "cgpa": avg_gp})

    return await db.collection("exam_marks").find_one({"_id": mark_id})  # type: ignore


@router.get("/api/exam-officer/revaluations")
async def list_revaluations(current_user: Dict[str, Any] = Depends(get_current_user)) -> List[Dict[str, Any]]:
    revs = await db.collection("revaluations").find_list()
    if current_user["role"] == "Student" and current_user.get("student_id"):
        return [r for r in revs if r.get("student_id") == current_user["student_id"]]
    return revs


@router.post("/api/exam-officer/revaluations", status_code=status.HTTP_201_CREATED)
async def create_revaluation(
    payload: RevaluationPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Student", "Super Admin", "Examination Officer"])),
) -> Dict[str, Any]:
    return await db.collection("revaluations").insert_one({
        "student_id": current_user.get("student_id") or "23JN1A0501",
        "student_name": current_user["name"],
        "subject_code": payload.subject_code,
        "subject_name": payload.subject_name,
        "reason": payload.reason,
        "status": "Pending",
        "updated_marks": 0,
        "created_at": datetime.now().strftime("%Y-%m-%d"),
    })


@router.post("/api/exam-officer/revaluations/{rev_id}/resolve")
async def resolve_revaluation(
    rev_id: str,
    status_val: str = Query("Completed"),
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Examination Officer"])),
) -> Dict[str, Any]:
    ok = await db.collection("revaluations").update_one({"_id": rev_id}, {"status": status_val})
    if not ok:
        raise HTTPException(status_code=404, detail="Revaluation request not found")
    return await db.collection("revaluations").find_one({"_id": rev_id})  # type: ignore


# ==============================================================================
# 4. PLACEMENT OFFICER & RECRUITER PORTAL (/api/placement-portal)
# ==============================================================================
class CompanyPayload(BaseModel):
    name: str
    industry: str = "IT Services"
    website: str = "https://example.com"
    hr_name: str
    hr_email: str
    hr_phone: str


class JobPostingPayload(BaseModel):
    title: str
    company_name: str = ""
    package_lpa: float = Field(..., gt=0)
    min_cgpa: float = Field(6.0, ge=0, le=10)
    eligible_depts: str = "CSE, ECE, IT, AI&DS"
    skills: str = "Python, SQL, React"
    drive_date: str = "2027-01-20"


class ApplicationStatusPayload(BaseModel):
    status: str
    interview_date: str = ""
    offer_letter_url: str = ""


@router.get("/api/placement-portal/summary")
async def placement_portal_summary(
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Placement Officer", "Recruiter"])),
) -> Dict[str, Any]:
    students = await db.collection("students").find_list()
    companies = await db.collection("companies").find_list()
    jobs = await db.collection("jobs").find_list()
    apps = await db.collection("job_applications").find_list()

    if current_user["role"] == "Recruiter":
        jobs = [j for j in jobs if j.get("recruiter_email") == current_user["email"]]
        apps = [a for a in apps if a.get("recruiter_email") == current_user["email"]]

    selected = [a for a in apps if a.get("status") == "Selected"]
    packages = [float(j.get("package_lpa", 0)) for j in jobs] or [0.0]
    return {
        "total_registered_students": len(students),
        "eligible_students": sum(1 for s in students if float(s.get("cgpa", 0)) >= 6.5),
        "registered_companies": len(companies),
        "upcoming_drives": sum(1 for j in jobs if j.get("status") == "Open"),
        "total_applications": len(apps),
        "students_placed": len({a.get("student_id") for a in selected}),
        "offers_received": len(selected),
        "highest_package": max(packages),
        "average_package": round(sum(packages) / len(packages), 2),
    }


@router.get("/api/placement-portal/companies")
async def list_companies(current_user: Dict[str, Any] = Depends(get_current_user)) -> List[Dict[str, Any]]:
    companies = await db.collection("companies").find_list()
    if current_user["role"] == "Recruiter":
        return [c for c in companies if c.get("hr_email") == current_user["email"]]
    return companies


@router.post("/api/placement-portal/companies/{cmp_id}/verify")
async def verify_company(
    cmp_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Placement Officer"])),
) -> Dict[str, Any]:
    ok = await db.collection("companies").update_one({"_id": cmp_id}, {"verified": True, "status": "Verified"})
    if not ok:
        raise HTTPException(status_code=404, detail="Company not found")
    return await db.collection("companies").find_one({"_id": cmp_id})  # type: ignore


@router.get("/api/placement-portal/jobs")
async def list_jobs(current_user: Dict[str, Any] = Depends(get_current_user)) -> List[Dict[str, Any]]:
    jobs = await db.collection("jobs").find_list()
    if current_user["role"] == "Recruiter":
        return [j for j in jobs if j.get("recruiter_email") == current_user["email"]]
    return jobs


@router.post("/api/placement-portal/jobs", status_code=status.HTTP_201_CREATED)
async def post_job(
    payload: JobPostingPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Placement Officer", "Recruiter"])),
) -> Dict[str, Any]:
    comp_name = payload.company_name.strip()
    comp_id = ""
    if current_user["role"] == "Recruiter":
        comp = await db.collection("companies").find_one({"hr_email": current_user["email"]})
        if comp:
            comp_name = comp["name"]
            comp_id = comp["_id"]
    doc = payload.model_dump()
    doc.update({
        "company_id": comp_id,
        "company_name": comp_name or "Partner Company",
        "recruiter_email": current_user["email"],
        "status": "Open",
    })
    return await db.collection("jobs").insert_one(doc)


@router.get("/api/placement-portal/applications")
async def list_job_applications(current_user: Dict[str, Any] = Depends(get_current_user)) -> List[Dict[str, Any]]:
    apps = await db.collection("job_applications").find_list()
    if current_user["role"] == "Recruiter":
        return [a for a in apps if a.get("recruiter_email") == current_user["email"]]
    if current_user["role"] == "Student" and current_user.get("student_id"):
        return [a for a in apps if a.get("student_id") == current_user["student_id"]]
    return apps


@router.post("/api/placement-portal/jobs/{job_id}/apply", status_code=status.HTTP_201_CREATED)
async def apply_for_job(
    job_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["Student"])),
) -> Dict[str, Any]:
    job = await db.collection("jobs").find_one({"_id": job_id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    sid = current_user.get("student_id")
    stu = await db.collection("students").find_one({"student_id": sid})
    if not stu:
        raise HTTPException(status_code=404, detail="Student profile not found")
    if float(stu.get("cgpa", 0)) < float(job.get("min_cgpa", 0)):
        raise HTTPException(status_code=400, detail=f"Minimum CGPA {job['min_cgpa']} required for this drive")

    existing = await db.collection("job_applications").find_one({"job_id": job_id, "student_id": sid})
    if existing:
        raise HTTPException(status_code=409, detail="Already applied to this job")

    return await db.collection("job_applications").insert_one({
        "job_id": job_id,
        "company_name": job["company_name"],
        "job_title": job["title"],
        "recruiter_email": job.get("recruiter_email", ""),
        "student_id": sid,
        "student_name": stu["name"],
        "department": stu["department"],
        "cgpa": stu["cgpa"],
        "resume_url": f"https://svcn.ac.in/resumes/{sid}.pdf",
        "interview_date": "",
        "package_lpa": job["package_lpa"],
        "offer_letter_url": "",
        "status": "Applied",
    })


@router.put("/api/placement-portal/applications/{app_id}")
async def update_application_status(
    app_id: str,
    payload: ApplicationStatusPayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Super Admin", "Principal", "Placement Officer", "Recruiter"])),
) -> Dict[str, Any]:
    app_doc = await db.collection("job_applications").find_one({"_id": app_id})
    if not app_doc:
        raise HTTPException(status_code=404, detail="Application not found")
    if current_user["role"] == "Recruiter" and app_doc.get("recruiter_email") != current_user["email"]:
        raise HTTPException(status_code=403, detail="Unauthorized to update another company's application")

    await db.collection("job_applications").update_one({"_id": app_id}, payload.model_dump())
    return await db.collection("job_applications").find_one({"_id": app_id})  # type: ignore


# ==============================================================================
# 5. STUDENT PERSONAL PORTAL (/api/student-portal)
# ==============================================================================
class PayFeePayload(BaseModel):
    amount: float = Field(..., gt=0)
    category: str = "Tuition"
    mode: str = "UPI"


@router.get("/api/student-portal/me")
async def get_student_portal(
    current_user: Dict[str, Any] = Depends(require_roles(["Student"])),
) -> Dict[str, Any]:
    sid = current_user.get("student_id")
    if not sid:
        raise HTTPException(status_code=400, detail="No student ID linked to this account")
    stu = await db.collection("students").find_one({"student_id": sid})
    if not stu:
        raise HTTPException(status_code=404, detail="Student record not found")

    dept = stu.get("department", "CSE")
    sem = stu.get("semester", "V")

    attendance = [a for a in await db.collection("attendance").find_list() if a.get("student_id") == sid]
    timetable = [t for t in await db.collection("timetables").find_list() if t.get("department") == dept]
    courses = [c for c in await db.collection("courses").find_list() if c.get("department") == dept]
    marks = [m for m in await db.collection("exam_marks").find_list() if m.get("student_id") == sid]
    exams = [e for e in await db.collection("exams").find_list() if e.get("department") == dept]
    fees = [f for f in await db.collection("fees").find_list() if f.get("student_id") == sid]
    assignments = [a for a in await db.collection("assignments").find_list() if a.get("department") == dept]
    notices = await db.collection("notices").find_list()
    library_history = [l for l in await db.collection("library_transactions").find_list() if l.get("borrower_id") == sid]
    hostel_transport = await db.collection("hostel_transport").find_list()
    jobs = await db.collection("jobs").find_list()
    my_applications = [a for a in await db.collection("job_applications").find_list() if a.get("student_id") == sid]

    return {
        "student": stu,
        "attendance": attendance,
        "timetable": timetable,
        "courses": courses,
        "marks": marks,
        "exams": exams,
        "fees": fees,
        "assignments": assignments,
        "notices": notices[:6],
        "library_history": library_history,
        "hostel_transport": hostel_transport,
        "jobs": jobs,
        "my_applications": my_applications,
        "semester": sem,
    }


@router.post("/api/student-portal/pay-fee", status_code=status.HTTP_201_CREATED)
async def student_pay_fee(
    payload: PayFeePayload,
    current_user: Dict[str, Any] = Depends(require_roles(["Student"])),
) -> Dict[str, Any]:
    sid = current_user.get("student_id")
    stu = await db.collection("students").find_one({"student_id": sid})
    if not stu:
        raise HTTPException(status_code=404, detail="Student record not found")

    receipt_no = f"SVCN-ONL-{datetime.now().strftime('%m%d%H%M%S')}"
    today = datetime.now().strftime("%Y-%m-%d")
    fee_doc = await db.collection("fees").insert_one({
        "receipt_no": receipt_no,
        "student_id": sid,
        "student_name": stu["name"],
        "department": stu["department"],
        "category": payload.category,
        "amount": payload.amount,
        "paid_amount": payload.amount,
        "due_date": today,
        "payment_date": today,
        "mode": payload.mode,
        "status": "Paid",
    })
    new_due = max(0.0, float(stu.get("fee_due", 0)) - float(payload.amount))
    await db.collection("students").update_one(
        {"_id": stu["_id"]},
        {"fee_due": new_due, "fee_status": "Paid" if new_due == 0 else "Partial"},
    )
    return fee_doc
