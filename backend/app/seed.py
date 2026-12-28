from app.auth import hash_password
from app.database import db


async def seed_database() -> None:
    users_col = db.collection("users")
    default_pw = hash_password("Svcn@2026")

    # Core + Extended Users (idempotent upsert by _id)
    all_seed_users = [
        {
            "_id": "usr-superadmin",
            "name": "Dr. K. Srinivas Rao",
            "email": "admin@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Super Admin",
            "designation": "Principal | Super Admin",
            "department": "Administration",
            "phone": "+91 98480 11001",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=KSR&backgroundColor=131e3a",
            "is_active": True,
        },
        {
            "_id": "usr-principal",
            "name": "Dr. K. Srinivas Rao",
            "email": "principal@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Principal",
            "designation": "Principal",
            "department": "Administration",
            "phone": "+91 98480 11002",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=PR&backgroundColor=9e1f24",
            "is_active": True,
        },
        {
            "_id": "usr-hod",
            "name": "Dr. M. Venkata Reddy",
            "email": "hod.cse@svcn.ac.in",
            "password_hash": default_pw,
            "role": "HOD",
            "designation": "Head of Department - CSE",
            "department": "CSE",
            "phone": "+91 98480 22003",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=MVR&backgroundColor=1e3a5f",
            "is_active": True,
        },
        {
            "_id": "usr-faculty",
            "name": "Prof. S. Lakshmi Narayana",
            "email": "faculty@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Faculty",
            "designation": "Associate Professor - CSE",
            "department": "CSE",
            "phone": "+91 98480 33004",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=SLN&backgroundColor=334155",
            "is_active": True,
        },
        {
            "_id": "usr-accountant",
            "name": "Sri P. Ramesh Babu",
            "email": "accounts@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Accountant",
            "designation": "Chief Accounts Officer",
            "department": "Finance & Accounts",
            "phone": "+91 98480 44005",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=PRB&backgroundColor=b45309",
            "is_active": True,
        },
        {
            "_id": "usr-librarian",
            "name": "Smt. K. Annapurna",
            "email": "library@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Librarian",
            "designation": "Chief Librarian",
            "department": "Central Library",
            "phone": "+91 98480 55101",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=KA&backgroundColor=1e3a5f",
            "is_active": True,
        },
        {
            "_id": "usr-admission",
            "name": "Sri V. Narasimha Murthy",
            "email": "admissions@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Admission Officer",
            "designation": "Admissions & Enrollment Officer",
            "department": "Admissions Cell",
            "phone": "+91 98480 55102",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=VNM&backgroundColor=9e1f24",
            "is_active": True,
        },
        {
            "_id": "usr-exam-officer",
            "name": "Dr. R. Subramanyam",
            "email": "exams@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Examination Officer",
            "designation": "Controller of Examinations",
            "department": "Examination Cell",
            "phone": "+91 98480 55103",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=RS&backgroundColor=131e3a",
            "is_active": True,
        },
        {
            "_id": "usr-placement-officer",
            "name": "Sri G. Kalyan Chakravarthy",
            "email": "placements@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Placement Officer",
            "designation": "Training & Placement Officer",
            "department": "T&P Cell",
            "phone": "+91 98480 55104",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=GKC&backgroundColor=0f766e",
            "is_active": True,
        },
        {
            "_id": "usr-student",
            "name": "A. Sai Charan",
            "email": "student@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Student",
            "designation": "III B.Tech CSE - Sec A",
            "department": "CSE",
            "student_id": "23JN1A0501",
            "phone": "+91 91210 55006",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=ASC&backgroundColor=0f766e",
            "is_active": True,
        },
        {
            "_id": "usr-student-2",
            "name": "K. Divya Sree",
            "email": "23jn1a0412@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Student",
            "designation": "III B.Tech ECE - Sec B",
            "department": "ECE",
            "student_id": "23JN1A0412",
            "phone": "+91 93910 22114",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=KDS&backgroundColor=9e1f24",
            "is_active": True,
        },
        {
            "_id": "usr-student-3",
            "name": "P. Harsha Vardhan",
            "email": "22jn1a0544@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Student",
            "designation": "IV B.Tech CSE - Sec A",
            "department": "CSE",
            "student_id": "22JN1A0544",
            "phone": "+91 98661 33450",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=PHV&backgroundColor=131e3a",
            "is_active": True,
        },
        {
            "_id": "usr-parent",
            "name": "Sri A. Venugopal",
            "email": "parent@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Parent",
            "designation": "Parent of A. Sai Charan (23JN1A0501)",
            "department": "CSE",
            "student_id": "23JN1A0501",
            "phone": "+91 94401 66007",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=AVG&backgroundColor=475569",
            "is_active": True,
        },
        {
            "_id": "usr-applicant",
            "name": "B. Tejaswi",
            "email": "applicant@svcn.ac.in",
            "password_hash": default_pw,
            "role": "Applicant",
            "designation": "B.Tech Applicant (2026-27)",
            "department": "CSE",
            "phone": "+91 90001 77881",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=BT&backgroundColor=b45309",
            "is_active": True,
        },
        {
            "_id": "usr-recruiter",
            "name": "Ms. Sneha Sharma",
            "email": "recruiter@techmahindra.com",
            "password_hash": default_pw,
            "role": "Recruiter",
            "designation": "Campus Recruiter • Tech Mahindra",
            "department": "Placements",
            "phone": "+91 98850 88990",
            "avatar": "https://api.dicebear.com/9.x/initials/svg?seed=SS&backgroundColor=131e3a",
            "is_active": True,
        },
    ]
    for u in all_seed_users:
        if not await users_col.find_one({"email": u["email"]}):
            await users_col.insert_one(u)

    # Seed core collections if empty
    if await db.collection("students").count_documents({}) == 0:
        students = [
            {
                "_id": "stu-1",
                "student_id": "23JN1A0501",
                "admission_number": "SVCN-2023-0501",
                "name": "A. Sai Charan",
                "photo": "https://api.dicebear.com/9.x/avataaars/svg?seed=SaiCharan",
                "department": "CSE",
                "course": "B.Tech",
                "academic_year": "2026-27",
                "semester": "V",
                "section": "A",
                "email": "23jn1a0501@svcn.ac.in",
                "phone": "+91 91210 55006",
                "parent_name": "A. Venugopal",
                "parent_phone": "+91 94401 66007",
                "address": "D.No 14-2-118, Magunta Layout, Nellore, AP - 524003",
                "attendance_pct": 94.2,
                "cgpa": 8.92,
                "fee_status": "Paid",
                "fee_due": 0,
                "attendance_history": [
                    {"month": "Aug 2026", "present": 22, "total": 24, "percentage": 91.7},
                    {"month": "Sep 2026", "present": 23, "total": 24, "percentage": 95.8},
                    {"month": "Oct 2026", "present": 21, "total": 22, "percentage": 95.5},
                    {"month": "Nov 2026", "present": 23, "total": 24, "percentage": 95.8},
                    {"month": "Dec 2026", "present": 18, "total": 20, "percentage": 90.0},
                ],
                "fee_history": [
                    {"receipt_no": "SVCN-FEE-2601", "date": "2026-07-12", "category": "Tuition", "amount": 68000, "mode": "UPI / NetBanking", "status": "Paid"},
                    {"receipt_no": "SVCN-FEE-2689", "date": "2026-08-05", "category": "Exams", "amount": 2500, "mode": "Online", "status": "Paid"},
                ],
                "exam_results": [
                    {"semester": "Sem IV", "subject_code": "23CS401", "subject": "Operating Systems", "internal": 28, "external": 62, "total": 90, "grade": "S"},
                    {"semester": "Sem IV", "subject_code": "23CS402", "subject": "Database Management Systems", "internal": 27, "external": 58, "total": 85, "grade": "A+"},
                    {"semester": "Sem IV", "subject_code": "23CS403", "subject": "Computer Networks", "internal": 26, "external": 56, "total": 82, "grade": "A+"},
                ],
            },
            {
                "_id": "stu-2",
                "student_id": "23JN1A0412",
                "admission_number": "SVCN-2023-0412",
                "name": "K. Divya Sree",
                "photo": "https://api.dicebear.com/9.x/avataaars/svg?seed=DivyaSree",
                "department": "ECE",
                "course": "B.Tech",
                "academic_year": "2026-27",
                "semester": "V",
                "section": "B",
                "email": "23jn1a0412@svcn.ac.in",
                "phone": "+91 93910 22114",
                "parent_name": "K. Subba Rao",
                "parent_phone": "+91 94402 11900",
                "address": "Veddayapalem, Nellore, AP - 524004",
                "attendance_pct": 91.5,
                "cgpa": 8.64,
                "fee_status": "Paid",
                "fee_due": 0,
                "attendance_history": [
                    {"month": "Nov 2026", "present": 22, "total": 24, "percentage": 91.7},
                    {"month": "Dec 2026", "present": 18, "total": 20, "percentage": 90.0},
                ],
                "fee_history": [
                    {"receipt_no": "SVCN-FEE-2605", "date": "2026-07-14", "category": "Tuition", "amount": 68000, "mode": "Bank Challan", "status": "Paid"},
                ],
                "exam_results": [
                    {"semester": "Sem IV", "subject_code": "23EC401", "subject": "Analog & Digital Communications", "internal": 27, "external": 57, "total": 84, "grade": "A+"},
                ],
            },
            {
                "_id": "stu-3",
                "student_id": "22JN1A0544",
                "admission_number": "SVCN-2022-0544",
                "name": "P. Harsha Vardhan",
                "photo": "https://api.dicebear.com/9.x/avataaars/svg?seed=HarshaV",
                "department": "CSE",
                "course": "B.Tech",
                "academic_year": "2026-27",
                "semester": "VII",
                "section": "A",
                "email": "22jn1a0544@svcn.ac.in",
                "phone": "+91 98661 33450",
                "parent_name": "P. Narasimha Rao",
                "parent_phone": "+91 94405 77123",
                "address": "Balaji Nagar, Nellore, AP - 524002",
                "attendance_pct": 89.4,
                "cgpa": 9.15,
                "fee_status": "Partial",
                "fee_due": 12500,
                "attendance_history": [{"month": "Dec 2026", "present": 17, "total": 19, "percentage": 89.5}],
                "fee_history": [{"receipt_no": "SVCN-FEE-2612", "date": "2026-07-20", "category": "Tuition", "amount": 55500, "mode": "UPI", "status": "Paid"}],
                "exam_results": [{"semester": "Sem VI", "subject_code": "22CS601", "subject": "Machine Learning", "internal": 29, "external": 64, "total": 93, "grade": "S"}],
            },
            {
                "_id": "stu-4",
                "student_id": "24JN1A4208",
                "admission_number": "SVCN-2024-4208",
                "name": "M. Meghana Reddy",
                "photo": "https://api.dicebear.com/9.x/avataaars/svg?seed=MeghanaR",
                "department": "AI&DS",
                "course": "B.Tech",
                "academic_year": "2026-27",
                "semester": "III",
                "section": "A",
                "email": "24jn1a4208@svcn.ac.in",
                "phone": "+91 89782 11220",
                "parent_name": "M. Sudhakar Reddy",
                "parent_phone": "+91 94408 88210",
                "address": "Dargamitta, Nellore, AP - 524003",
                "attendance_pct": 96.0,
                "cgpa": 9.31,
                "fee_status": "Paid",
                "fee_due": 0,
                "attendance_history": [],
                "fee_history": [],
                "exam_results": [],
            },
            {
                "_id": "stu-5",
                "student_id": "23JN1A0219",
                "admission_number": "SVCN-2023-0219",
                "name": "R. Karthikeya",
                "photo": "https://api.dicebear.com/9.x/avataaars/svg?seed=Karthikeya",
                "department": "EEE",
                "course": "B.Tech",
                "academic_year": "2026-27",
                "semester": "V",
                "section": "A",
                "email": "23jn1a0219@svcn.ac.in",
                "phone": "+91 95501 44512",
                "parent_name": "R. Srinivasulu",
                "parent_phone": "+91 94409 32145",
                "address": "Gudur Road, Nellore, AP - 524101",
                "attendance_pct": 87.8,
                "cgpa": 8.12,
                "fee_status": "Pending",
                "fee_due": 68000,
                "attendance_history": [],
                "fee_history": [],
                "exam_results": [],
            },
        ]
        for s in students:
            await db.collection("students").insert_one(s)

    if await db.collection("faculty").count_documents({}) == 0:
        for f in [
            {"_id": "fac-1", "employee_id": "SVCN-FAC-101", "name": "Dr. M. Venkata Reddy", "department": "CSE", "designation": "Professor & HOD", "qualification": "Ph.D (IIT Madras)", "experience_years": 18, "email": "hod.cse@svcn.ac.in", "phone": "+91 98480 22003", "status": "Active"},
            {"_id": "fac-2", "employee_id": "SVCN-FAC-102", "name": "Prof. S. Lakshmi Narayana", "department": "CSE", "designation": "Associate Professor", "qualification": "M.Tech, (Ph.D)", "experience_years": 12, "email": "slakshmi@svcn.ac.in", "phone": "+91 98480 33004", "status": "Active"},
            {"_id": "fac-3", "employee_id": "SVCN-FAC-103", "name": "Dr. B. Padmavathi", "department": "ECE", "designation": "Professor & HOD", "qualification": "Ph.D (SVU)", "experience_years": 16, "email": "hod.ece@svcn.ac.in", "phone": "+91 98481 44010", "status": "Active"},
            {"_id": "fac-4", "employee_id": "SVCN-FAC-104", "name": "Dr. K. Suresh Babu", "department": "EEE", "designation": "Professor & HOD", "qualification": "Ph.D (JNTUA)", "experience_years": 15, "email": "hod.eee@svcn.ac.in", "phone": "+91 98482 55020", "status": "Active"},
            {"_id": "fac-5", "employee_id": "SVCN-FAC-105", "name": "Mrs. P. Sravani", "department": "AI&DS", "designation": "Assistant Professor", "qualification": "M.Tech (AI)", "experience_years": 6, "email": "psravani@svcn.ac.in", "phone": "+91 98484 77040", "status": "Active"},
        ]:
            await db.collection("faculty").insert_one(f)

    if await db.collection("attendance").count_documents({}) == 0:
        for a in [
            {"_id": "att-1", "date": "2026-12-28", "department": "CSE", "semester": "V", "section": "A", "subject": "Machine Learning", "student_id": "23JN1A0501", "student_name": "A. Sai Charan", "status": "Present", "marked_by": "Prof. S. Lakshmi Narayana"},
            {"_id": "att-2", "date": "2026-12-28", "department": "ECE", "semester": "V", "section": "B", "subject": "VLSI Design", "student_id": "23JN1A0412", "student_name": "K. Divya Sree", "status": "Present", "marked_by": "Dr. B. Padmavathi"},
            {"_id": "att-3", "date": "2026-12-28", "department": "AI&DS", "semester": "III", "section": "A", "subject": "Deep Learning Foundations", "student_id": "24JN1A4208", "student_name": "M. Meghana Reddy", "status": "Present", "marked_by": "Mrs. P. Sravani"},
            {"_id": "att-4", "date": "2026-12-28", "department": "EEE", "semester": "V", "section": "A", "subject": "Power Systems-II", "student_id": "23JN1A0219", "student_name": "R. Karthikeya", "status": "Absent", "marked_by": "Dr. K. Suresh Babu"},
        ]:
            await db.collection("attendance").insert_one(a)

    if await db.collection("exams").count_documents({}) == 0:
        for e in [
            {"_id": "exm-1", "exam_code": "R23-SEM5-END", "title": "V Semester End Examinations (Regular)", "department": "CSE", "semester": "V", "subject_code": "23CS501", "subject_name": "Compiler Design", "exam_date": "2027-01-12", "session": "FN (10:00 AM - 01:00 PM)", "room": "Block A - Hall 204", "status": "Scheduled"},
            {"_id": "exm-2", "exam_code": "R23-SEM5-LAB", "title": "V Semester Practical Examinations", "department": "ECE", "semester": "V", "subject_code": "23EC508", "subject_name": "Microprocessors Lab", "exam_date": "2027-01-04", "session": "FN (09:30 AM - 12:30 PM)", "room": "ECE VLSI Lab", "status": "Scheduled"},
            {"_id": "exm-3", "exam_code": "R22-SEM7-RES", "title": "VII Semester Project Phase-I Viva", "department": "CSE", "semester": "VII", "subject_code": "22CS709", "subject_name": "Major Project Phase-I", "exam_date": "2026-12-20", "session": "FN (10:00 AM - 01:00 PM)", "room": "CSE Seminar Hall", "status": "Completed"},
        ]:
            await db.collection("exams").insert_one(e)

    if await db.collection("timetables").count_documents({}) == 0:
        for t in [
            {"_id": "tt-1", "department": "CSE", "semester": "V", "section": "A", "day": "Monday", "slot": "09:15 - 10:15", "subject": "Compiler Design", "faculty": "Prof. S. Lakshmi Narayana", "room": "A-301"},
            {"_id": "tt-2", "department": "CSE", "semester": "V", "section": "A", "day": "Monday", "slot": "10:15 - 11:15", "subject": "Machine Learning", "faculty": "Dr. M. Venkata Reddy", "room": "A-301"},
            {"_id": "tt-3", "department": "ECE", "semester": "V", "section": "B", "day": "Monday", "slot": "09:15 - 10:15", "subject": "VLSI Design", "faculty": "Dr. B. Padmavathi", "room": "B-204"},
        ]:
            await db.collection("timetables").insert_one(t)

    if await db.collection("courses").count_documents({}) == 0:
        for c in [
            {"_id": "crs-1", "course_code": "23CS501", "title": "Compiler Design", "department": "CSE", "semester": "V", "credits": 3, "faculty": "Prof. S. Lakshmi Narayana", "units_completed": 4, "total_units": 5, "regulation": "SVCN-R23"},
            {"_id": "crs-2", "course_code": "23CS502", "title": "Machine Learning", "department": "CSE", "semester": "V", "credits": 4, "faculty": "Dr. M. Venkata Reddy", "units_completed": 5, "total_units": 5, "regulation": "SVCN-R23"},
            {"_id": "crs-3", "course_code": "23EC501", "title": "VLSI Design", "department": "ECE", "semester": "V", "credits": 3, "faculty": "Dr. B. Padmavathi", "units_completed": 4, "total_units": 5, "regulation": "SVCN-R23"},
        ]:
            await db.collection("courses").insert_one(c)

    if await db.collection("placements").count_documents({}) == 0:
        for p in [
            {"_id": "plc-1", "company": "Tech Mahindra", "role": "Associate Software Engineer", "package_lpa": 5.5, "drive_date": "2027-01-08", "eligible_depts": "CSE, IT, ECE, AI&DS", "offers_count": 64, "status": "Upcoming"},
            {"_id": "plc-2", "company": "Amazon", "role": "SDE-1", "package_lpa": 24.0, "drive_date": "2026-11-18", "eligible_depts": "CSE, IT, AI&DS", "offers_count": 4, "status": "Completed"},
            {"_id": "plc-3", "company": "TCS (Prime & Digital)", "role": "Systems Engineer", "package_lpa": 7.0, "drive_date": "2026-10-22", "eligible_depts": "All B.Tech", "offers_count": 148, "status": "Completed"},
        ]:
            await db.collection("placements").insert_one(p)

    if await db.collection("fees").count_documents({}) == 0:
        for f in [
            {"_id": "fee-1", "receipt_no": "SVCN-FEE-2601", "student_id": "23JN1A0501", "student_name": "A. Sai Charan", "department": "CSE", "category": "Tuition", "amount": 68000, "paid_amount": 68000, "due_date": "2026-07-31", "payment_date": "2026-07-12", "mode": "UPI", "status": "Paid"},
            {"_id": "fee-2", "receipt_no": "SVCN-FEE-2605", "student_id": "23JN1A0412", "student_name": "K. Divya Sree", "department": "ECE", "category": "Tuition", "amount": 68000, "paid_amount": 68000, "due_date": "2026-07-31", "payment_date": "2026-07-14", "mode": "Bank Challan", "status": "Paid"},
            {"_id": "fee-3", "receipt_no": "SVCN-FEE-2612", "student_id": "22JN1A0544", "student_name": "P. Harsha Vardhan", "department": "CSE", "category": "Hostel", "amount": 52000, "paid_amount": 39500, "due_date": "2026-12-31", "payment_date": "2026-08-10", "mode": "UPI", "status": "Partial"},
        ]:
            await db.collection("fees").insert_one(f)

    if await db.collection("notices").count_documents({}) == 0:
        for n in [
            {"_id": "not-1", "date": "Dec 24, 2026", "title": "Semester End Exam Schedule Published", "category": "Exams", "target": "All Batches", "status": "Active", "description": "Autonomous R23 V & VII Semester End Examination timetables are published."},
            {"_id": "not-2", "date": "Dec 22, 2026", "title": "Winter Break & Campus Maintenance", "category": "General", "target": "All Staff & Students", "status": "Opened", "description": "Scheduled lab infrastructure maintenance in Block-B."},
            {"_id": "not-3", "date": "Dec 16, 2026", "title": "Submission of Internal Assessment Marks", "category": "Academics", "target": "Faculty", "status": "Completed", "description": "All department faculty must finalize internal marks."},
            {"_id": "not-4", "date": "Dec 12, 2026", "title": "Tech Mahindra Campus Drive Registration", "category": "Placements", "target": "Final Year B.Tech", "status": "Active", "description": "Eligible 2027 graduating batch students can apply."},
        ]:
            await db.collection("notices").insert_one(n)

    if await db.collection("events").count_documents({}) == 0:
        for ev in [
            {"_id": "evt-1", "month": "Dec", "day": "28", "title": "Board of Studies Meeting", "subtitle": "Autonomous • Odd Semester", "location": "Administrative Conference Hall", "type": "Governance"},
            {"_id": "evt-2", "month": "Jan", "day": "04", "title": "Practical Examinations", "subtitle": "Autonomous • Lab Assessments", "location": "All Department Labs", "type": "Exams"},
            {"_id": "evt-3", "month": "Jan", "day": "08", "title": "Placement Drive - Tech Mahindra", "subtitle": "2027 Batch • Pre-Placement Talk", "location": "SVCN Auditorium", "type": "Placements"},
        ]:
            await db.collection("events").insert_one(ev)

    if await db.collection("hostel_transport").count_documents({}) == 0:
        for ht in [
            {"_id": "ht-1", "type": "Hostel", "code": "BH-A-204", "name": "Boys Hostel Block A - Room 204", "capacity": 4, "occupied": 4, "warden_or_driver": "Sri K. Venkatesh (Warden)", "route_or_block": "Main Campus North Wing", "fee_annual": 52000, "status": "Active"},
            {"_id": "ht-2", "type": "Hostel", "code": "GH-B-112", "name": "Girls Hostel Block B - Room 112", "capacity": 4, "occupied": 3, "warden_or_driver": "Smt. R. Padma (Warden)", "route_or_block": "Main Campus East Wing", "fee_annual": 52000, "status": "Active"},
            {"_id": "ht-3", "type": "Transport", "code": "BUS-07", "name": "Route 07 - Nellore Magunta Layout", "capacity": 52, "occupied": 48, "warden_or_driver": "M. Srinivas (Driver)", "route_or_block": "Magunta Layout -> Dargamitta -> SVCN", "fee_annual": 22000, "status": "Active"},
        ]:
            await db.collection("hostel_transport").insert_one(ht)

    if await db.collection("settings").count_documents({}) == 0:
        await db.collection("settings").insert_one({
            "_id": "sys-config",
            "college_name": "SREE VENKATESWARA COLLEGE OF ENGINEERING",
            "short_name": "SVCN COLLEGE",
            "location": "Nellore, Andhra Pradesh",
            "accreditation": "NAAC Accredited 'A' • NBA Accredited",
            "academic_year": "2026-27",
            "semester": "Odd Semester",
            "campus_status": "Active",
            "working_day_label": "Regular Working Day",
            "baseline_ug_students": 3835,
            "baseline_pg_students": 1588,
            "baseline_professors": 143,
            "baseline_asst_professors": 116,
            "baseline_fee_collected_cr": 4.82,
            "fee_target_cr": 5.20,
            "baseline_placement_offers": 612,
            "highest_package_lpa": 24,
            "placement_pct": 84.2,
            "todays_attendance_pct": 93.6,
        })

    # --- NEW EXTENDED ROLE-BASED COLLECTIONS ---
    if await db.collection("books").count_documents({}) == 0:
        for b in [
            {"_id": "bk-1", "isbn": "978-0134685991", "title": "Effective Java", "author": "Joshua Bloch", "category": "Computer Science", "total_copies": 18, "available_copies": 15, "shelf": "CS-R1-A"},
            {"_id": "bk-2", "isbn": "978-0262046305", "title": "Introduction to Algorithms (CLRS)", "author": "Thomas H. Cormen", "category": "Computer Science", "total_copies": 25, "available_copies": 21, "shelf": "CS-R2-B"},
            {"_id": "bk-3", "isbn": "978-0078022159", "title": "Database System Concepts", "author": "Silberschatz", "category": "Computer Science", "total_copies": 20, "available_copies": 18, "shelf": "CS-R3-A"},
            {"_id": "bk-4", "isbn": "978-0133594140", "title": "Digital Signal Processing", "author": "Proakis & Manolakis", "category": "Electronics", "total_copies": 14, "available_copies": 12, "shelf": "EC-R1-C"},
            {"_id": "bk-5", "isbn": "978-0073380537", "title": "Electric Machinery Fundamentals", "author": "Stephen J. Chapman", "category": "Electrical", "total_copies": 12, "available_copies": 11, "shelf": "EE-R2-A"},
        ]:
            await db.collection("books").insert_one(b)

    if await db.collection("library_transactions").count_documents({}) == 0:
        for tx in [
            {"_id": "ltx-1", "book_id": "bk-1", "book_title": "Effective Java", "isbn": "978-0134685991", "borrower_id": "23JN1A0501", "borrower_name": "A. Sai Charan", "borrower_role": "Student", "issue_date": "2026-12-10", "due_date": "2026-12-24", "return_date": "", "fine_amount": 40, "status": "Overdue"},
            {"_id": "ltx-2", "book_id": "bk-2", "book_title": "Introduction to Algorithms (CLRS)", "isbn": "978-0262046305", "borrower_id": "23JN1A0412", "borrower_name": "K. Divya Sree", "borrower_role": "Student", "issue_date": "2026-12-20", "due_date": "2027-01-03", "return_date": "", "fine_amount": 0, "status": "Issued"},
            {"_id": "ltx-3", "book_id": "bk-3", "book_title": "Database System Concepts", "isbn": "978-0078022159", "borrower_id": "SVCN-FAC-102", "borrower_name": "Prof. S. Lakshmi Narayana", "borrower_role": "Faculty", "issue_date": "2026-12-01", "due_date": "2026-12-15", "return_date": "2026-12-14", "fine_amount": 0, "status": "Returned"},
        ]:
            await db.collection("library_transactions").insert_one(tx)

    if await db.collection("applicants").count_documents({}) == 0:
        for ap in [
            {"_id": "app-1", "application_no": "SVCN-APP-2026-101", "user_email": "applicant@svcn.ac.in", "name": "B. Tejaswi", "email": "applicant@svcn.ac.in", "phone": "+91 90001 77881", "dob": "2008-04-12", "gender": "Female", "course_applied": "B.Tech", "department_applied": "CSE", "tenth_pct": 94.5, "twelfth_pct": 92.8, "eapcet_rank": 11420, "documents_submitted": "SSC, Inter Memo, EAPCET Rank Card, TC", "verification_status": "Verified", "fee_paid": True, "fee_amount": 1000, "status": "Pending Approval", "rejection_reason": "", "admission_number": "", "student_id": "", "created_at": "2026-12-22"},
            {"_id": "app-2", "application_no": "SVCN-APP-2026-102", "user_email": "k.rohit@gmail.com", "name": "K. Rohit Kumar", "email": "k.rohit@gmail.com", "phone": "+91 91234 56780", "dob": "2008-08-19", "gender": "Male", "course_applied": "B.Tech", "department_applied": "ECE", "tenth_pct": 88.0, "twelfth_pct": 86.5, "eapcet_rank": 22540, "documents_submitted": "SSC, Inter Memo", "verification_status": "Pending Verification", "fee_paid": True, "fee_amount": 1000, "status": "New", "rejection_reason": "", "admission_number": "", "student_id": "", "created_at": "2026-12-26"},
        ]:
            await db.collection("applicants").insert_one(ap)

    if await db.collection("exam_marks").count_documents({}) == 0:
        for mk in [
            {"_id": "mk-1", "exam_code": "R23-SEM5-END", "student_id": "23JN1A0501", "student_name": "A. Sai Charan", "department": "CSE", "semester": "V", "subject_code": "23CS501", "subject_name": "Compiler Design", "internal": 28, "external": 60, "total": 88, "grade": "A+", "credits": 3, "is_backlog": False, "submitted_by": "Prof. S. Lakshmi Narayana", "status": "Published"},
            {"_id": "mk-2", "exam_code": "R23-SEM5-END", "student_id": "22JN1A0544", "student_name": "P. Harsha Vardhan", "department": "CSE", "semester": "VII", "subject_code": "22CS701", "subject_name": "Cloud Architecture", "internal": 27, "external": 58, "total": 85, "grade": "A+", "credits": 3, "is_backlog": False, "submitted_by": "Prof. S. Lakshmi Narayana", "status": "Pending Verification"},
            {"_id": "mk-3", "exam_code": "R23-SEM5-END", "student_id": "23JN1A0219", "student_name": "R. Karthikeya", "department": "EEE", "semester": "V", "subject_code": "23EE501", "subject_name": "Power Systems - II", "internal": 15, "external": 21, "total": 36, "grade": "F", "credits": 3, "is_backlog": True, "submitted_by": "Dr. K. Suresh Babu", "status": "Pending Verification"},
        ]:
            await db.collection("exam_marks").insert_one(mk)

    if await db.collection("revaluations").count_documents({}) == 0:
        await db.collection("revaluations").insert_one({
            "_id": "rev-1",
            "student_id": "23JN1A0219",
            "student_name": "R. Karthikeya",
            "subject_code": "23EE501",
            "subject_name": "Power Systems - II",
            "reason": "Requesting recounting of Part-B Q4 & Q7",
            "status": "Pending",
            "updated_marks": 36,
            "created_at": "2026-12-27",
        })

    if await db.collection("companies").count_documents({}) == 0:
        for co in [
            {"_id": "cmp-1", "name": "Tech Mahindra", "industry": "IT Services & Consulting", "website": "https://www.techmahindra.com", "hr_name": "Ms. Sneha Sharma", "hr_email": "recruiter@techmahindra.com", "hr_phone": "+91 98850 88990", "verified": True, "status": "Verified"},
            {"_id": "cmp-2", "name": "Infosys", "industry": "Digital Transformation", "website": "https://www.infosys.com", "hr_name": "Mr. Arvind Rao", "hr_email": "campus@infosys.com", "hr_phone": "+91 98851 22334", "verified": True, "status": "Verified"},
        ]:
            await db.collection("companies").insert_one(co)

    if await db.collection("jobs").count_documents({}) == 0:
        for jb in [
            {"_id": "job-1", "company_id": "cmp-1", "company_name": "Tech Mahindra", "recruiter_email": "recruiter@techmahindra.com", "title": "Associate Software Engineer", "package_lpa": 5.5, "min_cgpa": 6.5, "eligible_depts": "CSE, ECE, IT, AI&DS", "skills": "Java, Python, SQL, React", "drive_date": "2027-01-08", "status": "Open"},
            {"_id": "job-2", "company_id": "cmp-2", "company_name": "Infosys", "recruiter_email": "campus@infosys.com", "title": "Specialist Programmer", "package_lpa": 9.5, "min_cgpa": 7.5, "eligible_depts": "CSE, IT, AI&DS", "skills": "DSA, System Design, Cloud", "drive_date": "2027-01-18", "status": "Open"},
        ]:
            await db.collection("jobs").insert_one(jb)

    if await db.collection("job_applications").count_documents({}) == 0:
        for ja in [
            {"_id": "japp-1", "job_id": "job-1", "company_name": "Tech Mahindra", "job_title": "Associate Software Engineer", "recruiter_email": "recruiter@techmahindra.com", "student_id": "23JN1A0501", "student_name": "A. Sai Charan", "department": "CSE", "cgpa": 8.92, "resume_url": "https://svcn.ac.in/resumes/23JN1A0501.pdf", "interview_date": "2027-01-08 10:30 AM", "package_lpa": 5.5, "offer_letter_url": "", "status": "Shortlisted"},
            {"_id": "japp-2", "job_id": "job-1", "company_name": "Tech Mahindra", "job_title": "Associate Software Engineer", "recruiter_email": "recruiter@techmahindra.com", "student_id": "22JN1A0544", "student_name": "P. Harsha Vardhan", "department": "CSE", "cgpa": 9.15, "resume_url": "https://svcn.ac.in/resumes/22JN1A0544.pdf", "interview_date": "2027-01-08 11:15 AM", "package_lpa": 5.5, "offer_letter_url": "https://svcn.ac.in/offers/TM-22JN1A0544.pdf", "status": "Selected"},
        ]:
            await db.collection("job_applications").insert_one(ja)

    if await db.collection("assignments").count_documents({}) == 0:
        for asg in [
            {"_id": "asg-1", "department": "CSE", "semester": "V", "subject": "Compiler Design", "title": "LL(1) Parser Implementation in Python", "due_date": "2027-01-05", "faculty": "Prof. S. Lakshmi Narayana", "status": "Open"},
            {"_id": "asg-2", "department": "CSE", "semester": "V", "subject": "Machine Learning", "title": "SVM & Random Forest Comparison Lab", "due_date": "2027-01-09", "faculty": "Dr. M. Venkata Reddy", "status": "Open"},
        ]:
            await db.collection("assignments").insert_one(asg)

    if await db.collection("hr_payroll").count_documents({}) == 0:
        for hr in [
            {"_id": "hr-1", "employee_id": "SVCN-FAC-101", "name": "Dr. M. Venkata Reddy", "department": "CSE", "designation": "Professor & HOD", "basic_salary": 115000, "allowances": 25000, "deductions": 12000, "net_salary": 128000, "pay_month": "Dec 2026", "status": "Paid"},
            {"_id": "hr-2", "employee_id": "SVCN-FAC-102", "name": "Prof. S. Lakshmi Narayana", "department": "CSE", "designation": "Associate Professor", "basic_salary": 85000, "allowances": 18000, "deductions": 8500, "net_salary": 94500, "pay_month": "Dec 2026", "status": "Paid"},
            {"_id": "hr-3", "employee_id": "SVCN-FAC-103", "name": "Dr. B. Padmavathi", "department": "ECE", "designation": "Professor & HOD", "basic_salary": 112000, "allowances": 24000, "deductions": 11500, "net_salary": 124500, "pay_month": "Dec 2026", "status": "Pending"},
            {"_id": "hr-4", "employee_id": "SVCN-STF-201", "name": "Sri P. Ramesh Babu", "department": "Finance & Accounts", "designation": "Chief Accounts Officer", "basic_salary": 68000, "allowances": 12000, "deductions": 6000, "net_salary": 74000, "pay_month": "Dec 2026", "status": "Paid"},
            {"_id": "hr-5", "employee_id": "SVCN-STF-202", "name": "Smt. K. Annapurna", "department": "Central Library", "designation": "Chief Librarian", "basic_salary": 58000, "allowances": 10000, "deductions": 5000, "net_salary": 63000, "pay_month": "Dec 2026", "status": "Pending"},
        ]:
            await db.collection("hr_payroll").insert_one(hr)

    if await db.collection("audit_logs").count_documents({}) == 0:
        for al in [
            {"_id": "aud-1", "timestamp": "2026-12-28 09:30:00", "actor_email": "admin@svcn.ac.in", "actor_role": "Super Admin", "action": "SYSTEM_INIT", "target": "SVCN ERP Control Center", "details": "Initialized Academic Year 2026-27 Odd Semester configuration"},
            {"_id": "aud-2", "timestamp": "2026-12-28 10:15:00", "actor_email": "exams@svcn.ac.in", "actor_role": "Examination Officer", "action": "PUBLISH_RESULTS", "target": "23JN1A0501 (23CS501)", "details": "Published V Semester Compiler Design results"},
            {"_id": "aud-3", "timestamp": "2026-12-28 10:45:00", "actor_email": "placements@svcn.ac.in", "actor_role": "Placement Officer", "action": "VERIFY_COMPANY", "target": "Tech Mahindra", "details": "Verified partner recruiter profile for 2026-27 campus drives"},
        ]:
            await db.collection("audit_logs").insert_one(al)
