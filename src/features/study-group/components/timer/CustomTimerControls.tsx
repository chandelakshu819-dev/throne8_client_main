'use client';

import { useAppDispatch, useAppSelector } from '@/core/store/store.hooks';
import { setCustomMinutes } from '@/hooks/studyGroup/features/timer/timerSlice';
import { Minus, Plus } from 'lucide-react';

export default function CustomTimerControls() {
  const dispatch = useAppDispatch();
  
  // Separate selectors: each returns a primitive, so no infinite re-render
  const customMinutes = useAppSelector(state => state.timer.customMinutes) ?? 15;
  const isActive = useAppSelector(state => state.timer.isActive);

  const change = (increment: number) => {
    const next = Math.min(180, Math.max(0, customMinutes + increment));
    if (next !== customMinutes) dispatch(setCustomMinutes(next));
  };

  const btn =
    'grid h-10 w-10 place-items-center rounded-xl border border-[#d4c4b5] bg-white text-[#4a3728] shadow-sm transition hover:bg-[#f6ede8] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50';

  const quickBtn =
    'rounded-lg border border-[#d4c4b5] bg-white px-2.5 py-1.5 text-xs font-bold text-[#4a3728] transition hover:bg-[#f6ede8] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div>
      <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-[#6b5847]">
        Set duration (minutes)
      </p>
      <div className="flex items-center justify-center gap-3">
        <button type="button" aria-label="Decrease by 5 minutes" onClick={() => change(-5)} disabled={isActive} className={quickBtn}>
          -5
        </button>

        <button type="button" aria-label="Decrease by 1 minute" onClick={() => change(-1)} disabled={isActive} className={btn}>
          <Minus size={18} />
        </button>

        <div className="min-w-24 rounded-xl bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] px-5 py-2.5 text-center text-[#f6ede8]">
          <div className="text-3xl font-black leading-none">{customMinutes}</div>
          <div className="mt-1 text-xs font-bold opacity-80">minutes</div>
        </div>

        <button type="button" aria-label="Increase by 1 minute" onClick={() => change(1)} disabled={isActive} className={btn}>
          <Plus size={18} />
        </button>

        <button type="button" aria-label="Increase by 5 minutes" onClick={() => change(5)} disabled={isActive} className={quickBtn}>
          +5
        </button>
      </div>
    </div>
  );
}