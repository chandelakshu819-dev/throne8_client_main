'use client';

import React, { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/core/store/store.hooks';
import {
  addGoalToDay,
  removeGoalFromDay,
  selectWeeklyGoals,
  toDateKey,
  GoalWithUI,
} from '@/hooks/studyGroup/features/goals/goalsSlice';
import { fetchAllGoalsThunk, updateGoalThunk } from '@/hooks/studyGroup/features/goals/goals.thunks';
import { Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import GoalProgressModal from './GoalProgressModal';
import { DAY_SHORT, DayName, DAYS } from '@/features/studyGroup/data';
import { getTodayDayName, getWeekDates } from '@/features/studyGroup/helper';

// "2026-11-27" or "2026-11-27T00:00:00Z" -> local midnight.
// new Date('YYYY-MM-DD') is parsed as UTC and shifts the day in non-UTC zones (e.g. IST).
const parseLocalDate = (value: string) => {
  const [y, m, d] = value.split('T')[0].split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export default function WeeklyTracker() {
  const dispatch = useAppDispatch();
  // Plan is keyed by real date: { "2026-12-05": [{ goalId, ... }] }
  const weeklyGoals = useAppSelector(selectWeeklyGoals);
  const allGoals = useAppSelector(state => state.goals.items);

  const [weekOffset, setWeekOffset] = useState(0);
  const [logModal, setLogModal] = useState<{ day: DayName; goalId: string; goalTitle: string; color: string } | null>(null);
  const [pickerDay, setPickerDay] = useState<DayName | null>(null);

  const weekDates = getWeekDates(weekOffset);
  const todayName = getTodayDayName();
  const [mobileDay, setMobileDay] = useState<DayName>(todayName);

  const changeWeek = (delta: number) => {
    setWeekOffset(w => w + delta);
    setPickerDay(null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.style.background = 'rgba(139,115,85,0.14)';
    e.currentTarget.style.outline = '2px dashed #8b7355';
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.currentTarget.style.background = '';
    e.currentTarget.style.outline = '';
  };

  // Put a goal on a date. If the date is outside the goal's dates, stretch the goal to include it.
  const assignGoalToDay = async (goal: GoalWithUI, date: Date) => {
    // Show the goal on that date straight away; stretch its dates in the background
    dispatch(addGoalToDay({ goal, day: toDateKey(date) }));

    const dateStr = toDateKey(date);
    const dropDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const goalStart = parseLocalDate(goal.startDate);
    const goalEnd = parseLocalDate(goal.endDate);

    if (dropDate < goalStart) {
      await dispatch(updateGoalThunk({ goalId: goal.goalId, data: { startDate: dateStr } }));
      dispatch(fetchAllGoalsThunk());
    } else if (dropDate > goalEnd) {
      await dispatch(updateGoalThunk({ goalId: goal.goalId, data: { endDate: dateStr } }));
      dispatch(fetchAllGoalsThunk());
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>, date: Date) => {
    e.preventDefault();
    e.currentTarget.style.background = '';
    e.currentTarget.style.outline = '';
    try {
      const goal: GoalWithUI = JSON.parse(e.dataTransfer.getData('goal'));
      await assignGoalToDay(goal, date);
    } catch { }
  };

  const handlePick = async (goal: GoalWithUI, date: Date) => {
    setPickerDay(null);
    await assignGoalToDay(goal, date);
  };

  const handleChipClick = (day: DayName, goalId: string, goalTitle: string, color: string) => {
    setLogModal({ day, goalId, goalTitle, color });
  };

  const weekLabel = (() => {
    const start = weekDates[0];
    const end = weekDates[6];
    return `${start.getDate()} ${start.toLocaleString('en', { month: 'short' })} – ${end.getDate()} ${end.toLocaleString('en', { month: 'short' })}, ${end.getFullYear()}`;
  })();

  const goToThisWeek = () => {
    setWeekOffset(0);
    setPickerDay(null);
    setMobileDay(todayName);
  };

  const renderDay = (day: DayName, i: number, single: boolean) => {
    const isToday = weekOffset === 0 && day === todayName;
    const date = weekDates[i];
    const dateKey = toDateKey(date);
    const dayGoals = (weeklyGoals[dateKey] || [])
      .map((g: any) => allGoals.find(a => a.goalId === g.goalId))
      .filter(Boolean) as GoalWithUI[];
    const available = allGoals.filter(g => !dayGoals.some(d => d.goalId === g.goalId));

    return (
      <div
        key={day}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, date)}
        className={`${single ? 'min-h-[200px]' : 'h-[280px]'} flex flex-col rounded-xl border p-3 transition-colors ${
          isToday ? 'border-2 border-[#4a3728] bg-[#faf6f1]' : 'border-[#e0d8cf] bg-white'
        }`}
      >
        {single ? (
          <div className="mb-3 flex items-center justify-between border-b border-[#f0e9e0] pb-2">
            <div className="text-sm font-bold text-[#4a3728]">
              {day}, {date.getDate()} {date.toLocaleString('en', { month: 'short' })}
            </div>
            {isToday && (
              <span className="rounded-full bg-[#4a3728] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                Today
              </span>
            )}
          </div>
        ) : (
        <div className="mb-3 border-b border-[#f0e9e0] pb-2 text-center">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#6b5847]">{DAY_SHORT[i]}</div>
          <div className="text-xl font-bold text-[#4a3728]">{date.getDate()}</div>
          {isToday && (
            <span className="mt-1 inline-block rounded-full bg-[#4a3728] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              Today
            </span>
          )}
        </div>
        )}

        <div className={`flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-0.5 ${single ? 'max-h-64' : ''}`}>
          {dayGoals.map((goal) => {
            const color = typeof goal.color === 'string' && goal.color ? goal.color : '#4a3728';
            return (
              <div
                key={goal.goalId}
                onClick={() => handleChipClick(day, goal.goalId, goal.title, color)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleChipClick(day, goal.goalId, goal.title, color);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`${goal.title}. Open to log hours`}
                className={`group relative flex cursor-pointer items-center gap-2 rounded-lg border border-[#e0d8cf] bg-white px-2 py-2 transition-shadow hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b7355] ${
                  goal.completed ? 'opacity-75' : ''
                }`}
                style={{ borderLeft: `4px solid ${color}` }}
                title="Click to log hours"
              >
                <div
                  className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border-2"
                  style={{ borderColor: color, backgroundColor: goal.completed ? color : 'transparent' }}
                >
                  {goal.completed && <Check size={9} className="text-white" strokeWidth={3} />}
                </div>
                <span
                  className={`flex-1 truncate text-sm font-medium text-[#4a3728] ${goal.completed ? 'line-through' : ''}`}
                >
                  {goal.title}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    dispatch(removeGoalFromDay({ day: dateKey, goalId: goal.goalId }));
                  }}
                  className={`flex flex-shrink-0 items-center justify-center rounded text-[#6b5847] transition-opacity hover:bg-red-50 hover:text-red-600 focus:opacity-100 [@media(hover:none)]:opacity-100 ${
                    single ? 'h-8 w-8' : 'h-5 w-5 opacity-0 group-hover:opacity-100'
                  }`}
                  title="Remove from this day"
                  aria-label={`Remove ${goal.title} from this day`}
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}

          {dayGoals.length === 0 && pickerDay !== day && (
            <p className="py-3 text-center text-xs text-[#6b5847]/70">Nothing planned</p>
          )}
        </div>

        {/* Add a goal to this day */}
        {pickerDay === day ? (
          <div className="mt-2 flex-shrink-0 rounded-lg border border-[#d4c4b5] bg-white p-1 shadow-md">
            <p className="px-2 py-1 text-xs font-semibold text-[#6b5847]">Add which goal?</p>
            <div className="max-h-32 overflow-y-auto">
            {available.length === 0 ? (
              <p className="px-2 py-1.5 text-xs text-[#6b5847]">
                {allGoals.length === 0 ? 'Create a goal first.' : 'All your goals are already on this day.'}
              </p>
            ) : (
              available.map(g => (
                <button
                  key={g.goalId}
                  onClick={() => handlePick(g, date)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-[#4a3728] hover:bg-[#f6ede8]"
                >
                  <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: g.color || '#4a3728' }} />
                  <span className="truncate">{g.title}</span>
                </button>
              ))
            )}
            </div>
            <button
              onClick={() => setPickerDay(null)}
              className="mt-1 w-full rounded-md px-2 py-1 text-xs text-[#6b5847] hover:bg-[#f6ede8]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setPickerDay(day)}
            className="mt-2 flex w-full flex-shrink-0 items-center justify-center gap-1 rounded-lg border border-dashed border-[#d4c4b5] py-2 text-xs font-medium text-[#6b5847] transition-colors hover:border-[#8b7355] hover:bg-[#faf6f1] hover:text-[#4a3728]"
          >
            <Plus size={14} />
            Add goal
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="w-full">
      <div className="rounded-xl border border-[#e0d8cf] bg-white/60 p-3 sm:p-5">

        <h2 className="text-lg font-bold text-[#4a3728]">Weekly plan</h2>
        <p className="mb-4 mt-1 hidden text-sm text-[#6b5847] sm:block">
          Choose which days you will work on each goal. Drag a goal card onto a day, or press{' '}
          <span className="font-semibold">Add goal</span>. Click a goal in a day to log hours.
        </p>
        <p className="mb-3 mt-1 text-sm text-[#6b5847] sm:hidden">
          Pick a day, tap <span className="font-semibold">Add goal</span>, and tap a goal to log hours.
        </p>

        {/* Week navigation */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            onClick={() => changeWeek(-1)}
            aria-label="Previous week"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-[#d4c4b5] bg-white px-3 text-sm font-semibold text-[#4a3728] transition-colors hover:bg-[#f6ede8]"
          >
            <ChevronLeft size={16} /> <span className="hidden sm:inline">Prev week</span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className="text-sm font-bold text-[#4a3728]">{weekLabel}</span>
            {weekOffset !== 0 && (
              <button
                onClick={goToThisWeek}
                className="rounded-full bg-[#f6ede8] px-2.5 py-1 text-xs font-semibold text-[#4a3728] hover:bg-[#efe3d9]"
              >
                This week
              </button>
            )}
          </div>

          <button
            onClick={() => changeWeek(1)}
            aria-label="Next week"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-[#d4c4b5] bg-white px-3 text-sm font-semibold text-[#4a3728] transition-colors hover:bg-[#f6ede8]"
          >
            <span className="hidden sm:inline">Next week</span> <ChevronRight size={16} />
          </button>
        </div>

        {/* Wide screens: 7 columns */}
        <div className="hidden grid-cols-7 gap-2 xl:grid">
          {DAYS.map((day, i) => renderDay(day, i, false))}
        </div>

        {/* Phones and tablets: day picker + the chosen day */}
        <div className="xl:hidden">
          <div className="mb-3 grid grid-cols-7 gap-1">
            {DAYS.map((day, i) => {
              const isToday = weekOffset === 0 && day === todayName;
              const selected = mobileDay === day;
              const count = (weeklyGoals[toDateKey(weekDates[i])] || []).length;
              return (
                <button
                  key={day}
                  onClick={() => setMobileDay(day)}
                  aria-pressed={selected}
                  aria-label={`${day} ${weekDates[i].getDate()}`}
                  className={`flex flex-col items-center rounded-lg py-1.5 transition-colors ${
                    selected
                      ? 'bg-[#4a3728] text-white'
                      : isToday
                        ? 'border border-[#4a3728] bg-white text-[#4a3728]'
                        : 'border border-[#e0d8cf] bg-white text-[#4a3728]'
                  }`}
                >
                  <span className={`text-[10px] font-semibold uppercase ${selected ? 'text-white/80' : 'text-[#6b5847]'}`}>
                    {String(DAY_SHORT[i]).slice(0, 3)}
                  </span>
                  <span className="text-base font-bold leading-tight">{weekDates[i].getDate()}</span>
                  <span
                    className={`mt-0.5 h-1 w-1 rounded-full ${
                      count > 0 ? (selected ? 'bg-white' : 'bg-[#8b7355]') : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <div className="mx-auto max-w-xl">
            {renderDay(mobileDay, DAYS.indexOf(mobileDay), true)}
          </div>
        </div>
      </div>

      {logModal && (
        <GoalProgressModal
          goalId={logModal.goalId}
          color={logModal.color}
          title={logModal.goalTitle}
          subtitle={logModal.day}
          onClose={() => setLogModal(null)}
        />
      )}
    </div>
  );
}