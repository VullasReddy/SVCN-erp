import { useEffect, useState } from 'react';
import { Check, ExternalLink, RefreshCw, Users, X } from 'lucide-react';
import { apiFetch } from '../api';

// For the accounts office: is FeeNest connected, copy ERP students to FeeNest, open FeeNest to set fees.
export default function FeeNestOfficePanel({ canSync }: { canSync: boolean }) {
  const [st, setSt] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const [waiting, setWaiting] = useState<any[]>([]);
  const loadWaiting = () => apiFetch<any>('/api/feenest/waiting').then((d) => setWaiting(d.payments || [])).catch(() => setWaiting([]));
  const load = () =>
    apiFetch<any>('/api/feenest/status')
      .then((d) => {
        setSt(d);
        if (d.connected) loadWaiting();
      })
      .catch((e) => setSt({ connected: false, message: e.message }));

  const check = async (p: any, action: 'confirm' | 'reject') => {
    let reason = '';
    if (action === 'reject') {
      reason = window.prompt(`Why is ${p.reg_no}'s payment of ₹${p.total} not accepted?`, 'Payment not found in the college bank account') || '';
      if (!reason) return;
    }
    setMsg('');
    try {
      await apiFetch(`/api/feenest/waiting/${p.id}`, { method: 'POST', body: JSON.stringify({ action, reason }) });
      setMsg(action === 'confirm' ? `Confirmed ${p.reg_no}: receipt made.` : `Rejected ${p.reg_no}.`);
      loadWaiting();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed');
    }
  };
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
      {st.connected && (
        <div className="mt-3 bg-white rounded-lg border border-slate-200">
          <div className="px-3 py-2 font-bold text-[#111C35] border-b border-slate-100">
            Online payments to check ({waiting.length}) <span className="font-normal text-slate-500">— find the UTR in the college bank statement, then confirm</span>
          </div>
          {waiting.length === 0 ? (
            <div className="px-3 py-2 text-slate-500">No payments waiting.</div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px]"><tr><th className="p-2">Student</th><th className="p-2">Fees</th><th className="p-2">Amount</th><th className="p-2">Way</th><th className="p-2">UTR</th><th className="p-2">Sent</th><th className="p-2"></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {waiting.map((p) => (
                  <tr key={p.id}>
                    <td className="p-2"><div className="font-semibold">{p.name}</div><div className="text-slate-500">{p.reg_no}</div></td>
                    <td className="p-2">{p.lines.map((l: any) => l.fee).join(', ')}</td>
                    <td className="p-2 font-bold">₹{Number(p.total).toLocaleString('en-IN')}</td>
                    <td className="p-2 uppercase">{p.method}</td>
                    <td className="p-2 font-mono font-semibold">{p.utr}</td>
                    <td className="p-2">{String(p.submitted_at || '').slice(0, 16).replace('T', ' ')}</td>
                    <td className="p-2 whitespace-nowrap">
                      {canSync && (
                        <>
                          <button onClick={() => check(p, 'confirm')} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 text-white font-semibold cursor-pointer mr-1"><Check className="w-3.5 h-3.5" /> Confirm</button>
                          <button onClick={() => check(p, 'reject')} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-200 font-semibold cursor-pointer"><X className="w-3.5 h-3.5" /> Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
