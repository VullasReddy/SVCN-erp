import React from 'react';
import {
  Home,
  Users,
  UserCheck,
  CalendarCheck,
  FileText,
  Calendar,
  BookOpen,
  Briefcase,
  CircleDollarSign,
  Bell,
  Building2,
  Settings,
  BarChart3,
  Headphones,
  LogOut,
  X,
  Library,
  ClipboardCheck,
  Award,
  GraduationCap,
  UserPlus,
  Building,
  Wallet,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import { ModuleKey, RolePermissions } from '../types';
import { SvcnLogo } from './SvcnLogo';

interface SidebarProps {
  activeModule: ModuleKey;
  onSelectModule: (mod: ModuleKey) => void;
  permissions: RolePermissions;
  onLogout: () => void;
  onOpenSupport: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  key: ModuleKey;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Core',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: Home },
      { key: 'student_portal', label: 'Student Portal', icon: GraduationCap },
      { key: 'applicant_portal', label: 'Applicant Portal', icon: UserPlus },
      { key: 'recruiter_portal', label: 'Recruiter Portal', icon: Building },
      { key: 'students', label: 'Student Directory', icon: Users },
      { key: 'faculty', label: 'Faculty & Staff', icon: UserCheck },
      { key: 'attendance', label: 'Attendance Tracker', icon: CalendarCheck },
    ],
  },
  {
    title: 'Academics & Cells',
    items: [
      { key: 'exams', label: 'Exams & Grading', icon: FileText },
      { key: 'exam_officer', label: 'Examination Cell', icon: Award },
      { key: 'timetables', label: 'Timetables', icon: Calendar },
      { key: 'courses', label: 'Syllabus & Courses', icon: BookOpen },
      { key: 'library', label: 'Central Library', icon: Library },
      { key: 'admissions', label: 'Admissions Cell', icon: ClipboardCheck },
      { key: 'placements', label: 'Placements & Training', icon: Briefcase },
      { key: 'placement_officer', label: 'Placement Cell', icon: Briefcase },
    ],
  },
  {
    title: 'Admin & Finance',
    items: [
      { key: 'fees', label: 'Fee Management', icon: CircleDollarSign },
      { key: 'hr_payroll', label: 'HR & Payroll', icon: Wallet },
      { key: 'notices', label: 'Notices & Circulars', icon: Bell },
      { key: 'hostel_transport', label: 'Hostel & Transport', icon: Building2 },
      { key: 'user_management', label: 'Users & Permissions', icon: ShieldCheck },
      { key: 'audit_logs', label: 'Audit Logs', icon: Activity },
      { key: 'settings', label: 'Systems & Settings', icon: Settings },
      { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  permissions,
  onLogout,
  onOpenSupport,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarContent = (
    <aside className="w-[230px] h-full bg-[#111C35] text-white flex flex-col select-none shrink-0">
      {/* Brand Header matching screenshot */}
      <div className="px-4 pt-5 pb-4 border-b border-white/10 flex flex-col items-center text-center relative">
        <button
          onClick={onCloseMobile}
          className="lg:hidden absolute right-3 top-3 text-slate-400 hover:text-white"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
        <SvcnLogo className="w-16 h-16 mb-2" />
        <div className="text-[15px] font-extrabold tracking-wide text-white leading-tight">
          SVCN COLLEGE
        </div>
        <div className="text-[9.5px] font-semibold tracking-wider text-slate-300 uppercase mt-0.5">
          ERP MANAGEMENT SYSTEM
        </div>
        <div className="text-[10px] text-slate-400 mt-0.5">
          Autonomous • Nellore, AP
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) =>
            permissions.modules.includes(item.key)
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title}>
              <div className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 tracking-wide">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => {
                        onSelectModule(item.key);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#A82424] text-white shadow-sm'
                          : 'text-slate-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Footer Links */}
      <div className="px-3 py-3 border-t border-white/10 space-y-0.5">
        <button
          onClick={() => {
            onOpenSupport();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-300 hover:bg-white/8 hover:text-white transition-colors cursor-pointer"
        >
          <Headphones className="w-4 h-4 shrink-0" />
          <span>Support Center</span>
        </button>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <div className="hidden lg:block h-screen sticky top-0">{sidebarContent}</div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
