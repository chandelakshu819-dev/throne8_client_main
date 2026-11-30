// app/(studyGroup)/study/todo/components/MonthView.tsx

'use client';

import { useAppSelector } from '@/core/store/store.hooks';
import { memo, useCallback, useMemo, useState } from 'react';
import { Award, Plus } from 'lucide-react';

interface MonthViewProps {
  currentDate: Date;
  onDateClick: (day: number) => void;
  selectedDate: Date | null;
}

type CompletionFilter = 'all' | 'incomplete' | 'complete';

const FILTERS: { key: CompletionFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'incomplete', label: 'Incomplete' },
  { key: 'complete', label: 'Complete' },
];

const LEGEND = [
  { color: 'bg-green-500', label: 'Done' },
  { color: 'bg-amber-400', label: 'Pending' },
  { color: 'bg-red-400', label: 'Overdue' },
  { color: 'bg-blue-400', label: 'Upcoming' },
];

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK_DAYS_MOBILE = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const formatDate = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default memo(function MonthView({ currentDate, onDateClick, selectedDate }: MonthViewProps) {
  const apiTasks = useAppSelector(state => state.todos.apiTasks);
  const [completionFilter, setCompletionFilter] = useState<CompletionFilter>('all');

  const today = useMemo(() => formatDate(new Date()), []);
  const selectedStr = selectedDate ? formatDate(selectedDate) : '';

  // Index tasks by date once per apiTasks/filter change
  const tasksByDate = useMemo(() => {
    const map = new Map<string, typeof apiTasks>();
    for (const task of apiTasks) {
      if (completionFilter === 'incomplete' && task.completed) continue;
      if (completionFilter === 'complete' && !task.completed) continue;
      const dateKey = task.deadline ? task.deadline.slice(0, 10) : task.createdAt.slice(0, 10);
      const list = map.get(dateKey);
      if (list) list.push(task);
      else map.set(dateKey, [task]);
    }
    return map;
  }, [apiTasks, completionFilter]);

  const getStats = useCallback(
    (dateStr: string) => {
      const list = tasksByDate.get(dateStr) ?? [];
      let completed = 0;
      let overdue = 0;
      for (const t of list) {
        if (t.completed) completed++;
        if (t.isOverdue) overdue++;
      }
      return { total: list.length, completed, overdue };
    },
    [tasksByDate]
  );

  // Includes dimmed days of the previous/next month so the grid is always full
  const cells = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const lead = new Date(y, m, 1).getDay();
    const total = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length: total }, (_, i) => {
      const date = new Date(y, m, i - lead + 1);
      return { date, inMonth: date.getMonth() === m };
    });
  }, [currentDate]);

  const statusOf = (t: { isOverdue?: boolean; completed?: boolean }, isFuture: boolean) =>
    t.isOverdue
      ? { dot: 'bg-red-400', chip: 'bg-red-50 text-red-700' }
      : t.completed
        ? { dot: 'bg-green-500', chip: 'bg-green-50 text-green-700' }
        : isFuture
          ? { dot: 'bg-blue-400', chip: 'bg-blue-50 text-blue-700' }
          : { dot: 'bg-amber-400', chip: 'bg-amber-50 text-amber-800' };

  return (
    <div className="flex flex-col self-start rounded-2xl border border-[#ece3da] bg-white p-2.5 shadow-[0_4px_24px_-8px_rgba(74,55,40,0.15)] sm:p-4">
      {/* Toolbar: filter pills + legend */}
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex gap-1 rounded-full bg-[#f6ede8] p-1">
          {FILTERS.map(f => (
            <button
              key={f.key}
              type="button"
              onClick={() => setCompletionFilter(f.key)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition sm:px-4 ${
                completionFilter === f.key
                  ? 'bg-[#4a3728] text-white shadow-sm'
                  : 'text-[#6b5847] hover:bg-white/80'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {LEGEND.map(l => (
            <span key={l.label} className="flex items-center gap-1.5 text-[11px] font-medium text-[#6b5847]">
              <span className={`h-2 w-2 rounded-full ${l.color}`} />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      {/* Weekday labels */}
      <div className="grid shrink-0 grid-cols-7 gap-1 pb-1.5 sm:gap-1.5">
        {WEEK_DAYS.map((d, i) => (
          <div
            key={d}
            className={`text-center text-[11px] font-semibold uppercase tracking-wider sm:text-xs ${
              i === 0 || i === 6 ? 'text-[#b08968]' : 'text-[#8a7566]'
            }`}
          >
            <span className="hidden sm:inline">{d}</span>
            <span className="sm:hidden">{WEEK_DAYS_MOBILE[i]}</span>
          </div>
        ))}
      </div>

      {/* Day cells: fixed compact row height */}
      <div
        className="grid grid-cols-7 gap-1 sm:gap-1.5"
        style={{ gridAutoRows: 'clamp(60px, 12vh, 110px)' }}
      >
        {cells.map(({ date, inMonth }) => {
          const dateStr = formatDate(date);

          // Days outside this month: dimmed, not clickable
          if (!inMonth) {
            return (
              <div
                key={dateStr}
                className="min-h-0 rounded-lg bg-[#faf7f4]/70 p-1.5 text-[11px] font-medium text-[#cdbfb2] sm:rounded-xl sm:text-xs"
              >
                {date.getDate()}
              </div>
            );
          }

          const day = date.getDate();
          const stats = getStats(dateStr);
          const tasks = tasksByDate.get(dateStr) ?? [];
          const isToday = dateStr === today;
          const isSelected = dateStr === selectedStr;
          const isPast = dateStr < today;
          const isFuture = dateStr > today;
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;
          const hasOverdue = stats.overdue > 0;
          const allDone = stats.total > 0 && stats.completed === stats.total;
          const shown = tasks.slice(0, 2);
          const extra = tasks.length - shown.length;

          let borderClass = 'border-[#efe7df] hover:border-[#c9b8a8]';
          if (isSelected) borderClass = 'border-[#4a3728] ring-1 ring-[#4a3728]';
          else if (isToday) borderClass = 'border-[#8b7355]';
          else if (hasOverdue && isPast) borderClass = 'border-red-300';

          let bgClass = isWeekend ? 'bg-[#fcfaf8]' : 'bg-white';
          if (isToday) bgClass = 'bg-[#fbf3ee]';

          return (
            <div
              key={dateStr}
              role="button"
              tabIndex={0}
              onClick={() => onDateClick(day)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onDateClick(day);
                }
              }}
              className={`group flex min-h-0 cursor-pointer flex-col overflow-hidden rounded-lg border p-1 transition hover:-translate-y-px hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b7355] sm:rounded-xl sm:p-1.5 ${borderClass} ${bgClass}`}
            >
              {/* Date row */}
              <div className="flex shrink-0 items-center justify-between">
                <span
                  className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold sm:h-6 sm:min-w-6 sm:text-xs ${
                    isToday
                      ? 'bg-[#4a3728] text-white'
                      : isPast
                        ? 'text-[#a99a8c]'
                        : 'text-[#4a3728]'
                  }`}
                >
                  {day}
                </span>

                {allDone ? (
                  <Award className="h-3.5 w-3.5 text-yellow-500 sm:h-4 sm:w-4" fill="currentColor" />
                ) : stats.total > 0 ? (
                  <span
                    className={`text-[10px] font-semibold sm:text-[11px] ${
                      hasOverdue && isPast ? 'text-red-500' : 'text-[#8a7566]'
                    }`}
                  >
                    {stats.completed}/{stats.total}
                  </span>
                ) : (
                  <Plus
                    size={13}
                    className="hidden text-[#b08968] opacity-0 transition group-hover:opacity-100 sm:block"
                  />
                )}
              </div>

              {/* Desktop: task chips */}
              <div className="mt-1 hidden min-h-0 flex-1 flex-col gap-0.5 overflow-hidden md:flex">
                {shown.map(t => {
                  const s = statusOf(t, isFuture);
                  return (
                    <div
                      key={t.id ?? t.title}
                      className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${s.chip}`}
                    >
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />
                      <span className="truncate">{t.title}</span>
                    </div>
                  );
                })}
                {extra > 0 && (
                  <span className="px-1 text-[10px] font-semibold text-[#8a7566]">+{extra} more</span>
                )}
              </div>

              {/* Mobile / tablet: dots */}
              <div className="mt-1 flex flex-wrap gap-0.5 md:hidden">
                {tasks.slice(0, 4).map((t, i) => (
                  <span key={i} className={`h-1.5 w-1.5 rounded-full ${statusOf(t, isFuture).dot}`} />
                ))}
              </div>

              {/* Progress bar (desktop) */}
              {stats.total > 0 && (
                <div className="mt-auto hidden h-1 w-full shrink-0 overflow-hidden rounded-full bg-[#efe7df] md:block">
                  <div
                    className={`h-full rounded-full transition-all ${
                      hasOverdue && isPast ? 'bg-red-400' : 'bg-[#8b7355]'
                    }`}
                    style={{ width: `${Math.round((stats.completed / stats.total) * 100)}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});