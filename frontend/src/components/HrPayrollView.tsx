import React, { useEffect, useState } from 'react';
import { Wallet, CheckCircle2, Clock, Plus, Pencil, Trash2, Download, X } from 'lucide-react';
import { apiFetch, downloadReport } from '../api';

export const HrPayrollView: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    employee_id: '', name: '', department: 'CSE', designation: 'Assistant Professor',
    basic_salary: 65000, allowances: 12000, deductions: 5000, pay_month: 'Dec 2026', status: 'Pending',
  });
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const data = await apiFetch<any[]>(`/api/hr-payroll?q=${encodeURIComponent(search)}&department=${encodeURIComponent(deptFilter)}`);
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payroll');
    }
  };

  useEffect(() => {
    loadData();
  }, [search, deptFilter]);

  const totalNet = rows.reduce((acc, r) => acc + Number(r.net_salary || 0), 0);
  const paidNet = rows.filter((r) => r.status === 'Paid').reduce((acc, r) => acc + Number(r.net_salary || 0), 0);
  const pendingCount = rows.filter((r) => r.status !== 'Paid').length;

  const savePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editId) {
        await apiFetch(`/api/hr-payroll/${editId}`, { method: 'PUT', body: JSON.stringify(form) });
      } else {
        await apiFetch('/api/hr-payroll', { method: 'POST', body: JSON.stringify(form) });
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const disburse = async (id: string) => {
    await apiFetch(`/api/hr-payroll/${id}/pay`, { method: 'POST' });
    loadData();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this payroll entry?')) return;
    await apiFetch(`/api/hr-payroll/${id}`, { method: 'DELETE' });
    loadData();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="w-11 h-11 rounded-lg bg-[#FDF2F2] border border-[#F8D7DA] flex items-center justify-center"><Wallet className="w-5 h-5 text-[#A82424]" /></div>
          <div><div className="text-[11.5px] text-slate-500">Total Monthly Payroll</div><div className="text-xl font-extrabold text-[#111C35]">₹{totalNet.toLocaleString('en-IN')}</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="w-11 h-11 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center"><CheckCircle2 className="w-5 h-5 text-emerald-700" /></div>
          <div><div className="text-[11.5px] text-slate-500">Disbursed</div><div className="text-xl font-extrabold text-emerald-700">₹{paidNet.toLocaleString('en-IN')}</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="w-11 h-11 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center"><Clock className="w-5 h-5 text-amber-700" /></div>
          <div><div className="text-[11.5px] text-slate-500">Pending Disbursements</div><div className="text-xl font-extrabold text-[#111C35]">{pendingCount} Staff</div></div>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424]">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee, ID..." className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg" />
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
            {['All', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI&DS', 'Finance & Accounts', 'Central Library'].map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => downloadReport('hr_payroll', 'csv')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5" /> CSV</button>
          <button onClick={() => downloadReport('hr_payroll', 'pdf')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5 text-[#A82424]" /> PDF</button>
          <button
            onClick={() => {
              setEditId(null);
              setForm({ employee_id: '', name: '', department: 'CSE', designation: 'Assistant Professor', basic_salary: 65000, allowances: 12000, deductions: 5000, pay_month: 'Dec 2026', status: 'Pending' });
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold bg-[#A82424] text-white rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Payroll
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Dept / Role</th>
                <th className="py-3 px-4">Basic + Allow - Ded</th>
                <th className="py-3 px-4">Net Salary</th>
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="py-3 px-4"><div className="font-bold text-[#111C35]">{r.name}</div><div className="text-[10.5px] text-slate-500">{r.employee_id}</div></td>
                  <td className="py-3 px-4">{r.department} • {r.designation}</td>
                  <td className="py-3 px-4 text-slate-600">₹{Number(r.basic_salary).toLocaleString('en-IN')} + ₹{Number(r.allowances).toLocaleString('en-IN')} - ₹{Number(r.deductions).toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4 font-extrabold text-[#111C35]">₹{Number(r.net_salary).toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4">{r.pay_month}</td>
                  <td className="py-3 px-4"><span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${r.status === 'Paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{r.status}</span></td>
                  <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                    {r.status !== 'Paid' && <button onClick={() => disburse(r._id)} className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer">Disburse</button>}
                    <button onClick={() => { setEditId(r._id); setForm(r); setShowModal(true); }} className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-50 cursor-pointer"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(r._id)} className="p-1.5 rounded-lg text-[#A82424] hover:bg-red-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">{editId ? 'Edit Employee Payroll' : 'Add Employee Payroll'}</h3>
              <button onClick={() => setShowModal(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={savePayroll} className="p-5 grid grid-cols-2 gap-3 text-xs">
              <div><label className="font-semibold">Employee ID *</label><input required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Full Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Department</label><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Designation</label><input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Basic Salary (₹)</label><input type="number" value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Allowances (₹)</label><input type="number" value={form.allowances} onChange={(e) => setForm({ ...form, allowances: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Deductions (₹)</label><input type="number" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: parseFloat(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Pay Month</label><input value={form.pay_month} onChange={(e) => setForm({ ...form, pay_month: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div className="col-span-2 flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button><button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Save</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
