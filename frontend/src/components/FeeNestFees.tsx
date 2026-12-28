import { useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, Clock, Download, IndianRupee, QrCode, RefreshCw, Smartphone, X } from 'lucide-react';
import { apiFetch, getToken } from '../api';

// Fees are kept in FeeNest, but the student pays right here in the ERP:
// pick fees -> scan the college's UPI QR (or use the bank details) -> type the UTR.
// The money goes straight to the college's own account. The accounts office checks it and the receipt appears here.

const rupee = (v: any) => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const open = (d: any) => Math.max(0, Number(d.pending || 0) - Number(d.checking || 0));

export default function FeeNestFees({ onChange }: { onChange?: () => void } = {}) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [method, setMethod] = useState<'upi' | 'bank'>('upi');
  const [pay, setPay] = useState<any>(null);
  const [utr, setUtr] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const d = await apiFetch<any>('/api/feenest/my-fees');
      setData(d);
      const pre: Record<string, string> = {};
      (d.dues || []).forEach((x: any) => {
        if (open(x) > 0) pre[x.id] = String(open(x));
      });
      setPicked(pre);
      onChange?.();
      if (d.can_pay && !d.can_pay.upi && d.can_pay.bank) setMethod('bank');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load fees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const dues = useMemo(() => (data?.dues || []).filter((d: any) => Number(d.pending) > 0), [data]);
  const total = Object.values(picked).reduce((a, v) => a + (Number(v) || 0), 0);

  const startPay = async () => {
    setBusy(true);
    setMsg('');
    try {
      const p = await apiFetch<any>('/api/feenest/my-fees/pay', { method: 'POST', body: JSON.stringify({ method, dues: picked }) });
      setPay(p);
      setUtr('');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not start the payment');
    } finally {
      setBusy(false);
    }
  };

  const sendUtr = async () => {
    setBusy(true);
    setMsg('');
    try {
      await apiFetch<any>(`/api/feenest/my-fees/payments/${pay.id}`, { method: 'POST', body: JSON.stringify({ utr }) });
      setPay(null);
      setMsg('Thank you. The accounts office will check your payment and your receipt will appear below.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not send the UTR');
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (pay) await apiFetch(`/api/feenest/my-fees/payments/${pay.id}`, { method: 'POST', body: JSON.stringify({ cancel: true }) }).catch(() => {});
    setPay(null);
    setMsg('');
  };

  const receipt = async (p: any) => {
    const res = await fetch(`/api/feenest/my-fees/payments/${p.id}/receipt`, { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) {
      setMsg('The receipt is ready after the college confirms the payment.');
      return;
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = `${p.receipt_no || 'receipt'}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="text-xs text-slate-500 p-3">Loading fees…</div>;
  if (error)
    return (
      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-2">
        <span>{error}</span>
        <button onClick={load} className="inline-flex items-center gap-1 font-semibold cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /> Try again</button>
      </div>
    );
  if (!data?.connected)
    return <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">Online fee payment is not set up yet. Please pay at the accounts office.</div>;

  const canUpi = data.can_pay?.upi;
  const canBank = data.can_pay?.bank;
  const waiting = (data.payments || []).filter((p: any) => p.status === 'submitted');
  const pendingNow = dues.reduce((a: number, d: any) => a + open(d), 0);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
        <IndianRupee className="w-5 h-5 text-[#A82424]" />
        <div>
          <div className="text-slate-500">Fees to pay</div>
          <div className="text-lg font-extrabold text-[#111C35]">{rupee(pendingNow)}</div>
        </div>
        {waiting.length > 0 && (
          <div className="ml-auto inline-flex items-center gap-1 text-amber-700 font-semibold"><Clock className="w-4 h-4" /> {waiting.length} payment(s) waiting for college check</div>
        )}
      </div>

      {msg && <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 font-semibold">{msg}</div>}

      {dues.length === 0 ? (
        <div className="text-emerald-700 font-semibold inline-flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> No pending fees.</div>
      ) : (
        <>
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[11px]"><tr><th className="p-2 w-8"></th><th className="p-2">Fee</th><th className="p-2">Pending</th><th className="p-2">Last date</th><th className="p-2">Pay now (₹)</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {dues.map((d: any) => {
                const o = open(d);
                const on = picked[d.id] !== undefined;
                return (
                  <tr key={d.id} className={o <= 0 ? 'opacity-60' : ''}>
                    <td className="p-2">
                      <input type="checkbox" disabled={o <= 0} checked={on} onChange={(e) => {
                        const n = { ...picked };
                        if (e.target.checked) n[d.id] = String(o); else delete n[d.id];
                        setPicked(n);
                      }} />
                    </td>
                    <td className="p-2 font-semibold">{d.fee}{Number(d.checking) > 0 && <div className="text-[10.5px] text-amber-700">{rupee(d.checking)} waiting for check</div>}</td>
                    <td className="p-2 font-bold text-[#A82424]">{rupee(o)}</td>
                    <td className={`p-2 ${d.overdue ? 'text-red-600 font-semibold' : ''}`}>{d.last_date}{d.overdue ? ' (late)' : ''}</td>
                    <td className="p-2">
                      <input type="number" min={1} max={o} step="1" disabled={!on} value={picked[d.id] ?? ''} onChange={(e) => setPicked({ ...picked, [d.id]: e.target.value })}
                        className="w-28 px-2 py-1 border border-slate-200 rounded-md disabled:bg-slate-50" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {pendingNow <= 0 ? null : !canUpi && !canBank ? (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">The college has not added its UPI or bank details yet. Please pay at the accounts office.</div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-slate-200">
              <div className="flex gap-2">
                {canUpi && (
                  <button onClick={() => setMethod('upi')} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border font-semibold cursor-pointer ${method === 'upi' ? 'border-[#A82424] bg-[#FDF2F2] text-[#A82424]' : 'border-slate-200'}`}>
                    <QrCode className="w-4 h-4" /> UPI (GPay, PhonePe, Paytm)
                  </button>
                )}
                {canBank && (
                  <button onClick={() => setMethod('bank')} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border font-semibold cursor-pointer ${method === 'bank' ? 'border-[#A82424] bg-[#FDF2F2] text-[#A82424]' : 'border-slate-200'}`}>
                    <Building2 className="w-4 h-4" /> Bank transfer (NEFT / IMPS)
                  </button>
                )}
              </div>
              <button onClick={startPay} disabled={busy || total <= 0} className="px-4 py-2 rounded-lg bg-[#A82424] text-white font-bold cursor-pointer disabled:opacity-50">
                Pay {rupee(total)}
              </button>
            </div>
          )}
        </>
      )}

      {(data.payments || []).length > 0 && (
        <div>
          <h4 className="font-bold text-[#111C35] mb-1.5 mt-2">My payments</h4>
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[11px]"><tr><th className="p-2">Date</th><th className="p-2">Fees</th><th className="p-2">Amount</th><th className="p-2">UTR</th><th className="p-2">Status</th><th className="p-2">Receipt</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.payments.map((p: any) => (
                <tr key={p.id}>
                  <td className="p-2">{String(p.created_at).slice(0, 10)}</td>
                  <td className="p-2">{p.lines.map((l: any) => l.fee).join(', ')}</td>
                  <td className="p-2 font-bold">{rupee(p.total)}</td>
                  <td className="p-2 font-mono">{p.utr || '-'}</td>
                  <td className={`p-2 font-semibold ${p.status === 'paid' ? 'text-emerald-700' : p.status === 'submitted' ? 'text-amber-700' : 'text-red-600'}`}>
                    {p.status_text}{p.reason ? ` - ${p.reason}` : ''}
                  </td>
                  <td className="p-2">
                    {p.receipt_no ? (
                      <button onClick={() => receipt(p)} className="inline-flex items-center gap-1 text-[#A82424] font-semibold cursor-pointer"><Download className="w-3.5 h-3.5" /> {p.receipt_no}</button>
                    ) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pay && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-bold">Pay {rupee(pay.total)} {pay.method === 'bank' ? 'by bank transfer' : 'by UPI'}</h3>
              <button onClick={cancel} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3">
              {pay.method === 'upi' ? (
                <>
                  <div className="flex justify-center [&_svg]:w-52 [&_svg]:h-52" dangerouslySetInnerHTML={{ __html: pay.qr_svg || '' }} />
                  <div className="text-center text-slate-600">Scan with any UPI app. Amount and note are filled in.</div>
                  <a href={pay.upi_link} className="sm:hidden flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#111C35] text-white font-semibold"><Smartphone className="w-4 h-4" /> Open UPI app</a>
                  <div className="grid grid-cols-2 gap-1 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-500">Pay to</span><span className="font-semibold">{pay.pay_to?.upi_name}</span>
                    <span className="text-slate-500">UPI ID</span><span className="font-mono font-semibold">{pay.pay_to?.upi_id}</span>
                    <span className="text-slate-500">Amount</span><span className="font-bold">{rupee(pay.total)}</span>
                    <span className="text-slate-500">Note</span><span className="font-mono">{pay.note}</span>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-1 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500">Account name</span><span className="font-semibold">{pay.pay_to?.account_name}</span>
                  <span className="text-slate-500">Account no</span><span className="font-mono font-semibold">{pay.pay_to?.account_no}</span>
                  <span className="text-slate-500">IFSC</span><span className="font-mono font-semibold">{pay.pay_to?.ifsc}</span>
                  <span className="text-slate-500">Bank</span><span>{pay.pay_to?.bank}</span>
                  <span className="text-slate-500">Amount</span><span className="font-bold">{rupee(pay.total)}</span>
                  <span className="text-slate-500">Remarks</span><span className="font-mono">{pay.note}</span>
                </div>
              )}
              <div>
                <label className="font-semibold">After paying, enter the {pay.method === 'upi' ? '12-digit UTR (UPI reference number)' : 'UTR / reference number'}</label>
                <input value={utr} onChange={(e) => setUtr(e.target.value)} inputMode={pay.method === 'upi' ? 'numeric' : 'text'} placeholder={pay.method === 'upi' ? 'e.g. 412345678901' : 'e.g. SBIN12345678'}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg font-mono" />
              </div>
              {msg && <div className="text-red-600 font-semibold">{msg}</div>}
              <div className="flex justify-end gap-2">
                <button onClick={cancel} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button onClick={sendUtr} disabled={busy || utr.trim().length < 6} className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer disabled:opacity-50">I have paid</button>
              </div>
              <p className="text-[11px] text-slate-500">Money goes straight to the college account. Your receipt comes after the accounts office checks the payment.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
