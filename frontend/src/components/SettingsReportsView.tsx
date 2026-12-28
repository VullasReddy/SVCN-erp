import React, { useEffect, useState } from 'react';
import { Download, FileText, Save, Shield, CheckCircle2 } from 'lucide-react';
import { apiFetch, downloadReport } from '../api';
import { RolePermissions, User } from '../types';

interface SettingsReportsProps {
  mode: 'settings' | 'reports';
  user: User;
  permissions: RolePermissions;
  onSettingsUpdated: () => void;
}

const REPORT_MODULES = [
  { key: 'students', label: 'Student Directory Report', desc: 'Complete enrolled UG/PG student records, CGPA, attendance & fee status' },
  { key: 'faculty', label: 'Faculty & Staff Report', desc: 'Department-wise professors, qualifications & experience directory' },
  { key: 'attendance', label: 'Attendance Register Report', desc: 'Daily & subject-wise student attendance logs' },
  { key: 'exams', label: 'Examinations & Schedule Report', desc: 'Autonomous semester exam timetables, rooms & status' },
  { key: 'fees', label: 'Fee Collection & Ledger Report', desc: 'Tuition, hostel, transport & exam fee receipts' },
  { key: 'placements', label: 'Placements & Training Report', desc: 'Campus drives, companies, packages & offer counts' },
  { key: 'notices', label: 'Notices & Circulars Archive', desc: 'Official college circulars and target audience logs' },
  { key: 'hostel_transport', label: 'Hostel & Transport Report', desc: 'Hostel room occupancy & Nellore bus route allocations' },
];

export const SettingsReportsView: React.FC<SettingsReportsProps> = ({
  mode,
  user,
  onSettingsUpdated,
}) => {
  const [cfg, setCfg] = useState({
    academic_year: '2026-27',
    semester: 'Odd Semester',
    campus_status: 'Active',
    working_day_label: 'Regular Working Day',
    todays_attendance_pct: 93.6,
    fee_target_cr: 5.2,
  });
  const [rolesData, setRolesData] = useState<{ roles: string[]; permissions: Record<string, RolePermissions> } | null>(null);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<any>('/api/settings').then((d) => {
      if (d && d.academic_year) {
        setCfg({
          academic_year: d.academic_year,
          semester: d.semester,
          campus_status: d.campus_status,
          working_day_label: d.working_day_label,
          todays_attendance_pct: d.todays_attendance_pct,
          fee_target_cr: d.fee_target_cr,
        });
      }
    }).catch(() => {});

    apiFetch<any>('/api/auth/roles').then(setRolesData).catch(() => {});
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    try {
      await apiFetch('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(cfg),
      });
      setSavedMsg('System settings updated and persisted to database.');
      onSettingsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings');
    }
  };

  if (mode === 'reports') {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-base font-bold text-[#111C35]">Reports &amp; Analytics Center</h2>
          <p className="text-xs text-slate-500 mt-1">
            Export live SVCN College ERP records in CSV (Excel) or formatted PDF reports.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {REPORT_MODULES.map((m) => (
            <div
              key={m.key}
              className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4"
            >
              <div>
                <h3 className="text-sm font-bold text-[#111C35]">{m.label}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{m.desc}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => downloadReport(m.key, 'csv')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  onClick={() => downloadReport(m.key, 'pdf')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#111C35] text-white rounded-lg hover:bg-[#1C2C52] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="text-base font-bold text-[#111C35]">Campus Systems &amp; Settings</h2>
        <p className="text-xs text-slate-500 mt-1">
          Configure active academic year, semester, campus status, and role-based access control.
        </p>

        {savedMsg && (
          <div className="mt-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {savedMsg}
          </div>
        )}
        {error && (
          <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424]">
            {error}
          </div>
        )}

        <form onSubmit={saveSettings} className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600">Academic Year</label>
            <input
              value={cfg.academic_year}
              onChange={(e) => setCfg({ ...cfg, academic_year: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600">Active Semester</label>
            <select
              value={cfg.semester}
              onChange={(e) => setCfg({ ...cfg, semester: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg"
            >
              <option value="Odd Semester">Odd Semester</option>
              <option value="Even Semester">Even Semester</option>
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-600">Campus Status</label>
            <select
              value={cfg.campus_status}
              onChange={(e) => setCfg({ ...cfg, campus_status: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg"
            >
              <option value="Active">Active</option>
              <option value="Examination Mode">Examination Mode</option>
              <option value="Vacation">Vacation</option>
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-600">Working Day Label</label>
            <input
              value={cfg.working_day_label}
              onChange={(e) => setCfg({ ...cfg, working_day_label: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600">Today&apos;s Attendance %</label>
            <input
              type="number"
              step="0.1"
              value={cfg.todays_attendance_pct}
              onChange={(e) => setCfg({ ...cfg, todays_attendance_pct: parseFloat(e.target.value) || 0 })}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600">Fee Target (₹ Cr)</label>
            <input
              type="number"
              step="0.01"
              value={cfg.fee_target_cr}
              onChange={(e) => setCfg({ ...cfg, fee_target_cr: parseFloat(e.target.value) || 0 })}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>

          {['Super Admin', 'Principal'].includes(user.role) && (
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A82424] text-white font-semibold cursor-pointer hover:bg-[#8E1C1C]"
              >
                <Save className="w-4 h-4" /> Save Campus Configuration
              </button>
            </div>
          )}
        </form>
      </div>

      {/* RBAC Matrix */}
      {rolesData && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-[#A82424]" />
            <h3 className="text-sm font-bold text-[#111C35]">Role-Based Access Control (RBAC) Matrix</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Create</th>
                  <th className="py-2.5 px-3">Edit</th>
                  <th className="py-2.5 px-3">Delete</th>
                  <th className="py-2.5 px-3">Export</th>
                  <th className="py-2.5 px-3">Accessible Modules</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rolesData.roles.map((r) => {
                  const p = rolesData.permissions[r];
                  return (
                    <tr key={r}>
                      <td className="py-2.5 px-3 font-bold text-[#111C35]">{r}</td>
                      <td className="py-2.5 px-3">{p.can_create ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 px-3">{p.can_edit ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 px-3">{p.can_delete ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 px-3">{p.can_export ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 px-3 text-slate-600">{p.modules.join(', ')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
