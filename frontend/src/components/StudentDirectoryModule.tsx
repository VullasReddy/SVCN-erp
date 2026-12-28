import React, { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Download,
  FileText,
  X,
  Phone,
  Mail,
  MapPin,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch, downloadReport } from '../api';
import { RolePermissions, StudentRecord } from '../types';

interface StudentDirectoryProps {
  permissions: RolePermissions;
  globalSearch: string;
  openCreateTrigger?: number;
  onDataChanged: () => void;
}

const DEPARTMENTS = ['All', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI&DS'];
const SEMESTERS = ['All', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

const EMPTY_FORM = {
  student_id: '',
  admission_number: '',
  name: '',
  photo: '',
  department: 'CSE',
  course: 'B.Tech',
  academic_year: '2026-27',
  semester: 'V',
  section: 'A',
  email: '',
  phone: '',
  parent_name: '',
  parent_phone: '',
  address: '',
  attendance_pct: 90,
  cgpa: 8.2,
  fee_status: 'Paid',
  fee_due: 0,
};

export const StudentDirectoryModule: React.FC<StudentDirectoryProps> = ({
  permissions,
  globalSearch,
  openCreateTrigger,
  onDataChanged,
}) => {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [semFilter, setSemFilter] = useState('All');
  const [error, setError] = useState('');

  const [viewStudent, setViewStudent] = useState<StudentRecord | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const q = (search || globalSearch).trim();
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (deptFilter !== 'All') params.set('department', deptFilter);
      if (semFilter !== 'All') params.set('semester', semFilter);
      const data = await apiFetch<StudentRecord[]>(`/api/students?${params.toString()}`);
      setStudents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [search, globalSearch, deptFilter, semFilter]);

  useEffect(() => {
    if (openCreateTrigger && openCreateTrigger > 0 && permissions.can_create) {
      setEditId(null);
      setForm(EMPTY_FORM);
      setShowForm(true);
    }
  }, [openCreateTrigger]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editId) {
        await apiFetch(`/api/students/${editId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch('/api/students', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setShowForm(false);
      await loadStudents();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save student');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete student record for ${name}?`)) return;
    try {
      await apiFetch(`/api/students/${id}`, { method: 'DELETE' });
      await loadStudents();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, name, parent..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#A82424]"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
          >
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                Dept: {d}
              </option>
            ))}
          </select>
          <select
            value={semFilter}
            onChange={(e) => setSemFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
          >
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                Sem: {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {permissions.can_export && (
            <>
              <button
                onClick={() => downloadReport('students', 'csv')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                onClick={() => downloadReport('students', 'pdf')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#A82424]" /> PDF
              </button>
            </>
          )}
          {permissions.can_create && (
            <button
              onClick={() => {
                setEditId(null);
                setForm(EMPTY_FORM);
                setShowForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#A82424] hover:bg-[#8E1C1C] text-white rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Enroll Student
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424]">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-3">Admission No</th>
                <th className="py-3 px-3">Dept / Sem</th>
                <th className="py-3 px-3">Contact &amp; Parent</th>
                <th className="py-3 px-3">Attendance</th>
                <th className="py-3 px-3">CGPA</th>
                <th className="py-3 px-3">Fee Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Loading SVCN student records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No matching student records found.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={s.photo || `https://api.dicebear.com/9.x/avataaars/svg?seed=${s.student_id}`}
                          alt={s.name}
                          className="w-8 h-8 rounded-full border border-slate-200 bg-slate-100"
                        />
                        <div>
                          <div className="font-bold text-[#111C35]">{s.name}</div>
                          <div className="text-[11px] text-slate-500">{s.student_id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{s.admission_number}</td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-[#111C35]">{s.department}</span>{' '}
                      <span className="text-slate-500">
                        • {s.course} Sem {s.semester}-{s.section}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[#111C35]">{s.phone}</div>
                      <div className="text-[10.5px] text-slate-500">Parent: {s.parent_name}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-emerald-700">{s.attendance_pct}%</td>
                    <td className="py-3 px-3 font-bold text-[#111C35]">{s.cgpa}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                          s.fee_status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.fee_status === 'Partial'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-red-50 text-[#A82424]'
                        }`}
                      >
                        {s.fee_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewStudent(s)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                          title="View Full Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {permissions.can_edit && (
                          <button
                            onClick={() => {
                              setEditId(s._id);
                              setForm({
                                student_id: s.student_id,
                                admission_number: s.admission_number,
                                name: s.name,
                                photo: s.photo,
                                department: s.department,
                                course: s.course,
                                academic_year: s.academic_year,
                                semester: s.semester,
                                section: s.section,
                                email: s.email,
                                phone: s.phone,
                                parent_name: s.parent_name,
                                parent_phone: s.parent_phone,
                                address: s.address,
                                attendance_pct: s.attendance_pct,
                                cgpa: s.cgpa,
                                fee_status: s.fee_status,
                                fee_due: s.fee_due,
                              });
                              setShowForm(true);
                            }}
                            className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-50 cursor-pointer"
                            title="Edit Student"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {permissions.can_delete && (
                          <button
                            onClick={() => handleDelete(s._id, s.name)}
                            className="p-1.5 rounded-lg text-[#A82424] hover:bg-red-50 cursor-pointer"
                            title="Delete Student"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Full Student Profile Modal */}
      {viewStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-[#111C35] text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={viewStudent.photo}
                  alt={viewStudent.name}
                  className="w-12 h-12 rounded-full bg-white border-2 border-[#F5D076]"
                />
                <div>
                  <h3 className="text-base font-bold">{viewStudent.name}</h3>
                  <p className="text-xs text-slate-300">
                    {viewStudent.student_id} • {viewStudent.admission_number} • {viewStudent.department} ({viewStudent.course})
                  </p>
                </div>
              </div>
              <button onClick={() => setViewStudent(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="font-bold text-[#111C35] uppercase text-[11px]">Academic &amp; Contact</div>
                  <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-slate-400" /> {viewStudent.email}</div>
                  <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400" /> {viewStudent.phone}</div>
                  <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {viewStudent.address}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="font-bold text-[#111C35] uppercase text-[11px]">Parent &amp; Standing</div>
                  <div className="flex items-center gap-2"><UserIcon className="w-3.5 h-3.5 text-slate-400" /> Parent: {viewStudent.parent_name} ({viewStudent.parent_phone})</div>
                  <div>Year: {viewStudent.academic_year} | Sem {viewStudent.semester} | Sec {viewStudent.section}</div>
                  <div>Attendance: <strong>{viewStudent.attendance_pct}%</strong> | CGPA: <strong>{viewStudent.cgpa}</strong> | Fee: <strong>{viewStudent.fee_status}</strong></div>
                </div>
              </div>

              {/* Attendance History */}
              <div>
                <h4 className="font-bold text-[#111C35] mb-2">Attendance History</h4>
                {viewStudent.attendance_history && viewStudent.attendance_history.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {viewStudent.attendance_history.map((a) => (
                      <div key={a.month} className="p-2.5 rounded-lg border border-slate-200 text-center">
                        <div className="font-semibold text-[#111C35]">{a.month}</div>
                        <div className="text-emerald-700 font-bold text-sm">{a.percentage}%</div>
                        <div className="text-[10px] text-slate-500">{a.present}/{a.total} days</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400">No monthly breakdown recorded yet.</p>
                )}
              </div>

              {/* Fee Payment History */}
              <div>
                <h4 className="font-bold text-[#111C35] mb-2">Fee Payment History</h4>
                {viewStudent.fee_history && viewStudent.fee_history.length > 0 ? (
                  <table className="w-full border border-slate-200 rounded-lg overflow-hidden">
                    <thead className="bg-slate-50 text-[11px]">
                      <tr>
                        <th className="p-2 text-left">Receipt No</th>
                        <th className="p-2 text-left">Date</th>
                        <th className="p-2 text-left">Category</th>
                        <th className="p-2 text-left">Amount</th>
                        <th className="p-2 text-left">Mode</th>
                        <th className="p-2 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewStudent.fee_history.map((f) => (
                        <tr key={f.receipt_no}>
                          <td className="p-2 font-semibold">{f.receipt_no}</td>
                          <td className="p-2">{f.date}</td>
                          <td className="p-2">{f.category}</td>
                          <td className="p-2">₹{f.amount.toLocaleString('en-IN')}</td>
                          <td className="p-2">{f.mode}</td>
                          <td className="p-2 text-emerald-700 font-semibold">{f.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-slate-400">No fee receipts linked yet.</p>
                )}
              </div>

              {/* Exam Results */}
              <div>
                <h4 className="font-bold text-[#111C35] mb-2">Examination Results</h4>
                {viewStudent.exam_results && viewStudent.exam_results.length > 0 ? (
                  <table className="w-full border border-slate-200 rounded-lg overflow-hidden">
                    <thead className="bg-slate-50 text-[11px]">
                      <tr>
                        <th className="p-2 text-left">Sem</th>
                        <th className="p-2 text-left">Code</th>
                        <th className="p-2 text-left">Subject</th>
                        <th className="p-2 text-left">Internal</th>
                        <th className="p-2 text-left">External</th>
                        <th className="p-2 text-left">Total</th>
                        <th className="p-2 text-left">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewStudent.exam_results.map((r) => (
                        <tr key={r.subject_code}>
                          <td className="p-2">{r.semester}</td>
                          <td className="p-2 font-semibold">{r.subject_code}</td>
                          <td className="p-2">{r.subject}</td>
                          <td className="p-2">{r.internal}</td>
                          <td className="p-2">{r.external}</td>
                          <td className="p-2 font-bold">{r.total}</td>
                          <td className="p-2 font-bold text-[#A82424]">{r.grade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-slate-400">No semester exam results published yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Student Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">{editId ? 'Edit Student Record' : 'Enroll New Student'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-slate-600">Student ID *</label>
                <input required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" placeholder="25JN1A0501" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Admission Number *</label>
                <input required value={form.admission_number} onChange={(e) => setForm({ ...form, admission_number: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" placeholder="SVCN-2025-0501" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Full Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Department *</label>
                <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg">
                  {DEPARTMENTS.filter((d) => d !== 'All').map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600">Course</label>
                <select value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg">
                  <option value="B.Tech">B.Tech</option>
                  <option value="M.Tech">M.Tech</option>
                  <option value="MBA">MBA</option>
                  <option value="MCA">MCA</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-600">Semester</label>
                  <select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg">
                    {SEMESTERS.filter((s) => s !== 'All').map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-600">Section</label>
                  <input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-600">Email *</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Student Phone *</label>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Parent Name *</label>
                <input required value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Parent Phone *</label>
                <input required value={form.parent_phone} onChange={(e) => setForm({ ...form, parent_phone: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-600">Address *</label>
                <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Fee Status</label>
                <select value={form.fee_status} onChange={(e) => setForm({ ...form, fee_status: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg">
                  <option value="Paid">Paid</option>
                  <option value="Partial">Partial</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600">CGPA</label>
                <input type="number" step="0.01" min="0" max="10" value={form.cgpa} onChange={(e) => setForm({ ...form, cgpa: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#A82424] text-white font-semibold cursor-pointer disabled:opacity-60">
                  {saving ? 'Saving...' : editId ? 'Update Student' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
