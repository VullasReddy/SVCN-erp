import React, { useEffect, useState } from 'react';
import { Award, Calendar, CheckCircle2, FileWarning, Plus, Download, X, RefreshCw } from 'lucide-react';
import { apiFetch, downloadReport } from '../api';
import { RoleName } from '../types';

export const ExamOfficerDashboardView: React.FC<{ role: RoleName }> = ({ role }) => {
  const [summary, setSummary] = useState<any>(null);
  const [marks, setMarks] = useState<any[]>([]);
  const [revs, setRevs] = useState<any[]>([]);
  const [tab, setTab] = useState<'marks' | 'revaluations'>('marks');
  const [showMarksModal, setShowMarksModal] = useState(false);
  const [form, setForm] = useState({
    exam_code: 'R23-SEM5-END', student_id: '23JN1A0501', student_name: 'A. Sai Charan',
    department: 'CSE', semester: 'V', subject_code: '23CS502', subject_name: 'Machine Learning',
    internal: 27, external: 60, credits: 4,
  });
  const [error, setError] = useState('');

  const canPublish = ['Super Admin', 'Principal', 'Examination Officer'].includes(role);

  const loadAll = async () => {
    try {
      const [s, m, r] = await Promise.all([
        apiFetch<any>('/api/exam-officer/summary'),
        apiFetch<any[]>('/api/exam-officer/marks'),
        apiFetch<any[]>('/api/exam-officer/revaluations'),
      ]);
      setSummary(s);
      setMarks(m);
      setRevs(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load exam data');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const submitMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/exam-officer/marks', { method: 'POST', body: JSON.stringify(form) });
      setShowMarksModal(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Marks submission failed');
    }
  };

  const publishMark = async (id: string) => {
    await apiFetch(`/api/exam-officer/marks/${id}/publish`, { method: 'POST' });
    loadAll();
  };

  const resolveRev = async (id: string) => {
    await apiFetch(`/api/exam-officer/revaluations/${id}/resolve?status_val=Completed`, { method: 'POST' });
    loadAll();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Examinations', value: summary?.total_examinations ?? 0, sub: `${summary?.upcoming_exams ?? 0} Upcoming`, icon: Calendar },
          { label: 'Completed Exams', value: summary?.completed_examinations ?? 0, sub: `${summary?.published_results ?? 0} Published Results`, icon: CheckCircle2 },
          { label: 'Pending Marks Verification', value: summary?.pending_marks_verification ?? 0, sub: 'Submitted by Faculty', icon: Award },
          { label: 'Backlogs / Revaluations', value: `${summary?.backlog_count ?? 0} / ${summary?.revaluation_requests ?? 0}`, sub: 'Active tracking', icon: FileWarning },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-xs">
              <div className="w-11 h-11 rounded-lg bg-[#FDF2F2] border border-[#F8D7DA] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-[#A82424]" />
              </div>
              <div>
                <div className="text-[11.5px] text-slate-500 font-medium">{c.label}</div>
                <div className="text-xl font-extrabold text-[#111C35]">{c.value}</div>
                <div className="text-[11px] text-slate-500">{c.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424]">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setTab('marks')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'marks' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Marks Entry &amp; Result Publishing ({marks.length})
          </button>
          <button onClick={() => setTab('revaluations')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'revaluations' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Revaluation Requests ({revs.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => downloadReport('exam_marks', 'csv')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5" /> CSV</button>
          <button onClick={() => downloadReport('exam_marks', 'pdf')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5 text-[#A82424]" /> PDF</button>
          <button onClick={() => setShowMarksModal(true)} className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold bg-[#A82424] text-white rounded-lg cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Submit Marks
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'marks' ? (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Dept / Sem</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Int / Ext</th>
                  <th className="py-3 px-4">Total / Grade</th>
                  <th className="py-3 px-4">Submitted By</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {marks.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#111C35]">{m.student_name}</div>
                      <div className="text-[10.5px] text-slate-500">{m.student_id}</div>
                    </td>
                    <td className="py-3 px-4">{m.department} • Sem {m.semester}</td>
                    <td className="py-3 px-4">{m.subject_code} – {m.subject_name}</td>
                    <td className="py-3 px-4">{m.internal} + {m.external}</td>
                    <td className="py-3 px-4 font-bold">
                      {m.total} <span className={`ml-1 ${m.is_backlog ? 'text-[#A82424]' : 'text-emerald-700'}`}>({m.grade})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{m.submitted_by}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${m.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {canPublish && m.status !== 'Published' && (
                        <button onClick={() => publishMark(m._id)} className="px-3 py-1 rounded-lg bg-[#111C35] text-white font-semibold cursor-pointer">
                          Verify &amp; Publish
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {revs.map((r) => (
                  <tr key={r._id}>
                    <td className="py-3 px-4 font-bold text-[#111C35]">{r.student_name} ({r.student_id})</td>
                    <td className="py-3 px-4">{r.subject_code} – {r.subject_name}</td>
                    <td className="py-3 px-4">{r.reason}</td>
                    <td className="py-3 px-4">{r.created_at}</td>
                    <td className="py-3 px-4 font-semibold">{r.status}</td>
                    <td className="py-3 px-4 text-right">
                      {canPublish && r.status === 'Pending' && (
                        <button onClick={() => resolveRev(r._id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer">
                          <RefreshCw className="w-3 h-3" /> Complete Review
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showMarksModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Submit Student Marks</h3>
              <button onClick={() => setShowMarksModal(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={submitMarks} className="p-5 grid grid-cols-2 gap-3 text-xs">
              <div><label className="font-semibold">Student ID *</label><input required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Student Name *</label><input required value={form.student_name} onChange={(e) => setForm({ ...form, student_name: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Department</label><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Semester</label><input value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Subject Code *</label><input required value={form.subject_code} onChange={(e) => setForm({ ...form, subject_code: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Subject Name *</label><input required value={form.subject_name} onChange={(e) => setForm({ ...form, subject_name: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Internal (0-30)</label><input type="number" min={0} max={30} value={form.internal} onChange={(e) => setForm({ ...form, internal: parseInt(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">External (0-70)</label><input type="number" min={0} max={70} value={form.external} onChange={(e) => setForm({ ...form, external: parseInt(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div className="col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowMarksModal(false)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Submit Marks</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
