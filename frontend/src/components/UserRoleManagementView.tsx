import React, { useEffect, useState } from 'react';
import { Shield, UserPlus, KeyRound, Pencil, CheckCircle2, X } from 'lucide-react';
import { apiFetch } from '../api';
import { ModuleKey, RolePermissions } from '../types';

const ALL_MODULES: ModuleKey[] = [
  'dashboard', 'students', 'faculty', 'attendance', 'exams', 'timetables',
  'courses', 'placements', 'fees', 'notices', 'hostel_transport', 'library',
  'admissions', 'exam_officer', 'placement_officer', 'hr_payroll',
  'user_management', 'audit_logs', 'settings', 'reports',
  'student_portal', 'applicant_portal', 'recruiter_portal',
];

export const UserRoleManagementView: React.FC = () => {
  const [tab, setTab] = useState<'users' | 'permissions'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [perms, setPerms] = useState<Record<string, RolePermissions>>({});
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', role: 'Faculty', designation: '', department: 'CSE', phone: '', student_id: '' });

  const [editUser, setEditUser] = useState<any | null>(null);
  const [resetUser, setResetUser] = useState<any | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [selectedRole, setSelectedRole] = useState('Faculty');

  const loadAll = async () => {
    try {
      const [u, p] = await Promise.all([
        apiFetch<any[]>(`/api/admin/users?q=${encodeURIComponent(search)}&role=${encodeURIComponent(roleFilter)}`),
        apiFetch<{ roles: string[]; permissions: Record<string, RolePermissions> }>('/api/admin/permissions'),
      ]);
      setUsers(u);
      setRoles(p.roles);
      setPerms(p.permissions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user management');
    }
  };

  useEffect(() => {
    loadAll();
  }, [search, roleFilter]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(createForm) });
      setShowCreate(false);
      setMsg(`User ${createForm.email} created successfully.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    await apiFetch(`/api/admin/users/${editUser._id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: editUser.name, role: editUser.role, designation: editUser.designation,
        department: editUser.department, phone: editUser.phone || '', student_id: editUser.student_id || '', is_active: editUser.is_active,
      }),
    });
    setEditUser(null);
    setMsg(`Updated user ${editUser.email}.`);
    loadAll();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser) return;
    await apiFetch(`/api/admin/users/${resetUser._id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ new_password: newPassword }),
    });
    setResetUser(null);
    setNewPassword('');
    setMsg(`Password reset for ${resetUser.email}.`);
  };

  const toggleModulePerm = (mod: ModuleKey) => {
    const cur = perms[selectedRole];
    if (!cur) return;
    const has = cur.modules.includes(mod);
    const nextMods = has ? cur.modules.filter((m) => m !== mod) : [...cur.modules, mod];
    setPerms({ ...perms, [selectedRole]: { ...cur, modules: nextMods } });
  };

  const saveRolePermissions = async () => {
    const cur = perms[selectedRole];
    if (!cur) return;
    await apiFetch(`/api/admin/permissions/${encodeURIComponent(selectedRole)}`, {
      method: 'PUT',
      body: JSON.stringify(cur),
    });
    setMsg(`Permissions saved for role: ${selectedRole}`);
  };

  const currentPerm = perms[selectedRole];

  return (
    <div className="space-y-4">
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-semibold flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> {msg}</div>}
      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#A82424]">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setTab('users')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'users' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            User Accounts ({users.length})
          </button>
          <button onClick={() => setTab('permissions')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'permissions' ? 'bg-[#111C35] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Role &amp; Module Permissions
          </button>
        </div>

        {tab === 'users' && (
          <div className="flex flex-wrap items-center gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, role..." className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg" />
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
              <option value="All">Role: All</option>
              {roles.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold bg-[#A82424] text-white rounded-lg cursor-pointer">
              <UserPlus className="w-3.5 h-3.5" /> Create User
            </button>
          </div>
        )}
      </div>

      {tab === 'users' ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Department / Designation</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Admin Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4"><div className="font-bold text-[#111C35]">{u.name}</div><div className="text-[10.5px] text-slate-500">{u.email}</div></td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded-full bg-[#111C35]/10 text-[#111C35] font-bold text-[10.5px]">{u.role}</span></td>
                    <td className="py-3 px-4">{u.department} • {u.designation}</td>
                    <td className="py-3 px-4"><span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-[#A82424]'}`}>{u.is_active ? 'Active' : 'Deactivated'}</span></td>
                    <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      <button onClick={() => setEditUser({ ...u })} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111C35] font-semibold cursor-pointer"><Pencil className="w-3 h-3" /> Edit / Status</button>
                      <button onClick={() => { setResetUser(u); setNewPassword(''); }} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111C35] text-white font-semibold cursor-pointer"><KeyRound className="w-3 h-3" /> Reset PW</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#A82424]" />
              <span className="text-sm font-bold text-[#111C35]">Configure Permissions for Role:</span>
              <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-lg bg-white">
                {roles.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <button onClick={saveRolePermissions} className="px-4 py-2 rounded-lg bg-[#A82424] text-white text-xs font-semibold cursor-pointer">Save Role Permissions</button>
          </div>

          {currentPerm && (
            <>
              <div className="flex flex-wrap gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                {(['can_create', 'can_edit', 'can_delete', 'can_export'] as const).map((flag) => (
                  <label key={flag} className="flex items-center gap-2 font-semibold text-[#111C35] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentPerm[flag]}
                      onChange={(e) => setPerms({ ...perms, [selectedRole]: { ...currentPerm, [flag]: e.target.checked } })}
                    />
                    <span className="uppercase">{flag.replace('_', ' ')}</span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-xs">
                {ALL_MODULES.map((m) => (
                  <label key={m} className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentPerm.modules.includes(m)}
                      onChange={() => toggleModulePerm(m)}
                    />
                    <span className="font-semibold text-[#111C35] capitalize">{m.replace('_', ' ')}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Create User Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between"><h3 className="text-sm font-bold">Create User Account</h3><button onClick={() => setShowCreate(false)} className="cursor-pointer"><X className="w-5 h-5" /></button></div>
            <form onSubmit={handleCreateUser} className="p-5 space-y-3 text-xs">
              <div><label className="font-semibold">Full Name *</label><input required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Email *</label><input type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div><label className="font-semibold">Password (min 6) *</label><input type="password" minLength={6} required value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="font-semibold">Role</label><select value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg bg-white">{roles.map((r) => <option key={r}>{r}</option>)}</select></div>
                <div><label className="font-semibold">Department</label><input value={createForm.department} onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              </div>
              <div><label className="font-semibold">Designation</label><input value={createForm.designation} onChange={(e) => setCreateForm({ ...createForm, designation: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button><button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Create User</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between"><h3 className="text-sm font-bold">Manage User: {editUser.email}</h3><button onClick={() => setEditUser(null)} className="cursor-pointer"><X className="w-5 h-5" /></button></div>
            <form onSubmit={handleUpdateUser} className="p-5 space-y-3 text-xs">
              <div><label className="font-semibold">Full Name</label><input required value={editUser.name} onChange={(e) => setEditUser({ ...editUser, name: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="font-semibold">Role</label><select value={editUser.role} onChange={(e) => setEditUser({ ...editUser, role: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg bg-white">{roles.map((r) => <option key={r}>{r}</option>)}</select></div>
                <div><label className="font-semibold">Department</label><input value={editUser.department} onChange={(e) => setEditUser({ ...editUser, department: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              </div>
              <div><label className="font-semibold">Designation</label><input value={editUser.designation} onChange={(e) => setEditUser({ ...editUser, designation: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <label className="flex items-center gap-2 font-semibold text-[#111C35] cursor-pointer pt-1">
                <input type="checkbox" checked={editUser.is_active} onChange={(e) => setEditUser({ ...editUser, is_active: e.target.checked })} />
                <span>Account Active (uncheck to deactivate)</span>
              </label>
              <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setEditUser(null)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button><button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Save Changes</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden">
            <div className="bg-[#111C35] text-white px-5 py-4 flex items-center justify-between"><h3 className="text-sm font-bold">Reset Password: {resetUser.name}</h3><button onClick={() => setResetUser(null)} className="cursor-pointer"><X className="w-5 h-5" /></button></div>
            <form onSubmit={handleResetPassword} className="p-5 space-y-3 text-xs">
              <div><label className="font-semibold">New Password (min 6 chars) *</label><input type="password" minLength={6} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg" /></div>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setResetUser(null)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button><button type="submit" className="px-4 py-2 bg-[#A82424] text-white rounded-lg font-semibold cursor-pointer">Reset Password</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
