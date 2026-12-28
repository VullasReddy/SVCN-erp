import React from 'react';
import {
  Award,
  CheckCircle2,
  Users,
  CalendarDays,
  UserCheck,
  IndianRupee,
  Briefcase,
  TrendingUp,
  UserPlus,
  Ticket,
  BellPlus,
  FileSpreadsheet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { DashboardOverview, ModuleKey, RolePermissions } from '../types';

interface DashboardViewProps {
  data: DashboardOverview | null;
  loading: boolean;
  permissions: RolePermissions;
  onNavigate: (mod: ModuleKey) => void;
  onQuickAction: (action: 'enroll' | 'hallticket' | 'notice' | 'fee') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  loading,
  permissions,
  onNavigate,
  onQuickAction,
}) => {
  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-52 rounded-xl bg-slate-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-72 rounded-xl bg-slate-200" />
          <div className="lg:col-span-5 h-72 rounded-xl bg-slate-200" />
        </div>
      </div>
    );
  }

  const { college, kpis, dept_stats, fee_breakdown, recent_notices, upcoming_events } = data;

  const inr = (v: number) => {
    const n = Number(v || 0);
    if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
    if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
    return `₹${n.toLocaleString('en-IN')}`;
  };
  const collected = kpis.fee_collected_inr ?? kpis.fee_collected_cr * 1e7;
  const target = kpis.fee_target_inr ?? kpis.fee_target_cr * 1e7;

  const statusColor = (status: string) => {
    if (status === 'Active') return 'text-emerald-600';
    if (status === 'Opened') return 'text-amber-600';
    return 'text-teal-600';
  };

  return (
    <div className="space-y-4">
      {/* 1. Campus Hero Banner - Exact Same-to-Same Crisp Panoramic Banner */}
      <section className="relative rounded-xl overflow-hidden shadow-sm border border-slate-200/80 bg-[#0D162C]">
        <img
          src="/svcn-campus.png"
          alt="Sree Venkateswara College of Engineering - SVCN Main Academic Block, Nellore"
          className="w-full h-auto block object-contain object-center"
        />
      </section>

      {/* 2. 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Total Students */}
        <div
          onClick={() => permissions.modules.includes('students') && onNavigate('students')}
          className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 flex items-center gap-3.5 hover:shadow-md transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-lg bg-[#FDF2F2] border border-[#F8D7DA] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-[#A82424]" />
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-slate-500">Total Students{kpis.scope_label ? ` • ${kpis.scope_label}` : ''}</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-extrabold text-[#111C35]">
                {kpis.total_students.toLocaleString('en-IN')}
              </span>
              {kpis.student_growth ? (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600">
                  <TrendingUp className="w-3 h-3" />
                  {kpis.student_growth}
                </span>
              ) : null}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {kpis.ug_students.toLocaleString('en-IN')} UG • {kpis.pg_students.toLocaleString('en-IN')} PG
            </div>
          </div>
        </div>

        {/* Faculty & Staff */}
        <div
          onClick={() => permissions.modules.includes('faculty') && onNavigate('faculty')}
          className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 flex items-center gap-3.5 hover:shadow-md transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-lg bg-[#FDF2F2] border border-[#F8D7DA] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5 text-[#A82424]" />
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-slate-500">Faculty &amp; Staff</div>
            <div className="text-xl font-extrabold text-[#111C35] mt-0.5">
              {kpis.total_faculty}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {kpis.professors} Prof. • {kpis.asst_professors} Asst. Prof
            </div>
          </div>
        </div>

        {/* Fee Collection */}
        <div
          onClick={() => permissions.modules.includes('fees') && onNavigate('fees')}
          className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 flex items-center gap-3.5 hover:shadow-md transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-lg bg-[#FDF2F2] border border-[#F8D7DA] flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5 text-[#A82424]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-medium text-slate-500">Fee Collection</div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold text-[#111C35]">
                {inr(collected)}
              </span>
              <span className="text-[11px] text-slate-400">
                / {inr(target)}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[11px] text-slate-500 whitespace-nowrap">
                {kpis.fee_pct}% Collected
              </span>
              <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#A82424] rounded-full"
                  style={{ width: `${Math.min(100, kpis.fee_pct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Campus Placements */}
        <div
          onClick={() => permissions.modules.includes('placements') && onNavigate('placements')}
          className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 flex items-center gap-3.5 hover:shadow-md transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-lg bg-[#FDF2F2] border border-[#F8D7DA] flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5 text-[#A82424]" />
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-slate-500">Campus Placements</div>
            <div className="text-xl font-extrabold text-[#111C35] mt-0.5">
              {kpis.placement_offers} Offers
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Highest: {kpis.highest_lpa} LPA{kpis.placement_pct != null ? ` • ${kpis.placement_pct}% Placed` : ` • ${kpis.placement_drives ?? 0} Drives`}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Department-Wise Performance & Attendance */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-bold text-[#111C35]">
              Department-Wise Performance &amp; Attendance
            </h3>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#A82424]" />
                Performance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#131E3A]" />
                Attendance
              </span>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dept_stats} barGap={4} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) => [`${value}%`, '']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="performance" name="Performance" fill="#A82424" radius={[3, 3, 0, 0]} barSize={18} />
                <Bar dataKey="attendance" name="Attendance" fill="#131E3A" radius={[3, 3, 0, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fee Collection & Financial Health */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 flex flex-col">
          <h3 className="text-[14px] font-bold text-[#111C35] mb-3">
            Fee Collection &amp; Financial Health
          </h3>
          <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-6">
            <div className="relative w-44 h-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={fee_breakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={74}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="#fff"
                    strokeWidth={2}
                  >
                    {fee_breakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`${v}%`, 'Share']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[15px] font-extrabold text-[#111C35]">
                  {inr(collected)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 w-full max-w-[180px]">
              {fee_breakdown.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-600 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.name}</span>
                  </div>
                  <span className="font-bold text-[#111C35]">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Bottom Row: Notices, Events, Quick Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Notices & Announcements */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/80 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-bold text-[#111C35]">
              Recent Notices &amp; Announcements
            </h3>
            <button
              onClick={() => onNavigate('notices')}
              className="text-[11px] font-semibold text-[#A82424] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[12px]">
                {recent_notices.slice(0, 4).map((n) => (
                  <tr key={n._id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">{n.date}</td>
                    <td className="py-2.5 pr-3 font-medium text-[#111C35]">{n.title}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{n.category}</td>
                    <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{n.target}</td>
                    <td className={`py-2.5 font-semibold whitespace-nowrap ${statusColor(n.status)}`}>
                      {n.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Academic Events & Calendar */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200/80 shadow-xs p-4">
          <h3 className="text-[14px] font-bold text-[#111C35] mb-3">
            Upcoming Academic Events &amp; Calendar
          </h3>
          <div className="space-y-2.5">
            {upcoming_events.slice(0, 3).map((ev) => (
              <div
                key={ev._id}
                className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-100 bg-slate-50/60 hover:bg-slate-50"
              >
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                  <span className="text-[9px] font-semibold uppercase text-slate-500 leading-none">
                    {ev.month}
                  </span>
                  <span className="text-[13px] font-extrabold text-[#111C35] leading-tight mt-0.5">
                    {ev.day}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-bold text-[#111C35] truncate">{ev.title}</div>
                  <div className="text-[10.5px] text-slate-500 truncate">{ev.subtitle}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200/80 shadow-xs p-4">
          <h3 className="text-[14px] font-bold text-[#111C35] mb-3">Quick Action Shortcuts</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => onQuickAction('enroll')}
              className="p-3 rounded-xl border border-slate-200/90 hover:border-[#A82424] hover:bg-red-50/30 flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer"
            >
              <UserPlus className="w-5 h-5 text-[#111C35]" />
              <span className="text-[11px] font-semibold text-[#111C35] leading-tight">
                Enroll New Student
              </span>
            </button>

            <button
              onClick={() => onQuickAction('hallticket')}
              className="p-3 rounded-xl border border-slate-200/90 hover:border-[#A82424] hover:bg-red-50/30 flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer"
            >
              <Ticket className="w-5 h-5 text-[#111C35]" />
              <span className="text-[11px] font-semibold text-[#111C35] leading-tight">
                Generate Hall Ticket
              </span>
            </button>

            <button
              onClick={() => onQuickAction('notice')}
              className="p-3 rounded-xl border border-slate-200/90 hover:border-[#A82424] hover:bg-red-50/30 flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer"
            >
              <BellPlus className="w-5 h-5 text-[#111C35]" />
              <span className="text-[11px] font-semibold text-[#111C35] leading-tight">
                Post Notice / Circular
              </span>
            </button>

            <button
              onClick={() => onQuickAction('fee')}
              className="p-3 rounded-xl border border-slate-200/90 hover:border-[#A82424] hover:bg-red-50/30 flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-5 h-5 text-[#111C35]" />
              <span className="text-[11px] font-semibold text-[#111C35] leading-tight">
                Collect Fee / Invoice
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
