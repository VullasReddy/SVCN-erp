import React, { useEffect, useState } from 'react';
import { Activity, Download, Search } from 'lucide-react';
import { apiFetch, downloadReport } from '../api';

export const AuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    const [l, c] = await Promise.all([
      apiFetch<any[]>(`/api/admin/audit-logs?q=${encodeURIComponent(search)}`),
      apiFetch<Record<string, number>>('/api/admin/control-center'),
    ]);
    setLogs(l);
    setCounts(c);
  };

  useEffect(() => {
    loadData();
  }, [search]);

  return (
    <div className="space-y-4">
      {counts && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Live Database Control Center Counts
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
            {Object.entries(counts).map(([k, v]) => (
              <div key={k} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-[10.5px] text-slate-500 capitalize">{k.replace(/_/g, ' ')}</div>
                <div className="text-base font-extrabold text-[#111C35]">{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#A82424]" />
          <h2 className="text-sm font-bold text-[#111C35]">System Audit Logs &amp; Administrative Activity</h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter actor, action, target..." className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg" />
          </div>
          <button onClick={() => downloadReport('audit_logs', 'csv')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5" /> CSV</button>
          <button onClick={() => downloadReport('audit_logs', 'pdf')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer"><Download className="w-3.5 h-3.5 text-[#A82424]" /> PDF</button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l._id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">{l.timestamp}</td>
                  <td className="py-2.5 px-4 font-semibold text-[#111C35]">{l.actor_email}</td>
                  <td className="py-2.5 px-4">{l.actor_role}</td>
                  <td className="py-2.5 px-4"><span className="px-2 py-0.5 rounded-full bg-[#111C35]/10 text-[#111C35] font-bold text-[10.5px]">{l.action}</span></td>
                  <td className="py-2.5 px-4 font-medium">{l.target}</td>
                  <td className="py-2.5 px-4 text-slate-600">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
