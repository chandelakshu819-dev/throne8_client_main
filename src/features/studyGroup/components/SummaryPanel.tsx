'use client';

import { memo, useMemo } from 'react';
import { useAppSelector } from '@/core/store/store.hooks';
import { AlertCircle, CheckCircle2, Clock, CalendarClock } from 'lucide-react';

const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const label = (dateStr: string, today: string) => {
  if (dateStr === today) return 'Today';
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'short' });
};

export default memo(function SummaryPanel() {
  const apiTasks = useAppSelector(state => state.todos.apiTasks);

  const { counts, upcoming, today } = useMemo(() => {
    const today = toKey(new Date());
    const counts = { done: 0, pending: 0, overdue: 0, todayCount: 0 };
    const upcoming: { id: string; title: string; date: string }[] = [];

    for (const t of apiTasks) {
      const date = (t.deadline ?? t.createdAt).slice(0, 10);
      if (t.completed) counts.done++;
      else if (t.isOverdue) counts.overdue++;
      else counts.pending++;
      if (date === today) counts.todayCount++;
      if (!t.completed && !t.isOverdue && date >= today) {
        upcoming.push({ id: String(t.id ?? t.title), title: t.title, date });
      }
    }
    upcoming.sort((a, b) => a.date.localeCompare(b.date));
    return { counts, upcoming: upcoming.slice(0, 6), today };
  }, [apiTasks]);

  const stats = [
    { label: 'Due today', value: counts.todayCount, icon: CalendarClock, tone: 'bg-sky-50 text-sky-700' },
    { label: 'Pending', value: counts.pending, icon: Clock, tone: 'bg-amber-50 text-amber-700' },
    { label: 'Overdue', value: counts.overdue, icon: AlertCircle, tone: 'bg-rose-50 text-rose-700' },
    { label: 'Done', value: counts.done, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700' },
  ];

  return (
    <aside className="flex min-h-0 flex-1 flex-col gap-3 rounded-2xl border border-[#ece3da] bg-white p-4 shadow-[0_4px_24px_-8px_rgba(74,55,40,0.15)]">
      <h2 className="shrink-0 text-sm font-bold text-[#4a3728]">Overview</h2>

      <div className="grid shrink-0 grid-cols-2 gap-2">
        {stats.map(s => (
          <div key={s.label} className={`rounded-xl p-3 ${s.tone}`}>
            <s.icon size={16} />
            <div className="mt-1.5 text-2xl font-bold leading-none">{s.value}</div>
            <div className="mt-1 text-[11px] font-medium opacity-80">{s.label}</div>
          </div>
        ))}
      </div>

      <h3 className="mt-1 shrink-0 text-xs font-semibold uppercase tracking-wider text-[#8a7566]">
        Coming up
      </h3>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
        {upcoming.length === 0 ? (
          <p className="rounded-xl bg-[#faf6f1] p-3 text-center text-xs text-[#8a7566]">
            Nothing scheduled. Click a day to add a task.
          </p>
        ) : (
          upcoming.map(t => (
            <div key={t.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#faf6f1] px-3 py-2">
              <span className="truncate text-sm font-medium text-[#4a3728]">{t.title}</span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#6b5847]">
                {label(t.date, today)}
              </span>
            </div>
          ))
        )}
      </div>
    </aside>
  );
});