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
  Printer,
} from 'lucide-react';
import { apiFetch, downloadReport } from '../api';
import { ModuleKey, RolePermissions } from '../types';
import { MODULE_CONFIGS } from './ModuleSchemas';

interface CrudModuleViewProps {
  moduleKey: ModuleKey;
  permissions: RolePermissions;
  globalSearch: string;
  openCreateTrigger?: number;
  onDataChanged: () => void;
}

export const CrudModuleView: React.FC<CrudModuleViewProps> = ({
  moduleKey,
  permissions,
  globalSearch,
  openCreateTrigger,
  onDataChanged,
}) => {
  const cfg = MODULE_CONFIGS[moduleKey];
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterVal, setFilterVal] = useState('All');
  const [error, setError] = useState('');

  const [viewItem, setViewItem] = useState<any | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const buildDefaultForm = () => {
    const obj: Record<string, any> = {};
    cfg?.fields.forEach((f) => {
      obj[f.key] = f.defaultValue !== undefined ? f.defaultValue : f.type === 'number' ? 0 : '';
    });
    return obj;
  };

  const loadData = async () => {
    if (!cfg) return;
    setLoading(true);
    setError('');
    try {
      const q = (search || globalSearch).trim();
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (cfg.filterKey && filterVal !== 'All') params.set(cfg.filterKey, filterVal);
      const data = await apiFetch<any[]>(`${cfg.endpoint}?${params.toString()}`);
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setFilterVal('All');
    setSearch('');
  }, [moduleKey]);

  useEffect(() => {
    loadData();
  }, [moduleKey, search, globalSearch, filterVal]);

  useEffect(() => {
    if (openCreateTrigger && openCreateTrigger > 0 && permissions.can_create && cfg) {
      setEditId(null);
      setForm(buildDefaultForm());
      setShowForm(true);
    }
  }, [openCreateTrigger]);

  if (!cfg) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editId) {
        await apiFetch(`${cfg.endpoint}/${editId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch(cfg.endpoint, {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setShowForm(false);
      await loadData();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      await apiFetch(`${cfg.endpoint}/${id}`, { method: 'DELETE' });
      await loadData();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const statusBadge = (val: string) => {
    if (['Active', 'Present', 'Paid', 'Completed'].includes(val)) {
      return 'bg-emerald-50 text-emerald-700';
    }
    if (['Scheduled', 'Upcoming', 'Opened', 'Partial', 'On Duty'].includes(val)) {
      return 'bg-amber-50 text-amber-700';
    }
    if (['Absent', 'Pending', 'Maintenance'].includes(val)) {
      return 'bg-red-50 text-[#A82424]';
    }
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${cfg.title.toLowerCase()}...`}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#A82424]"
            />
          </div>
          {cfg.filterOptions && (
            <select
              value={filterVal}
              onChange={(e) => setFilterVal(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {cfg.filterOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {cfg.filterLabel}: {opt}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          {cfg.exportKey && permissions.can_export && (
            <>
              <button
                onClick={() => downloadReport(cfg.exportKey!, 'csv')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                onClick={() => downloadReport(cfg.exportKey!, 'pdf')}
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
                setForm(buildDefaultForm());
                setShowForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#A82424] hover:bg-[#8E1C1C] text-white rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {cfg.addLabel}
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
                {cfg.columns.map((c) => (
                  <th key={c.key} className="py-3 px-4 whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={cfg.columns.length + 1} className="py-8 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={cfg.columns.length + 1} className="py-8 text-center text-slate-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row._id} className="hover:bg-slate-50/70">
                    {cfg.columns.map((c) => {
                      const val = row[c.key];
                      if (c.key === 'status') {
                        return (
                          <td key={c.key} className="py-3 px-4 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${statusBadge(String(val))}`}>
                              {val}
                            </span>
                          </td>
                        );
                      }
                      if (c.key === 'amount' || c.key === 'paid_amount' || c.key === 'fee_annual') {
                        return (
                          <td key={c.key} className="py-3 px-4 font-semibold text-[#111C35] whitespace-nowrap">
                            ₹{Number(val || 0).toLocaleString('en-IN')}
                          </td>
                        );
                      }
                      return (
                        <td key={c.key} className="py-3 px-4 text-[#111C35]">
                          {String(val ?? '')}
                        </td>
                      );
                    })}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewItem(row)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {permissions.can_edit && (
                          <button
                            onClick={() => {
                              setEditId(row._id);
                              const nextForm = buildDefaultForm();
                              cfg.fields.forEach((f) => {
                                if (row[f.key] !== undefined) nextForm[f.key] = row[f.key];
                              });
                              setForm(nextForm);
                              setShowForm(true);
                            }}
                            className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-50 cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {permissions.can_delete && (
                          <button
                            onClick={() => handleDelete(row._id)}
                            className="p-1.5 rounded-lg text-[#A82424] hover:bg-red-50 cursor-pointer"
                            title="Delete"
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

      {/* View Modal (with Print Hall Ticket / Receipt support) */}
      {viewItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">
                  {moduleKey === 'exams'
                    ? 'SVCN Examination Hall Ticket / Details'
                    : moduleKey === 'fees'
                    ? 'SVCN Official Fee Receipt'
                    : `${cfg.title} – Record Details`}
                </h3>
                <p className="text-[11px] text-slate-300">Sree Venkateswara College of Engineering, Nellore</p>
              </div>
              <button onClick={() => setViewItem(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              {Object.entries(viewItem)
                .filter(([k]) => k !== '_id')
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-1.5 border-b border-slate-100">
                    <span className="font-semibold text-slate-500 capitalize">
                      {k.replace(/_/g, ' ')}
                    </span>
                    <span className="font-bold text-[#111C35] text-right">{String(v)}</span>
                  </div>
                ))}
              <div className="flex justify-end gap-2 pt-3">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => setViewItem(null)}
                  className="px-4 py-1.5 rounded-lg bg-[#111C35] text-white font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">{editId ? `Edit ${cfg.title}` : cfg.addLabel}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {cfg.fields.map((f) => (
                <div key={f.key} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
                  <label className="font-semibold text-slate-600">
                    {f.label} {f.required ? '*' : ''}
                  </label>
                  {f.type === 'select' ? (
                    <select
                      required={f.required}
                      value={form[f.key] ?? ''}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      {f.options?.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={form[f.key] ?? ''}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  ) : (
                    <input
                      type={f.type}
                      step={f.type === 'number' ? 'any' : undefined}
                      required={f.required}
                      value={form[f.key] ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          [f.key]: f.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value,
                        })
                      }
                      className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  )}
                </div>
              ))}
              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#A82424] text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editId ? 'Update Record' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
