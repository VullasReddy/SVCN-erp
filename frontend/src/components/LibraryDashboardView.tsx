import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, AlertTriangle, Plus, Pencil, Trash2, Download, RotateCcw, X, ArrowRightLeft } from 'lucide-react';
import { apiFetch, downloadReport } from '../api';

export const LibraryDashboardView: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [books, setBooks] = useState<any[]>([]);
  const [txs, setTxs] = useState<any[]>([]);
  const [tab, setTab] = useState<'books' | 'transactions'>('books');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [error, setError] = useState('');

  const [showBookModal, setShowBookModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [bookForm, setBookForm] = useState({
    isbn: '', title: '', author: '', category: 'Computer Science', total_copies: 10, available_copies: 10, shelf: 'CS-R1',
  });

  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issueForm, setIssueForm] = useState({
    book_id: '', borrower_id: '', borrower_name: '', borrower_role: 'Student', due_days: 14,
  });

  const loadAll = async () => {
    try {
      const [s, b, t] = await Promise.all([
        apiFetch<any>('/api/library/summary'),
        apiFetch<any[]>(`/api/library/books?q=${encodeURIComponent(search)}&category=${encodeURIComponent(catFilter)}`),
        apiFetch<any[]>('/api/library/transactions'),
      ]);
      setSummary(s);
      setBooks(b);
      setTxs(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load library data');
    }
  };

  useEffect(() => {
    loadAll();
  }, [search, catFilter]);

  const saveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editId) {
        await apiFetch(`/api/library/books/${editId}`, { method: 'PUT', body: JSON.stringify(bookForm) });
      } else {
        await apiFetch('/api/library/books', { method: 'POST', body: JSON.stringify(bookForm) });
      }
      setShowBookModal(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save book');
    }
  };

  const deleteBook = async (id: string) => {
    if (!confirm('Delete this book from inventory?')) return;
    await apiFetch(`/api/library/books/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const issueBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/library/issue', { method: 'POST', body: JSON.stringify(issueForm) });
      setShowIssueModal(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Issue failed');
    }
  };

  const returnBook = async (txId: string) => {
    await apiFetch(`/api/library/return/${txId}`, { method: 'POST' });
    loadAll();
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Books', value: summary?.total_books ?? 0, sub: `${summary?.unique_titles ?? 0} Unique Titles`, icon: BookOpen },
          { label: 'Available Books', value: summary?.available_books ?? 0, sub: 'Ready for issue', icon: CheckCircle2 },
          { label: 'Issued Books', value: summary?.issued_books ?? 0, sub: 'Active student/faculty loans', icon: ArrowRightLeft },
          { label: 'Overdue Books', value: summary?.overdue_books ?? 0, sub: `Fines: ₹${summary?.total_fines ?? 0}`, icon: AlertTriangle },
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

      {/* Tabs & Actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setTab('books')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'books' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Book Inventory
          </button>
          <button onClick={() => setTab('transactions')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'transactions' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Issue / Return &amp; Overdue ({txs.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'books' && (
            <>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ISBN, title, author..." className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg" />
              <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
                {['All', 'Computer Science', 'Electronics', 'Electrical', 'Mechanical', 'General'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </>
          )}
          <button onClick={() => downloadReport(tab === 'books' ? 'books' : 'library_transactions', 'csv')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button onClick={() => downloadReport(tab === 'books' ? 'books' : 'library_transactions', 'pdf')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg cursor-pointer">
            <Download className="w-3.5 h-3.5 text-[#A82424]" /> PDF
          </button>
          <button
            onClick={() => {
              setIssueForm({ book_id: books[0]?._id || '', borrower_id: '23JN1A0501', borrower_name: 'A. Sai Charan', borrower_role: 'Student', due_days: 14 });
              setShowIssueModal(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#111C35] text-white rounded-lg cursor-pointer"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" /> Issue Book
          </button>
          <button
            onClick={() => {
              setEditId(null);
              setBookForm({ isbn: '', title: '', author: '', category: 'Computer Science', total_copies: 10, available_copies: 10, shelf: 'CS-R1' });
              setShowBookModal(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#A82424] text-white rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Book
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'books' ? (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">ISBN</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Shelf</th>
                  <th className="py-3 px-4">Available / Total</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-slate-600">{b.isbn}</td>
                    <td className="py-3 px-4 font-bold text-[#111C35]">{b.title}</td>
                    <td className="py-3 px-4">{b.author}</td>
                    <td className="py-3 px-4">{b.category}</td>
                    <td className="py-3 px-4">{b.shelf}</td>
                    <td className="py-3 px-4 font-semibold text-emerald-700">{b.available_copies} / {b.total_copies}</td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button onClick={() => { setEditId(b._id); setBookForm(b); setShowBookModal(true); }} className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-50 cursor-pointer"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => deleteBook(b._id)} className="p-1.5 rounded-lg text-[#A82424] hover:bg-red-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Book Title</th>
                  <th className="py-3 px-4">Borrower</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Fine (₹)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {txs.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#111C35]">{t.book_title}</td>
                    <td className="py-3 px-4">{t.borrower_name} ({t.borrower_id})</td>
                    <td className="py-3 px-4">{t.borrower_role}</td>
                    <td className="py-3 px-4">{t.issue_date}</td>
                    <td className="py-3 px-4">{t.due_date}</td>
                    <td className="py-3 px-4 font-bold text-[#A82424]">₹{t.fine_amount}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${t.status === 'Returned' ? 'bg-emerald-50 text-emerald-700' : t.status === 'Overdue' ? 'bg-red-50 text-[#A82424]' : 'bg-amber-50 text-amber-700'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {t.status !== 'Returned' && (
                        <button onClick={() => returnBook(t._id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111C35] text-white text-[11px] font-semibold cursor-pointer">
                          <RotateCcw className="w-3 h-3" /> Return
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

      {/* Add/Edit Book Modal */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">{editId ? 'Edit Book' : 'Add New Book'}</h3>
              <button onClick={() => setShowBookModal(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveBook} className="p-5 space-y-3 text-xs">
              <div><label className="font-semibold">ISBN *</label><input required value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              <div><label className="font-semibold">Title *</label><input required value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              <div><label className="font-semibold">Author *</label><input required value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="font-semibold">Category</label><input value={bookForm.category} onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
                <div><label className="font-semibold">Shelf</label><input value={bookForm.shelf} onChange={(e) => setBookForm({ ...bookForm, shelf: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="font-semibold">Total Copies</label><input type="number" min={1} value={bookForm.total_copies} onChange={(e) => setBookForm({ ...bookForm, total_copies: parseInt(e.target.value) || 1 })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
                <div><label className="font-semibold">Available Copies</label><input type="number" min={0} value={bookForm.available_copies} onChange={(e) => setBookForm({ ...bookForm, available_copies: parseInt(e.target.value) || 0 })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowBookModal(false)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Save Book</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue Book Modal */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Issue Book</h3>
              <button onClick={() => setShowIssueModal(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={issueBook} className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-semibold">Select Book *</label>
                <select value={issueForm.book_id} onChange={(e) => setIssueForm({ ...issueForm, book_id: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  {books.map((b) => <option key={b._id} value={b._id}>{b.title} (Avail: {b.available_copies})</option>)}
                </select>
              </div>
              <div><label className="font-semibold">Student / Faculty ID *</label><input required value={issueForm.borrower_id} onChange={(e) => setIssueForm({ ...issueForm, borrower_id: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              <div><label className="font-semibold">Borrower Name *</label><input required value={issueForm.borrower_name} onChange={(e) => setIssueForm({ ...issueForm, borrower_name: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold">Role</label>
                  <select value={issueForm.borrower_role} onChange={(e) => setIssueForm({ ...issueForm, borrower_role: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white">
                    <option value="Student">Student</option>
                    <option value="Faculty">Faculty</option>
                  </select>
                </div>
                <div><label className="font-semibold">Due Days</label><input type="number" min={1} value={issueForm.due_days} onChange={(e) => setIssueForm({ ...issueForm, due_days: parseInt(e.target.value) || 14 })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg" /></div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowIssueModal(false)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Issue Book</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
