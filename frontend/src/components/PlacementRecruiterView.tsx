import React, { useEffect, useState } from 'react';
import { Briefcase, Building2, Users, Award, Plus, Download, CheckCircle2, X } from 'lucide-react';
import { apiFetch, downloadReport } from '../api';
import { RoleName } from '../types';

export const PlacementRecruiterView: React.FC<{ role: RoleName }> = ({ role }) => {
  const [summary, setSummary] = useState<any>(null);
  const [companies, setCompanies] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [tab, setTab] = useState<'applications' | 'jobs' | 'companies'>('applications');
  const [error, setError] = useState('');

  const [showJobModal, setShowJobModal] = useState(false);
  const [jobForm, setJobForm] = useState({
    title: '', company_name: '', package_lpa: 6.5, min_cgpa: 7.0, eligible_depts: 'CSE, ECE, IT, AI&DS', skills: 'Java, React, SQL', drive_date: '2027-01-25',
  });

  const [editApp, setEditApp] = useState<any | null>(null);
  const [appForm, setAppForm] = useState({ status: 'Shortlisted', interview_date: '', offer_letter_url: '' });

  const isOfficer = ['Super Admin', 'Principal', 'Placement Officer'].includes(role);

  const loadAll = async () => {
    try {
      const [s, c, j, a] = await Promise.all([
        apiFetch<any>('/api/placement-portal/summary'),
        apiFetch<any[]>('/api/placement-portal/companies'),
        apiFetch<any[]>('/api/placement-portal/jobs'),
        apiFetch<any[]>('/api/placement-portal/applications'),
      ]);
      setSummary(s);
      setCompanies(c);
      setJobs(j);
      setApps(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load placement data');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const postJob = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/placement-portal/jobs', { method: 'POST', body: JSON.stringify(jobForm) });
    setShowJobModal(false);
    loadAll();
  };

  const verifyCompany = async (id: string) => {
    await apiFetch(`/api/placement-portal/companies/${id}/verify`, { method: 'POST' });
    loadAll();
  };

  const updateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editApp) return;
    await apiFetch(`/api/placement-portal/applications/${editApp._id}`, {
      method: 'PUT',
      body: JSON.stringify(appForm),
    });
    setEditApp(null);
    loadAll();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: isOfficer ? 'Registered / Eligible' : 'Total Applications', value: isOfficer ? `${summary?.total_registered_students ?? 0} / ${summary?.eligible_students ?? 0}` : summary?.total_applications ?? 0, sub: `${summary?.upcoming_drives ?? 0} Open Drives`, icon: Users },
          { label: 'Registered Companies', value: summary?.registered_companies ?? 0, sub: 'Partner Recruiters', icon: Building2 },
          { label: 'Offers / Students Placed', value: `${summary?.offers_received ?? 0} / ${summary?.students_placed ?? 0}`, sub: '2026-27 Season', icon: Briefcase },
          { label: 'Highest / Avg Package', value: `${summary?.highest_package ?? 0} LPA`, sub: `Avg: ${summary?.average_package ?? 0} LPA`, icon: Award },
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
          <button onClick={() => setTab('applications')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'applications' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Candidate Applications ({apps.length})
          </button>
          <button onClick={() => setTab('jobs')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'jobs' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Job Postings ({jobs.length})
          </button>
          <button onClick={() => setTab('companies')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'companies' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Companies ({companies.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => downloadReport('job_applications', 'csv')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5" /> CSV</button>
          <button onClick={() => downloadReport('job_applications', 'pdf')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5 text-[#A82424]" /> PDF</button>
          <button onClick={() => setShowJobModal(true)} className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold bg-[#A82424] text-white rounded-lg cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Post Job
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'applications' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Dept / CGPA</th>
                  <th className="py-3 px-4">Company &amp; Role</th>
                  <th className="py-3 px-4">Interview</th>
                  <th className="py-3 px-4">Resume / Offer</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#111C35]">{a.student_name}</div>
                      <div className="text-[10.5px] text-slate-500">{a.student_id}</div>
                    </td>
                    <td className="py-3 px-4">{a.department} • CGPA {a.cgpa}</td>
                    <td className="py-3 px-4">{a.company_name} – {a.job_title} ({a.package_lpa} LPA)</td>
                    <td className="py-3 px-4">{a.interview_date || 'Not scheduled'}</td>
                    <td className="py-3 px-4 space-x-2">
                      <a href={a.resume_url} target="_blank" rel="noreferrer" className="text-blue-700 underline">Resume</a>
                      {a.offer_letter_url && <a href={a.offer_letter_url} target="_blank" rel="noreferrer" className="text-emerald-700 underline">Offer</a>}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${a.status === 'Selected' ? 'bg-emerald-50 text-emerald-700' : a.status === 'Rejected' ? 'bg-red-50 text-[#A82424]' : 'bg-amber-50 text-amber-700'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setEditApp(a);
                          setAppForm({ status: a.status, interview_date: a.interview_date || '', offer_letter_url: a.offer_letter_url || '' });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#111C35] text-white font-semibold cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'jobs' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Job Title</th>
                  <th className="py-3 px-4">Package</th>
                  <th className="py-3 px-4">Eligibility</th>
                  <th className="py-3 px-4">Skills</th>
                  <th className="py-3 px-4">Drive Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((j) => (
                  <tr key={j._id}>
                    <td className="py-3 px-4 font-bold text-[#111C35]">{j.company_name}</td>
                    <td className="py-3 px-4">{j.title}</td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{j.package_lpa} LPA</td>
                    <td className="py-3 px-4">CGPA &ge; {j.min_cgpa} • {j.eligible_depts}</td>
                    <td className="py-3 px-4 text-slate-500">{j.skills}</td>
                    <td className="py-3 px-4">{j.drive_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'companies' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Industry</th>
                  <th className="py-3 px-4">HR Contact</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <tr key={c._id}>
                    <td className="py-3 px-4 font-bold text-[#111C35]">{c.name}</td>
                    <td className="py-3 px-4">{c.industry}</td>
                    <td className="py-3 px-4">{c.hr_name} ({c.hr_email})</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${c.verified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isOfficer && !c.verified && (
                        <button onClick={() => verifyCompany(c._id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer">
                          <CheckCircle2 className="w-3 h-3" /> Verify Company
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

      {/* Post Job Modal */}
      {showJobModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Post Placement Job</h3>
              <button onClick={() => setShowJobModal(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={postJob} className="p-5 space-y-3 text-xs">
              <div><label className="font-semibold">Job Title *</label><input required value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              {isOfficer && <div><label className="font-semibold">Company Name *</label><input required value={jobForm.company_name} onChange={(e) => setJobForm({ ...jobForm, company_name: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>}
              <div className="grid grid-cols-2 gap-2">
                <div><label className="font-semibold">Package (LPA)</label><input type="number" step="0.1" value={jobForm.package_lpa} onChange={(e) => setJobForm({ ...jobForm, package_lpa: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
                <div><label className="font-semibold">Min CGPA</label><input type="number" step="0.1" value={jobForm.min_cgpa} onChange={(e) => setJobForm({ ...jobForm, min_cgpa: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              </div>
              <div><label className="font-semibold">Eligible Depts</label><input value={jobForm.eligible_depts} onChange={(e) => setJobForm({ ...jobForm, eligible_depts: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Required Skills</label><input value={jobForm.skills} onChange={(e) => setJobForm({ ...jobForm, skills: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Drive Date</label><input type="date" value={jobForm.drive_date} onChange={(e) => setJobForm({ ...jobForm, drive_date: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowJobModal(false)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Publish Job</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Candidate Application Modal */}
      {editApp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Manage: {editApp.student_name}</h3>
              <button onClick={() => setEditApp(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={updateApp} className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-semibold">Selection Status</label>
                <select value={appForm.status} onChange={(e) => setAppForm({ ...appForm, status: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg bg-white">
                  {['Applied', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div><label className="font-semibold">Interview Date &amp; Time</label><input value={appForm.interview_date} onChange={(e) => setAppForm({ ...appForm, interview_date: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" placeholder="2027-01-10 11:00 AM" /></div>
              <div><label className="font-semibold">Offer Letter URL (if Selected)</label><input value={appForm.offer_letter_url} onChange={(e) => setAppForm({ ...appForm, offer_letter_url: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" placeholder="https://svcn.ac.in/offers/..." /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditApp(null)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Update Candidate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
