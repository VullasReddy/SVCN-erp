import React, { useState } from 'react';
import {
  Search,
  Plus,
  Bell,
  Calendar,
  Menu,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { EventRecord, ModuleKey, NoticeRecord, User } from '../types';

interface TopBarProps {
  activeModule: ModuleKey;
  academicYear: string;
  semester: string;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  user: User;
  onOpenCreateRecord: () => void;
  onOpenMarkAttendance: () => void;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
  notices: NoticeRecord[];
  events: EventRecord[];
  onNavigateModule: (mod: ModuleKey) => void;
}

const MODULE_TITLES: Record<ModuleKey, string> = {
  dashboard: 'Dashboard',
  students: 'Student Directory',
  faculty: 'Faculty & Staff',
  attendance: 'Attendance Tracker',
  exams: 'Exams & Grading',
  timetables: 'Timetables',
  courses: 'Syllabus & Courses',
  placements: 'Placements & Training',
  fees: 'Fee Management',
  notices: 'Notices & Circulars',
  hostel_transport: 'Hostel & Transport',
  library: 'Central Library',
  admissions: 'Admissions Cell',
  exam_officer: 'Examination Cell',
  placement_officer: 'Placement Cell',
  student_portal: 'Student Portal',
  applicant_portal: 'Applicant Portal',
  recruiter_portal: 'Recruiter Portal',
  hr_payroll: 'HR & Payroll',
  user_management: 'Users, Roles & Permissions',
  audit_logs: 'Audit Logs & Control Center',
  settings: 'Systems & Settings',
  reports: 'Reports & Analytics',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeModule,
  academicYear,
  semester,
  searchQuery,
  onSearchChange,
  user,
  onOpenCreateRecord,
  onOpenMarkAttendance,
  onOpenMobileMenu,
  onLogout,
  notices,
  events,
  onNavigateModule,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3 sticky top-0 z-30">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Left Title & Academic Year */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-[16px] lg:text-[17px] font-bold text-[#111C35] leading-tight">
              {MODULE_TITLES[activeModule]} / SVCN Campus Overview
            </h1>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Academic Year: {academicYear} | {semester}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Search Input */}
          <div className="relative hidden md:block w-64 xl:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search students, faculty, records, notices..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111C35]/15 focus:bg-white"
            />
          </div>

          {/* + Create Record */}
          {user.permissions.can_create && (
            <button
              onClick={onOpenCreateRecord}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111C35] hover:bg-[#1C2C52] text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Record</span>
            </button>
          )}

          {/* + Mark Attendance */}
          {user.permissions.modules.includes('attendance') && user.permissions.can_create && (
            <button
              onClick={onOpenMarkAttendance}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#A82424] hover:bg-[#8E1C1C] text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Mark Attendance</span>
            </button>
          )}

          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowCalendar(false);
                setShowProfileMenu(false);
              }}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 relative cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#A82424] text-white text-[9px] font-bold flex items-center justify-center">
                {notices.length || 4}
              </span>
            </button>
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#111C35]">Recent Notices</span>
                  <button
                    onClick={() => {
                      setShowNotifications(false);
                      onNavigateModule('notices');
                    }}
                    className="text-[11px] text-[#A82424] font-semibold hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {notices.slice(0, 4).map((n) => (
                    <div key={n._id} className="p-2 rounded-lg bg-slate-50 text-xs">
                      <div className="font-semibold text-[#111C35]">{n.title}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {n.date} • {n.category}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Calendar Icon */}
          <div className="relative">
            <button
              onClick={() => {
                setShowCalendar(!showCalendar);
                setShowNotifications(false);
                setShowProfileMenu(false);
              }}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Academic Calendar"
            >
              <Calendar className="w-4 h-4" />
            </button>
            {showCalendar && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-40">
                <div className="text-xs font-bold text-[#111C35] mb-2">Upcoming Academic Events</div>
                <div className="space-y-2">
                  {events.map((ev) => (
                    <div key={ev._id} className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50">
                      <div className="w-9 h-9 rounded-lg bg-[#111C35] text-white flex flex-col items-center justify-center shrink-0">
                        <span className="text-[9px] uppercase">{ev.month}</span>
                        <span className="text-xs font-bold leading-none">{ev.day}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#111C35] truncate">{ev.title}</div>
                        <div className="text-[10px] text-slate-500 truncate">{ev.subtitle}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="relative pl-2 border-l border-slate-200">
            <button
              onClick={() => {
                setShowProfileMenu(!showProfileMenu);
                setShowNotifications(false);
                setShowCalendar(false);
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <img
                src={user.avatar || 'https://api.dicebear.com/9.x/initials/svg?seed=SVCN'}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-200"
              />
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-bold text-[#111C35]">{user.name}</div>
                <div className="text-[10px] text-slate-500">{user.designation}</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-40">
                <div className="px-3 py-2 border-b border-slate-100">
                  <div className="text-xs font-bold text-[#111C35]">{user.name}</div>
                  <div className="text-[10px] text-slate-500">{user.email}</div>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#111C35]/10 text-[#111C35] text-[10px] font-semibold">
                    Role: {user.role}
                  </span>
                </div>
                <button
                  onClick={onLogout}
                  className="w-full mt-1 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#A82424] hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out / Switch Role</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
