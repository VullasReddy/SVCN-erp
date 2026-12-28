import React, { useEffect, useState } from 'react';
import { X, Headphones, Mail, Phone, MapPin } from 'lucide-react';
import { apiFetch, clearToken, getToken } from './api';
import { DashboardOverview, ModuleKey, RoleName, User } from './types';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { StudentDirectoryModule } from './components/StudentDirectoryModule';
import { CrudModuleView } from './components/CrudModuleView';
import { SettingsReportsView } from './components/SettingsReportsView';
import { LibraryDashboardView } from './components/LibraryDashboardView';
import { AdmissionDashboardView } from './components/AdmissionDashboardView';
import { ExamOfficerDashboardView } from './components/ExamOfficerDashboardView';
import { PlacementRecruiterView } from './components/PlacementRecruiterView';
import { StudentPortalView } from './components/StudentPortalView';
import { ApplicantPortalView } from './components/ApplicantPortalView';
import { HrPayrollView } from './components/HrPayrollView';
import { UserRoleManagementView } from './components/UserRoleManagementView';
import { AuditLogsView } from './components/AuditLogsView';
import FeeNestOfficePanel from './components/FeeNestOfficePanel';
import FeeNestFees from './components/FeeNestFees';

const ROLE_DEFAULT_MODULE: Partial<Record<RoleName, ModuleKey>> = {
  Librarian: 'library',
  'Admission Officer': 'admissions',
  'Examination Officer': 'exam_officer',
  'Placement Officer': 'placement_officer',
  Student: 'student_portal',
  Applicant: 'applicant_portal',
  Recruiter: 'recruiter_portal',
};

const SPECIAL_MODULES: ModuleKey[] = [
  'dashboard',
  'students',
  'settings',
  'reports',
  'library',
  'admissions',
  'exam_officer',
  'placement_officer',
  'student_portal',
  'applicant_portal',
  'recruiter_portal',
  'hr_payroll',
  'user_management',
  'audit_logs',
];

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [dashboardData, setDashboardData] = useState<DashboardOverview | null>(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [createTrigger, setCreateTrigger] = useState(0);

  const loadDashboard = async () => {
    setDashLoading(true);
    try {
      const overview = await apiFetch<DashboardOverview>('/api/dashboard/overview');
      setDashboardData(overview);
    } catch {
      // ignore if token expired
    } finally {
      setDashLoading(false);
    }
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    apiFetch<User>('/api/auth/me')
      .then((u) => {
        setUser(u);
        setActiveModule(ROLE_DEFAULT_MODULE[u.role] || 'dashboard');
        loadDashboard();
      })
      .catch(() => {
        clearToken();
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const handleLogin = (loggedUser: User) => {
    setUser(loggedUser);
    setActiveModule(ROLE_DEFAULT_MODULE[loggedUser.role] || 'dashboard');
    loadDashboard();
  };

  const handleLogout = () => {
    clearToken();
    setUser(null);
    setDashboardData(null);
    setActiveModule('dashboard');
  };

  const triggerModuleCreate = (targetModule: ModuleKey) => {
    setActiveModule(targetModule);
    setTimeout(() => setCreateTrigger((c) => c + 1), 60);
  };

  const handleQuickAction = (action: 'enroll' | 'hallticket' | 'notice' | 'fee') => {
    if (!user) return;
    if (action === 'enroll' && user.permissions.modules.includes('students')) {
      triggerModuleCreate('students');
    } else if (action === 'hallticket' && user.permissions.modules.includes('exams')) {
      setActiveModule('exams');
    } else if (action === 'notice' && user.permissions.modules.includes('notices')) {
      triggerModuleCreate('notices');
    } else if (action === 'fee' && user.permissions.modules.includes('fees')) {
      triggerModuleCreate('fees');
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#111C35] flex items-center justify-center text-white text-sm font-semibold">
        Loading SVCN College ERP System...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const academicYear = dashboardData?.college.academic_year || '2026-27';
  const semester = dashboardData?.college.semester || 'Odd Semester';

  return (
    <div className="min-h-screen flex bg-[#F4F6F9]">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        permissions={user.permissions}
        onLogout={handleLogout}
        onOpenSupport={() => setShowSupport(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeModule={activeModule}
          academicYear={academicYear}
          semester={semester}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          user={user}
          onOpenCreateRecord={() => {
            if (activeModule === 'dashboard') {
              triggerModuleCreate('students');
            } else {
              setCreateTrigger((c) => c + 1);
            }
          }}
          onOpenMarkAttendance={() => triggerModuleCreate('attendance')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={handleLogout}
          notices={dashboardData?.recent_notices || []}
          events={dashboardData?.upcoming_events || []}
          onNavigateModule={setActiveModule}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {activeModule === 'dashboard' && (
            <DashboardView
              data={dashboardData}
              loading={dashLoading}
              permissions={user.permissions}
              onNavigate={setActiveModule}
              onQuickAction={handleQuickAction}
            />
          )}

          {activeModule === 'students' && (
            <StudentDirectoryModule
              permissions={user.permissions}
              globalSearch={searchQuery}
              openCreateTrigger={createTrigger}
              onDataChanged={loadDashboard}
            />
          )}

          {activeModule === 'library' && <LibraryDashboardView />}

          {activeModule === 'admissions' && (
            <AdmissionDashboardView onDataChanged={loadDashboard} />
          )}

          {activeModule === 'exam_officer' && (
            <ExamOfficerDashboardView role={user.role} />
          )}

          {(activeModule === 'placement_officer' || activeModule === 'recruiter_portal') && (
            <PlacementRecruiterView role={user.role} />
          )}

          {activeModule === 'student_portal' && <StudentPortalView />}

          {activeModule === 'applicant_portal' && <ApplicantPortalView />}

          {activeModule === 'hr_payroll' && <HrPayrollView />}

          {activeModule === 'user_management' && <UserRoleManagementView />}

          {activeModule === 'audit_logs' && <AuditLogsView />}

          {activeModule === 'fees' && ['Super Admin', 'Principal', 'Accountant'].includes(user.role) && (
            <FeeNestOfficePanel canSync={['Super Admin', 'Accountant'].includes(user.role)} />
          )}
          {activeModule === 'fees' && ['Student', 'Parent'].includes(user.role) && (
            <div className="mb-4 bg-white rounded-xl border border-slate-200 p-4"><FeeNestFees /></div>
          )}

          {!SPECIAL_MODULES.includes(activeModule) && (
            <CrudModuleView
              moduleKey={activeModule}
              permissions={user.permissions}
              globalSearch={searchQuery}
              openCreateTrigger={createTrigger}
              onDataChanged={loadDashboard}
            />
          )}

          {(activeModule === 'settings' || activeModule === 'reports') && (
            <SettingsReportsView
              mode={activeModule}
              user={user}
              permissions={user.permissions}
              onSettingsUpdated={loadDashboard}
            />
          )}
        </main>
      </div>

      {/* Support Center Modal */}
      {showSupport && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#F5D076]" />
                <h3 className="text-sm font-bold">SVCN ERP Support Center</h3>
              </div>
              <button onClick={() => setShowSupport(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-600">
              <p className="font-semibold text-[#111C35]">
                Sree Venkateswara College of Engineering (Autonomous)
              </p>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#A82424]" />
                <span>North Rajupalem, Kodavaluru (M), Nellore - 524316, AP</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#A82424]" />
                <span>erp-support@svcn.ac.in</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#A82424]" />
                <span>+91 861-2345678 (Extn: 104 - ERP Cell)</span>
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setShowSupport(false)}
                  className="px-4 py-2 rounded-lg bg-[#111C35] text-white font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
