import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, XCircle, Save, CreditCard } from 'lucide-react';
import { apiFetch } from '../api';

export const ApplicantPortalView: React.FC = () => {
  const [app, setApp] = useState<any>(null);
  const [form, setForm] = useState({
    name: '', phone: '', dob: '2008-05-15', gender: 'Female',
    course_applied: 'B.Tech', department_applied: 'CSE',
    tenth_pct: 90, twelfth_pct: 90, eapcet_rank: 12000,
    documents_submitted: 'SSC, Inter Memo, EAPCET Rank Card', fee_paid: false,
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadApp = async () => {
    try {
      const list = await apiFetch<any[]>('/api/admissions/applicants');
      if (list.length > 0) {
        const first = list[0];
        setApp(first);
        setForm({
          name: first.name, phone: first.phone, dob: first.dob, gender: first.gender,
          course_applied: first.course_applied, department_applied: first.department_applied,
          tenth_pct: first.tenth_pct, twelfth_pct: first.twelfth_pct, eapcet_rank: first.eapcet_rank,
          documents_submitted: first.documents_submitted, fee_paid: first.fee_paid,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load application');
    }
  };

  useEffect(() => {
    loadApp();
  }, []);

  const saveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    setMsg('');
    setError('');
    try {
      await apiFetch(`/api/admissions/applicants/${app._id}`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setMsg('Application details saved successfully.');
      loadApp();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const payAppFee = async () => {
    if (!app) return;
    await apiFetch(`/api/admissions/applicants/${app._id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...form, fee_paid: true }),
    });
    setMsg('Application fee (₹1,000) paid successfully!');
    loadApp();
  };

  if (!app) {
    return <div className="p-8 text-center text-xs text-slate-500">Loading your Admission Application...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="bg-[#111C35] text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] text-[#F5D076] font-semibold uppercase">Application No: {app.application_no}</div>
          <h2 className="text-lg font-extrabold mt-0.5">{app.name} – SVCN Admission Portal</h2>
          <p className="text-xs text-slate-300 mt-0.5">Verification: {app.verification_status} • Fee: {app.fee_paid ? 'Paid (₹1,000)' : 'Pending (₹1,000)'}</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-sm font-bold">
          {app.status === 'Approved' ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : app.status === 'Rejected' ? <XCircle className="w-5 h-5 text-red-400" /> : <Clock className="w-5 h-5 text-amber-300" />}
          <span>Status: {app.status}</span>
        </div>
      </div>

      {app.status === 'Approved' && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          <strong>Congratulations! Your admission is confirmed.</strong> Admission No: <strong>{app.admission_number}</strong> • Student ID: <strong>{app.student_id}</strong>. Sign out and sign back in to access your Student Portal.
        </div>
      )}
      {app.status === 'Rejected' && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-[#A82424]">
          <strong>Application Rejected:</strong> {app.rejection_reason}
        </div>
      )}

      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-semibold">{msg}</div>}
      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424]">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#111C35]">Online Application Form &amp; Document Details</h3>
          {!app.fee_paid && (
            <button onClick={payAppFee} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#A82424] text-white text-xs font-semibold cursor-pointer">
              <CreditCard className="w-4 h-4" /> Pay Application Fee (₹1,000)
            </button>
          )}
        </div>

        <form onSubmit={saveForm} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div><label className="font-semibold text-slate-600">Full Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold text-slate-600">Phone *</label><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold text-slate-600">Date of Birth</label><input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold text-slate-600">Course</label><select value={form.course_applied} onChange={(e) => setForm({ ...form, course_applied: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"><option>B.Tech</option><option>M.Tech</option><option>MBA</option><option>MCA</option></select></div>
          <div><label className="font-semibold text-slate-600">Preferred Department</label><select value={form.department_applied} onChange={(e) => setForm({ ...form, department_applied: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg bg-white">{['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI&DS'].map((d) => <option key={d}>{d}</option>)}</select></div>
          <div><label className="font-semibold text-slate-600">EAPCET / Entrance Rank</label><input type="number" value={form.eapcet_rank} onChange={(e) => setForm({ ...form, eapcet_rank: parseInt(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold text-slate-600">10th Percentage</label><input type="number" step="0.1" value={form.tenth_pct} onChange={(e) => setForm({ ...form, tenth_pct: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold text-slate-600">12th / Inter Percentage</label><input type="number" step="0.1" value={form.twelfth_pct} onChange={(e) => setForm({ ...form, twelfth_pct: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
          <div><label className="font-semibold text-slate-600">Uploaded Documents List</label><input value={form.documents_submitted} onChange={(e) => setForm({ ...form, documents_submitted: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>

          {app.status !== 'Approved' && (
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111C35] text-white font-semibold cursor-pointer">
                <Save className="w-4 h-4" /> Save Application
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
