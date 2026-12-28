import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Users } from 'lucide-react';
import { apiFetch } from '../api';

// For the accounts office: is FeeNest connected, copy ERP students to FeeNest, open FeeNest to set fees.
export default function FeeNestOfficePanel({ canSync }: { canSync: boolean }) {
  const [st, setSt] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => apiFetch<any>('/api/feenest/status').then(setSt).catch((e) => setSt({ connected: false, message: e.message }));
  useEffect(() => {
    load();
  }, []);

  const sync = async () => {
    setBusy(true);
    setMsg('');
    try {
      const r = await apiFetch<any>('/api/feenest/sync', { method: 'POST' });
      const bad = r.failed?.length ? ` • ${r.failed.length} not sent: ${r.failed.slice(0, 3).map((f: any) => `${f.student_id} (${typeof f.error === 'string' ? f.error : JSON.stringify(f.error)})`).join(', ')}` : '';
      setMsg(`Sent to FeeNest: ${r.added} new, ${r.updated} updated${bad}`);
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Sync failed');
    } finally {
      setBusy(false);
    }
  };

  if (!st) return null;
  return (
    <div className={`mb-4 p-3 rounded-xl border text-xs ${st.connected ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-bold text-[#111C35]">FeeNest {st.connected ? 'connected' : 'not connected'}</div>
          <div className="text-slate-600">
            {st.connected
              ? `Fees, dues and online payments are managed in FeeNest. ${st.students_in_feenest ?? 0} students there now.`
              : st.message}
          </div>
        </div>
        {st.connected && (
          <div className="flex gap-2">
            {canSync && (
              <button onClick={sync} disabled={busy} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#111C35] text-white font-semibold cursor-pointer disabled:opacity-60">
                {busy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />} Send students to FeeNest
              </button>
            )}
            <a href={st.office_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#A82424] text-white font-semibold">
              Open FeeNest <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>
      {msg && <div className="mt-2 font-semibold text-[#111C35]">{msg}</div>}
    </div>
  );
}
