'use client';

import React, { useState } from 'react';
import { Pencil, Trash2, CalendarDays, ChevronRight } from 'lucide-react';
import { GoalWithUI } from '@/hooks/studyGroup/features/goals/goalsSlice';
import { useAppSelector } from '@/core/store/store.hooks';
import GoalProgressModal from './GoalProgressModal';
import { statusConfig } from '@/features/studyGroup/data';
import { getStatus } from '@/features/studyGroup/helper';

interface GoalCardProps {
  goal: GoalWithUI;
  onEdit: (goal: GoalWithUI) => void;
  // The delete confirmation popup lives in the parent (goalsHeader)
  onDelete: (goalId: string) => void | Promise<void>;
}

// "2026-11-27" or "2026-11-27T00:00:00Z" -> local date (avoids the UTC day shift in IST)
const parseLocalDate = (value: string) => {
  const [y, m, d] = String(value).split('T')[0].split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const fmtDate = (value: string, withYear = false) =>
  parseLocalDate(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  });

const fmtHours = (n: number) => `${Math.round(n * 10) / 10}h`;

export default function GoalCard({ goal, onEdit, onDelete }: GoalCardProps) {
  const allGoals = useAppSelector(state => state.goals.items);
  const [showModal, setShowModal] = useState(false);

  // Always read the latest copy from the store so hours update instantly
  const freshGoal = allGoals.find(g => g.goalId === goal.goalId) ?? goal;
  const color = freshGoal.color || '#4a3728';
  const status = getStatus(freshGoal);
  const { label, className } = statusConfig[status];

  const current = freshGoal.currentHours ?? 0;
  const target = freshGoal.targetHours ?? 0;
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const left = Math.max(0, target - current);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('goal', JSON.stringify(freshGoal));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const open = () => setShowModal(true);

  return (
    <>
      <div
        draggable
        onDragStart={handleDragStart}
        onClick={open}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`${freshGoal.title}: ${pct}% complete. Open to log hours`}
        className="group relative flex cursor-pointer flex-col gap-3 rounded-2xl border border-[#e8dfd5] bg-white p-3.5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b7355] focus-visible:ring-offset-2 active:scale-[0.99] sm:p-4"
        style={{ borderLeft: `4px solid ${color}` }}
      >
        {/* Header: avatar, title + chips, actions */}
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
            style={{ backgroundColor: color }}
          >
            {freshGoal.title.substring(0, 2).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold leading-tight text-[#4a3728]">
              {freshGoal.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${className}`}>
                {label}
              </span>
              {freshGoal.category && (
                <span className="rounded-full bg-[#f6ede8] px-2 py-0.5 text-[11px] font-medium text-[#6b5847]">
                  {freshGoal.category}
                </span>
              )}
            </div>
          </div>

          <div className="-mr-1 -mt-1 flex flex-shrink-0 gap-0.5">
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(freshGoal); }}
              aria-label={`Edit ${freshGoal.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6b5847] transition-colors hover:bg-[#f6ede8] hover:text-[#4a3728]"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(freshGoal.goalId); }}
              aria-label={`Delete ${freshGoal.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6b5847] transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Progress */}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <span className="text-sm text-[#4a3728]">
              <span className="font-bold">{fmtHours(current)}</span> of {fmtHours(target)}
              <span className="text-[#6b5847]"> · {fmtHours(left)} left</span>
            </span>
            <span className="text-sm font-bold tabular-nums" style={{ color }}>
              {pct}%
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[#efe6dc]"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: color }}
            />
          </div>
        </div>

        {/* Footer: dates + action hint */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#6b5847]">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <CalendarDays size={13} className="flex-shrink-0" />
            <span className="truncate">
              {fmtDate(freshGoal.startDate)} → {fmtDate(freshGoal.endDate, true)}
            </span>
          </span>
          <span className="inline-flex flex-shrink-0 items-center gap-0.5 font-semibold text-[#4a3728]">
            Log hours
            <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>

      {/* Progress Modal */}
      {showModal && (
        <GoalProgressModal
          goalId={freshGoal.goalId}
          color={color}
          title={freshGoal.title}
          subtitle={freshGoal.category || 'No category'}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}