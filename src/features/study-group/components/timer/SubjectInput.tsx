'use client';

import { useAppDispatch, useAppSelector } from '@/core/store/store.hooks';
import { setSubject, setSelectedGoalId } from '@/hooks/studyGroup/features/timer/timerSlice';
import { useState, useEffect } from 'react';
import { fetchActiveGoalsThunk } from '@/hooks/studyGroup/features/goals/goals.thunks';
import { selectActiveGoals } from '@/hooks/studyGroup/features/goals/goalsSlice';

const field =
  'w-full rounded-lg border border-[#e0d8cf]/60 bg-white px-3 py-2 text-sm font-semibold text-[#4a3728] placeholder:text-[#4a3728]/30 focus:outline-none focus:ring-2 focus:ring-[#6b4e3d]/30 disabled:cursor-not-allowed disabled:opacity-60';

export default function SubjectInput() {
  const dispatch = useAppDispatch();
  const [mounted, setMounted] = useState(false);

  const subject = useAppSelector(state => state.timer.subject);
  const selectedGoalId = useAppSelector(state => state.timer.selectedGoalId);
  const isActive = useAppSelector(state => state.timer.isActive);
  const isBreakMode = useAppSelector(state => state.timer.isBreakMode);
  const completedSessions = useAppSelector(state => state.timer.completedSessions);
  const activeGoals = (useAppSelector(selectActiveGoals) ?? []) as any[];

  useEffect(() => {
    dispatch(fetchActiveGoalsThunk());
    setMounted(true);
  }, [dispatch]);

  const showBreak = mounted && isBreakMode;

  if (showBreak) {
    return (
      <div className="rounded-xl bg-[#f6ede8] px-3 py-3 text-center text-sm font-semibold text-[#4a3728]">
        {completedSessions % 4 === 0 ? 'Take a long break! 🎉' : 'Take a short break! ☕'}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input
        type="text"
        aria-label="Subject"
        value={mounted ? subject || '' : ''}
        onChange={e => dispatch(setSubject(e.target.value))}
        placeholder="What are you working on?"
        disabled={!mounted || isActive}
        className={`${field} sm:flex-1`}
      />
      <select
        aria-label="Linked goal"
        value={mounted ? selectedGoalId || '' : ''}
        onChange={e => dispatch(setSelectedGoalId(e.target.value || null))}
        disabled={!mounted || isActive}
        className={`${field} sm:w-48`}
      >
        <option value="">No goal linked</option>
        {activeGoals.map(goal => (
          <option key={goal.goalId} value={goal.goalId}>
            {goal.title} ({goal.progressPercentage}%)
          </option>
        ))}
      </select>
    </div>
  );
}