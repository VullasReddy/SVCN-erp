import React, { useEffect, useState } from 'react';
import { ClipboardList, Clock, CheckCircle2, XCircle, ShieldCheck, Download, X } from 'lucide-react';
import { apiFetch, downloadReport } from '../api';

export const AdmissionDashboardView: React.FC<{ onDataChanged?: () => void }> = ({ onDataChanged }) => {
  const [summary, setSummary] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [error, setError] = useState('');

  const [approveTarget, setApproveTarget] = useState<any | null>(null);
  const [allocForm, setAllocForm] = useState({ department: 'CSE', course: 'B.Tech', section: 'A', semester: 'I' });

  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadAll = async () => {
    try {
      const [s, a] = await Promise.all([
        apiFetch<any>('/api/admissions/summary'),
        apiFetch<any[]>(`/api/admissions/applicants?status=${encodeURIComponent(statusFilter)}`),
      ]);
      setSummary(s);
      setApps(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admissions');
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const verifyDocs = async (id: string) => {
    await apiFetch(`/api/admissions/applicants/${id}/verify`, { method: 'POST' });
    loadAll();
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveTarget) return;
    setError('');
    try {
      await apiFetch(`/api/admissions/applicants/${approveTarget._id}/approve`, {
        method: 'POST',
        body: JSON.stringify(allocForm),
      });
      setApproveTarget(null);
      await loadAll();
      onDataChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed');
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    await apiFetch(`/api/admissions/applicants/${rejectTarget._id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason: rejectReason }),
    });
    setRejectTarget(null);
    setRejectReason('');
    loadAll();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        {[
          { label: 'Total Applications', value: summary?.total_applications ?? 0, icon: ClipboardList },
          { label: 'New Applications', value: summary?.new_applications ?? 0, icon: Clock },
          { label: 'Pending Verification', value: summary?.pending_verification ?? 0, icon: ShieldCheck },
          { label: 'Approved & Enrolled', value: summary?.approved_applications ?? 0, icon: CheckCircle2 },
          { label: 'Rejected', value: summary?.rejected_applications ?? 0, icon: XCircle },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-[#FDF2F2] border border-[#F8D7DA] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-[#A82424]" />
              </div>
              <div>
                <div className="text-[11px] text-slate-500 font-medium">{k.label}</div>
                <div className="text-lg font-extrabold text-[#111C35]">{k.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424]">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#111C35]">Filter Status:</span>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
            {['All', 'New', 'Pending Approval', 'Approved', 'Rejected'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => downloadReport('applicants', 'csv')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5" /> CSV</button>
          <button onClick={() => downloadReport('applicants', 'pdf')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5 text-[#A82424]" /> PDF</button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">App No</th>
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-4">Course / Dept</th>
                <th className="py-3 px-4">EAPCET / 12th</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Fee</th>
                <th className="py-3 px-4">Status / Student ID</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apps.map((a) => (
                <tr key={a._id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-semibold text-[#111C35]">{a.application_no}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#111C35]">{a.name}</div>
                    <div className="text-[10.5px] text-slate-500">{a.email} • {a.phone}</div>
                  </td>
                  <td className="py-3 px-4">{a.course_applied} • {a.department_applied}</td>
                  <td className="py-3 px-4">Rank: {a.eapcet_rank} ({a.twelfth_pct}%)</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${a.verification_status === 'Verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {a.verification_status}
                    </span>
                  </td>
                  <td className="py-3 px-4">{a.fee_paid ? <span className="text-emerald-700 font-semibold">Paid</span> : <span className="text-[#A82424]">Pending</span>}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold">{a.status}</div>
                    {a.student_id && <div className="text-[10.5px] text-emerald-700 font-mono">{a.student_id}</div>}
                    {a.rejection_reason && <div className="text-[10.5px] text-[#A82424]">{a.rejection_reason}</div>}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                    {a.verification_status !== 'Verified' && a.status !== 'Rejected' && (
                      <button onClick={() => verifyDocs(a._id)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111C35] font-semibold cursor-pointer">
                        Verify Docs
                      </button>
                    )}
                    {a.status !== 'Approved' && a.status !== 'Rejected' && (
                      <>
                        <button
                          onClick={() => {
                            setApproveTarget(a);
                            setAllocForm({ department: a.department_applied || 'CSE', course: a.course_applied || 'B.Tech', section: 'A', semester: 'I' });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer"
                        >
                          Approve &amp; Enroll
                        </button>
                        <button onClick={() => setRejectTarget(a)} className="px-2.5 py-1 rounded-lg bg-[#A82424] text-white font-semibold cursor-pointer">
                          Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Approve & Allocate Modal */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Approve &amp; Enroll: {approveTarget.name}</h3>
              <button onClick={() => setApproveTarget(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleApprove} className="p-5 space-y-3 text-xs">
              <p className="text-slate-600">Approving will generate an official Admission Number, Student ID, and Student ERP login account without duplicates.</p>
              <div>
                <label className="font-semibold">Allocate Department</label>
                <select value={allocForm.department} onChange={(e) => setAllocForm({ ...allocForm, department: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  {['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI&DS'].map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="font-semibold">Course</label><input value={allocForm.course} onChange={(e) => setAllocForm({ ...allocForm, course: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
                <div><label className="font-semibold">Semester</label><input value={allocForm.semester} onChange={(e) => setAllocForm({ ...allocForm, semester: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
                <div><label className="font-semibold">Section</label><input value={allocForm.section} onChange={(e) => setAllocForm({ ...allocForm, section: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setApproveTarget(null)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-700 text-white rounded-lg font-semibold cursor-pointer">Confirm Enrollment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Reject Application: {rejectTarget.name}</h3>
              <button onClick={() => setRejectTarget(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleReject} className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-semibold">Rejection Reason *</label>
                <textarea required rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" placeholder="Specify missing documents or eligibility criteria..." />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRejectTarget(null)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Confirm Rejection</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
