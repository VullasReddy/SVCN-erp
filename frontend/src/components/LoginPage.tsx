import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, ArrowRight, UserPlus, KeyRound, X } from 'lucide-react';
import { apiFetch, setToken } from '../api';
import { User } from '../types';
import { SvcnLogo } from './SvcnLogo';

interface LoginPageProps {
  onLogin: (user: User) => void;
}

const DEMO_ROLES = [
  { role: 'Super Admin', email: 'admin@svcn.ac.in', label: 'Dr. K. Srinivas Rao' },
  { role: 'Principal', email: 'principal@svcn.ac.in', label: 'Principal Office' },
  { role: 'HOD', email: 'hod.cse@svcn.ac.in', label: 'Dr. M. Venkata Reddy' },
  { role: 'Faculty', email: 'faculty@svcn.ac.in', label: 'Prof. S. Lakshmi' },
  { role: 'Accountant', email: 'accounts@svcn.ac.in', label: 'Sri P. Ramesh Babu' },
  { role: 'Librarian', email: 'library@svcn.ac.in', label: 'Smt. K. Annapurna' },
  { role: 'Admission Officer', email: 'admissions@svcn.ac.in', label: 'Sri V. Narasimha' },
  { role: 'Exam Officer', email: 'exams@svcn.ac.in', label: 'Dr. R. Subramanyam' },
  { role: 'Placement Officer', email: 'placements@svcn.ac.in', label: 'Sri G. Kalyan' },
  { role: 'Student (CSE)', email: 'student@svcn.ac.in', label: 'A. Sai Charan (0501)' },
  { role: 'Student (ECE)', email: '23jn1a0412@svcn.ac.in', label: 'K. Divya Sree (0412)' },
  { role: 'Parent', email: 'parent@svcn.ac.in', label: 'Sri A. Venugopal' },
  { role: 'Applicant', email: 'applicant@svcn.ac.in', label: 'B. Tejaswi (2026)' },
  { role: 'Recruiter', email: 'recruiter@techmahindra.com', label: 'Tech Mahindra HR' },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('admin@svcn.ac.in');
  const [password, setPassword] = useState('Svcn@2026');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showRegister, setShowRegister] = useState(false);
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'Applicant',
    company_name: '',
    department_applied: 'CSE',
  });

  const [showReset, setShowReset] = useState(false);
  const [resetForm, setResetForm] = useState({ email: '', current_password: '', new_password: '' });
  const [resetMsg, setResetMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch<{ access_token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.access_token);
      onLogin(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Svcn@2026');
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch<{ access_token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'Svcn@2026' }),
      });
      setToken(data.access_token);
      onLogin(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch<{ access_token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(regForm),
      });
      setToken(data.access_token);
      setShowRegister(false);
      onLogin(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMsg('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(resetForm),
      });
      setResetMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#111C35] flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left SVCN Branding Panel */}
        <div className="lg:col-span-5 bg-[#111C35] text-white p-8 flex flex-col justify-between relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-20 bg-cover bg-center"
            style={{ backgroundImage: "url('/svcn-campus.png')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#111C35]/95 via-[#111C35]/85 to-[#111C35]/95" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <SvcnLogo className="w-14 h-14" />
              <div>
                <h1 className="text-lg font-extrabold tracking-wide">SVCN COLLEGE</h1>
                <p className="text-[11px] text-slate-300 uppercase tracking-wider">
                  ERP Management System
                </p>
                <p className="text-[11px] text-[#F5D076]">Autonomous • Nellore, AP</p>
              </div>
            </div>
            <h2 className="text-2xl font-bold leading-snug mb-3">
              Sree Venkateswara College of Engineering
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              NAAC Accredited &apos;A&apos; • NBA Accredited • Affiliated to JNTUA. Unified Role-Based
              Campus ERP for Academics, Library, Admissions, Examinations, Placements &amp; Finance.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs text-[#F5D076]">
              <ShieldCheck className="w-4 h-4" />
              <span>Academic Year: 2026-27 | Odd Semester</span>
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 text-xs text-slate-400">
            SVCN Main Academic Block • Golden Jubilee Campus, Nellore, AP
          </div>
        </div>

        {/* Right Login Form & Role Switcher */}
        <div className="lg:col-span-7 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-2 mb-5">
            <div>
              <h3 className="text-xl font-bold text-[#111C35]">Sign In to SVCN ERP Portal</h3>
              <p className="text-xs text-slate-500 mt-1">
                Enter your institutional credentials or select a role below to explore.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setError('');
                setShowRegister(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#111C35] hover:border-[#A82424] cursor-pointer shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#A82424]" />
              <span>Register</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Institutional / Portal Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A82424]/20 focus:border-[#A82424]"
                  placeholder="name@svcn.ac.in"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-600">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setResetMsg('');
                    setShowReset(true);
                  }}
                  className="text-[11px] font-semibold text-[#A82424] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" /> Reset Password
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A82424]/20 focus:border-[#A82424]"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#A82424] hover:bg-[#8E1C1C] text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? 'Signing in...' : 'Sign In to Dashboard'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Role-Based Quick Access */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Quick Role Access (Password: Svcn@2026)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {DEMO_ROLES.map((item) => (
                <button
                  key={item.email}
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin(item.email)}
                  className="text-left p-2 rounded-lg border border-slate-200 hover:border-[#A82424] hover:bg-red-50/40 transition cursor-pointer"
                >
                  <div className="text-[11px] font-bold text-[#111C35] truncate">{item.role}</div>
                  <div className="text-[10px] text-slate-500 truncate">{item.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Registration Modal (Applicant / Recruiter) */}
      {showRegister && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Register Portal Account</h3>
              <button onClick={() => setShowRegister(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRegister} className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-600">Account Type</label>
                <select
                  value={regForm.role}
                  onChange={(e) => setRegForm({ ...regForm, role: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Applicant">Admission Applicant (B.Tech / PG)</option>
                  <option value="Recruiter">Campus Recruiter / Company HR</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600">Full Name *</label>
                <input required value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Email *</label>
                <input type="email" required value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Phone *</label>
                <input required value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              {regForm.role === 'Recruiter' ? (
                <div>
                  <label className="font-semibold text-slate-600">Company Name *</label>
                  <input required value={regForm.company_name} onChange={(e) => setRegForm({ ...regForm, company_name: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
                </div>
              ) : (
                <div>
                  <label className="font-semibold text-slate-600">Preferred Department</label>
                  <select value={regForm.department_applied} onChange={(e) => setRegForm({ ...regForm, department_applied: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white">
                    {['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI&DS'].map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="font-semibold text-slate-600">Password (min 6 chars) *</label>
                <input type="password" minLength={6} required value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowRegister(false)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-[#A82424] text-white font-semibold cursor-pointer">Create Account</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {showReset && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Reset Account Password</h3>
              <button onClick={() => setShowReset(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-5 space-y-3 text-xs">
              {resetMsg && <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">{resetMsg}</div>}
              <div>
                <label className="font-semibold text-slate-600">Registered Email *</label>
                <input type="email" required value={resetForm.email} onChange={(e) => setResetForm({ ...resetForm, email: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Current Password (optional)</label>
                <input type="password" value={resetForm.current_password} onChange={(e) => setResetForm({ ...resetForm, current_password: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">New Password (min 6 chars) *</label>
                <input type="password" minLength={6} required value={resetForm.new_password} onChange={(e) => setResetForm({ ...resetForm, new_password: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowReset(false)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer">Close</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#A82424] text-white font-semibold cursor-pointer">Update Password</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
