import { useEffect, useState } from 'react';
import { ExternalLink, IndianRupee, RefreshCw } from 'lucide-react';
import { apiFetch } from '../api';

// Fees come from FeeNest. "Pay fees" opens the student's own FeeNest page, where they pay by UPI or
// bank transfer straight into the college account. The ERP never takes or records money by itself.
export default function FeeNestFees() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await apiFetch<any>('/api/feenest/my-fees'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load fees from FeeNest');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const rupee = (v: any) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

  if (loading) return <div className="text-xs text-slate-500 p-3">Loading fees from FeeNest…</div>;
  if (error)
    return (
      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-2">
        <span>{error}</span>
        <button onClick={load} className="inline-flex items-center gap-1 font-semibold cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /> Try again</button>
      </div>
    );
  if (!data?.connected)
    return (
      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
        Online fee payment is not set up yet. Please pay at the accounts office.
      </div>
    );

  const dues = (data.dues || []).filter((d: any) => Number(d.pending) > 0);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
        <div className="flex items-center gap-2">
          <IndianRupee className="w-5 h-5 text-[#A82424]" />
          <div>
            <div className="text-xs text-slate-500">Pending fees (from FeeNest)</div>
            <div className="text-lg font-extrabold text-[#111C35]">{rupee(data.pending)}</div>
          </div>
        </div>
        {data.pay_url && Number(data.pending) > 0 && (
          <a href={data.pay_url} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#A82424] text-white text-xs font-semibold">
            Pay fees <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
      {dues.length > 0 ? (
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px]"><tr><th className="p-2">Fee</th><th className="p-2">Amount</th><th className="p-2">Paid</th><th className="p-2">Pending</th><th className="p-2">Last date</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {dues.map((d: any) => (
              <tr key={d.id}>
                <td className="p-2 font-semibold">{d.fee}</td><td className="p-2">{rupee(d.amount)}</td><td className="p-2">{rupee(d.paid)}</td>
                <td className="p-2 font-bold text-[#A82424]">{rupee(d.pending)}</td>
                <td className={`p-2 ${d.overdue ? 'text-red-600 font-semibold' : ''}`}>{d.last_date}{d.overdue ? ' (late)' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="text-xs text-emerald-700 font-semibold">No pending fees.</div>
      )}
      <p className="text-[11px] text-slate-500">Payments go by UPI or bank transfer straight to the college account. Receipts are on the FeeNest page.</p>
    </div>
  );
}
