export type RoleName =
  | 'Super Admin'
  | 'Principal'
  | 'HOD'
  | 'Faculty'
  | 'Accountant'
  | 'Librarian'
  | 'Admission Officer'
  | 'Examination Officer'
  | 'Placement Officer'
  | 'Student'
  | 'Parent'
  | 'Applicant'
  | 'Recruiter';

export type ModuleKey =
  | 'dashboard'
  | 'students'
  | 'faculty'
  | 'attendance'
  | 'exams'
  | 'timetables'
  | 'courses'
  | 'placements'
  | 'fees'
  | 'notices'
  | 'hostel_transport'
  | 'library'
  | 'admissions'
  | 'exam_officer'
  | 'placement_officer'
  | 'student_portal'
  | 'applicant_portal'
  | 'recruiter_portal'
  | 'hr_payroll'
  | 'user_management'
  | 'audit_logs'
  | 'settings'
  | 'reports';

export interface RolePermissions {
  modules: ModuleKey[];
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_export: boolean;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: RoleName;
  designation: string;
  department: string;
  phone?: string;
  student_id?: string;
  avatar?: string;
  permissions: RolePermissions;
}

export interface DashboardOverview {
  college: {
    name: string;
    short_name: string;
    subtitle: string;
    accreditation: string;
    academic_year: string;
    semester: string;
    campus_status: string;
    todays_attendance_pct: number;
    working_day_label: string;
  };
  kpis: {
    total_students: number;
    ug_students: number;
    pg_students: number;
    student_growth: string;
    total_faculty: number;
    professors: number;
    asst_professors: number;
    fee_collected_cr: number;
    fee_target_cr: number;
    fee_pct: number;
    placement_offers: number;
    highest_lpa: number;
    placement_pct: number | null;
    scope_label?: string;
    fee_collected_inr?: number;
    fee_target_inr?: number;
    fee_due_inr?: number;
    placement_drives?: number;
  };
  dept_stats: Array<{
    department: string;
    performance: number;
    attendance: number;
  }>;
  fee_breakdown: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  recent_notices: NoticeRecord[];
  upcoming_events: EventRecord[];
}

export interface StudentRecord {
  _id: string;
  student_id: string;
  admission_number: string;
  name: string;
  photo: string;
  department: string;
  course: string;
  academic_year: string;
  semester: string;
  section: string;
  email: string;
  phone: string;
  parent_name: string;
  parent_phone: string;
  address: string;
  attendance_pct: number;
  cgpa: number;
  fee_status: string;
  fee_due: number;
  attendance_history?: Array<{ month: string; present: number; total: number; percentage: number }>;
  fee_history?: Array<{ receipt_no: string; date: string; category: string; amount: number; mode: string; status: string }>;
  exam_results?: Array<{ semester: string; subject_code: string; subject: string; internal: number; external: number; total: number; grade: string }>;
}

export interface FacultyRecord {
  _id: string;
  employee_id: string;
  name: string;
  department: string;
  designation: string;
  qualification: string;
  experience_years: number;
  email: string;
  phone: string;
  status: string;
}

export interface AttendanceRecord {
  _id: string;
  date: string;
  department: string;
  semester: string;
  section: string;
  subject: string;
  student_id: string;
  student_name: string;
  status: string;
  marked_by: string;
}

export interface ExamRecord {
  _id: string;
  exam_code: string;
  title: string;
  department: string;
  semester: string;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  session: string;
  room: string;
  status: string;
}

export interface TimetableRecord {
  _id: string;
  department: string;
  semester: string;
  section: string;
  day: string;
  slot: string;
  subject: string;
  faculty: string;
  room: string;
}

export interface CourseRecord {
  _id: string;
  course_code: string;
  title: string;
  department: string;
  semester: string;
  credits: number;
  faculty: string;
  units_completed: number;
  total_units: number;
  regulation: string;
}

export interface PlacementRecord {
  _id: string;
  company: string;
  role: string;
  package_lpa: number;
  drive_date: string;
  eligible_depts: string;
  offers_count: number;
  status: string;
}

export interface FeeRecord {
  _id: string;
  receipt_no: string;
  student_id: string;
  student_name: string;
  department: string;
  category: string;
  amount: number;
  paid_amount: number;
  due_date: string;
  payment_date: string;
  mode: string;
  status: string;
}

export interface NoticeRecord {
  _id: string;
  date: string;
  title: string;
  category: string;
  target: string;
  status: string;
  description?: string;
}

export interface EventRecord {
  _id: string;
  month: string;
  day: string;
  title: string;
  subtitle: string;
  location: string;
  type: string;
}

export interface HostelTransportRecord {
  _id: string;
  type: string;
  code: string;
  name: string;
  capacity: number;
  occupied: number;
  warden_or_driver: string;
  route_or_block: string;
  fee_annual: number;
  status: string;
}
