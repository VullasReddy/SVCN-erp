import React, { useEffect, useState } from 'react';
import {
  User, CalendarCheck, Award, IndianRupee, BookOpen, Briefcase,
  Printer, CheckCircle2, CreditCard, RefreshCw, X,
} from 'lucide-react';
import { apiFetch } from '../api';

export const StudentPortalView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'overview' | 'academics' | 'exams' | 'fees' | 'campus' | 'placements'>('overview');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [showPayModal, setShowPayModal] = useState(false);
  const [payForm, setPayForm] = useState({ amount: 12500, category: 'Tuition', mode: 'UPI' });

  const [showRevModal, setShowRevModal] = useState(false);
  const [revForm, setRevForm] = useState({ subject_code: '', subject_name: '', reason: '' });

  const loadPortal = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<any>('/api/student-portal/me');
      setData(res);
      if (res.student?.fee_due > 0) {
        setPayForm((p) => ({ ...p, amount: res.student.fee_due }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student portal');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortal();
  }, []);

  const handlePayFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const receipt = await apiFetch<any>('/api/student-portal/pay-fee', {
        method: 'POST',
        body: JSON.stringify(payForm),
      });
      setShowPayModal(false);
      setMsg(`Payment successful! Receipt No: ${receipt.receipt_no}`);
      await loadPortal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    }
  };

  const handleApplyJob = async (jobId: string) => {
    setError('');
    setMsg('');
    try {
      await apiFetch(`/api/placement-portal/jobs/${jobId}/apply`, { method: 'POST' });
      setMsg('Successfully applied for the placement drive!');
      await loadPortal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Application failed');
    }
  };

  const handleReval = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/exam-officer/revaluations', { method: 'POST', body: JSON.stringify(revForm) });
    setShowRevModal(false);
    setMsg('Revaluation request submitted to Examination Cell.');
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-500">Loading your SVCN Student Portal...</div>;
  }
  if (!data) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-[#A82424]">
        {error || 'Unable to load Student Portal.'}
      </div>
    );
  }

  const { student, attendance, timetable, courses, marks, exams, fees, assignments, notices, library_history, hostel_transport, jobs, my_applications } = data;
  const appliedJobIds = new Set(my_applications.map((a: any) => a.job_id));

  return (
    <div className="space-y-4">
      {/* Personal Student Banner */}
      <div className="bg-[#111C35] text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img src={student.photo} alt={student.name} className="w-16 h-16 rounded-full bg-white border-2 border-[#F5D076]" />
          <div>
            <h2 className="text-lg font-extrabold">{student.name}</h2>
            <p className="text-xs text-slate-300">
              ID: <span className="font-mono text-[#F5D076]">{student.student_id}</span> • Adm: {student.admission_number} • {student.course} {student.department} (Sem {student.semester} - Sec {student.section})
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">{student.email} • {student.phone}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-center">
          <div className="px-4 py-2 rounded-lg bg-white/10">
            <div className="text-[10px] text-slate-300 uppercase">Attendance</div>
            <div className="text-lg font-extrabold text-emerald-400">{student.attendance_pct}%</div>
          </div>
          <div className="px-4 py-2 rounded-lg bg-white/10">
            <div className="text-[10px] text-slate-300 uppercase">CGPA</div>
            <div className="text-lg font-extrabold text-[#F5D076]">{student.cgpa}</div>
          </div>
          <div className="px-4 py-2 rounded-lg bg-white/10">
            <div className="text-[10px] text-slate-300 uppercase">Fee Due</div>
            <div className="text-lg font-extrabold text-white">₹{Number(student.fee_due || 0).toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-semibold flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{msg}</div>}
      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424]">{error}</div>}

      {/* Navigation Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-2 flex flex-wrap gap-1.5">
        {[
          { key: 'overview', label: 'Attendance & Notices', icon: CalendarCheck },
          { key: 'academics', label: 'Timetable & Subjects', icon: BookOpen },
          { key: 'exams', label: 'Marks, Results & Hall Tickets', icon: Award },
          { key: 'fees', label: 'Fees & Receipts', icon: IndianRupee },
          { key: 'campus', label: 'Library, Hostel & Transport', icon: User },
          { key: 'placements', label: 'Placements', icon: Briefcase },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as any)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === t.key ? 'bg-[#A82424] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-[#111C35] mb-3">Daily Subject-Wise Attendance</h3>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] text-slate-500"><tr><th className="p-2">Date</th><th className="p-2">Subject</th><th className="p-2">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.map((a: any) => (
                  <tr key={a._id}><td className="p-2">{a.date}</td><td className="p-2 font-semibold">{a.subject}</td><td className={`p-2 font-bold ${a.status === 'Present' ? 'text-emerald-700' : 'text-[#A82424]'}`}>{a.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-bold text-[#111C35] mb-2">Active Assignments</h3>
              <div className="space-y-2 text-xs">
                {assignments.map((asg: any) => (
                  <div key={asg._id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="font-bold text-[#111C35]">{asg.title}</div>
                    <div className="text-[11px] text-slate-500">{asg.subject} • Due: {asg.due_date} • {asg.faculty}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-bold text-[#111C35] mb-2">Latest College Notices</h3>
              <div className="space-y-2 text-xs">
                {notices.slice(0, 3).map((n: any) => (
                  <div key={n._id} className="p-2 rounded-lg bg-slate-50">
                    <div className="font-semibold text-[#111C35]">{n.title}</div>
                    <div className="text-[10.5px] text-slate-500">{n.date} • {n.category}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'academics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-[#111C35] mb-3">Class Timetable ({student.department})</h3>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px]"><tr><th className="p-2">Day</th><th className="p-2">Slot</th><th className="p-2">Subject</th><th className="p-2">Room</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {timetable.map((t: any) => (
                  <tr key={t._id}><td className="p-2 font-semibold">{t.day}</td><td className="p-2">{t.slot}</td><td className="p-2">{t.subject}</td><td className="p-2">{t.room}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-[#111C35] mb-3">Enrolled Subjects &amp; Syllabus Progress</h3>
            <div className="space-y-2.5 text-xs">
              {courses.map((c: any) => (
                <div key={c._id} className="p-3 rounded-lg border border-slate-100 bg-slate-50">
                  <div className="flex justify-between font-bold text-[#111C35]"><span>{c.course_code} – {c.title}</span><span>{c.credits} Credits</span></div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Faculty: {c.faculty} • Units: {c.units_completed}/{c.total_units}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'exams' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#111C35]">Published Results &amp; Internal Marks (CGPA: {student.cgpa})</h3>
              <div className="flex gap-2">
                <button onClick={() => setShowRevModal(true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer">
                  <RefreshCw className="w-3.5 h-3.5" /> Request Revaluation
                </button>
                <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111C35] text-white text-xs font-semibold cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> Print Hall Ticket / Marks
                </button>
              </div>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px]"><tr><th className="p-2">Subject Code</th><th className="p-2">Subject</th><th className="p-2">Internal</th><th className="p-2">External</th><th className="p-2">Total</th><th className="p-2">Grade</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {(student.exam_results || []).map((r: any) => (
                  <tr key={r.subject_code}><td className="p-2 font-mono">{r.subject_code}</td><td className="p-2 font-semibold">{r.subject}</td><td className="p-2">{r.internal}</td><td className="p-2">{r.external}</td><td className="p-2 font-bold">{r.total}</td><td className="p-2 font-bold text-[#A82424]">{r.grade}</td></tr>
                ))}
                {marks.map((m: any) => (
                  <tr key={m._id}><td className="p-2 font-mono">{m.subject_code}</td><td className="p-2 font-semibold">{m.subject_name}</td><td className="p-2">{m.internal}</td><td className="p-2">{m.external}</td><td className="p-2 font-bold">{m.total}</td><td className="p-2 font-bold text-emerald-700">{m.grade} ({m.status})</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-[#111C35] mb-2">Examination Schedule &amp; Hall Tickets</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {exams.map((ex: any) => (
                <div key={ex._id} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="font-bold text-[#111C35]">{ex.subject_code} – {ex.subject_name}</div>
                  <div className="text-slate-600 mt-0.5">{ex.exam_date} • {ex.session} • {ex.room}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'fees' && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#111C35]">Fee Ledger &amp; Payment Receipts</h3>
              <p className="text-xs text-slate-500">Status: <strong>{student.fee_status}</strong> • Pending Balance: <strong>₹{Number(student.fee_due || 0).toLocaleString('en-IN')}</strong></p>
            </div>
            <button onClick={() => setShowPayModal(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#A82424] text-white text-xs font-semibold cursor-pointer">
              <CreditCard className="w-4 h-4" /> Pay Fee Online
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px]"><tr><th className="p-2">Receipt No</th><th className="p-2">Category</th><th className="p-2">Amount</th><th className="p-2">Date</th><th className="p-2">Mode</th><th className="p-2">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {fees.map((f: any) => (
                <tr key={f._id}><td className="p-2 font-mono font-semibold">{f.receipt_no}</td><td className="p-2">{f.category}</td><td className="p-2 font-bold">₹{Number(f.paid_amount).toLocaleString('en-IN')}</td><td className="p-2">{f.payment_date}</td><td className="p-2">{f.mode}</td><td className="p-2 font-semibold text-emerald-700">{f.status}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'campus' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-[#111C35] mb-3">My Library History</h3>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px]"><tr><th className="p-2">Book</th><th className="p-2">Due Date</th><th className="p-2">Fine</th><th className="p-2">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {library_history.map((l: any) => (
                  <tr key={l._id}><td className="p-2 font-semibold">{l.book_title}</td><td className="p-2">{l.due_date}</td><td className="p-2 text-[#A82424]">₹{l.fine_amount}</td><td className="p-2">{l.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-[#111C35] mb-3">Hostel &amp; Bus Route Directory</h3>
            <div className="space-y-2 text-xs">
              {hostel_transport.map((h: any) => (
                <div key={h._id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="font-bold text-[#111C35]">{h.type}: {h.name}</div>
                  <div className="text-[11px] text-slate-500">{h.route_or_block} • {h.warden_or_driver}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'placements' && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-bold text-[#111C35] mb-3">Campus Placement Opportunities</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {jobs.map((j: any) => {
              const applied = appliedJobIds.has(j._id);
              const myApp = my_applications.find((a: any) => a.job_id === j._id);
              return (
                <div key={j._id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-[#111C35] text-sm">{j.company_name} – {j.title}</div>
                    <div className="text-emerald-700 font-bold mt-0.5">{j.package_lpa} LPA • Min CGPA: {j.min_cgpa}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Skills: {j.skills} • Drive: {j.drive_date}</div>
                  </div>
                  {applied ? (
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold shrink-0">{myApp?.status || 'Applied'}</span>
                  ) : (
                    <button onClick={() => handleApplyJob(j._id)} className="px-3.5 py-1.5 rounded-lg bg-[#A82424] text-white font-semibold cursor-pointer shrink-0">Apply Now</button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Online Fee Payment Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Online Fee Payment</h3>
              <button onClick={() => setShowPayModal(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handlePayFee} className="p-5 space-y-3 text-xs">
              <div><label className="font-semibold">Category</label><select value={payForm.category} onChange={(e) => setPayForm({ ...payForm, category: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"><option>Tuition</option><option>Hostel</option><option>Transport</option><option>Exams</option></select></div>
              <div><label className="font-semibold">Amount (₹)</label><input type="number" min={100} required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Payment Mode</label><select value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"><option>UPI</option><option>NetBanking</option><option>Debit/Credit Card</option></select></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowPayModal(false)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Pay Now</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revaluation Modal */}
      {showRevModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Request Revaluation</h3>
              <button onClick={() => setShowRevModal(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleReval} className="p-5 space-y-3 text-xs">
              <div><label className="font-semibold">Subject Code *</label><input required value={revForm.subject_code} onChange={(e) => setRevForm({ ...revForm, subject_code: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Subject Name *</label><input required value={revForm.subject_name} onChange={(e) => setRevForm({ ...revForm, subject_name: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Reason *</label><textarea required rows={3} value={revForm.reason} onChange={(e) => setRevForm({ ...revForm, reason: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowRevModal(false)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button><button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Submit</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
