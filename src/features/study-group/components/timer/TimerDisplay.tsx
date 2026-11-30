'use client';

import { useAppSelector } from '@/core/store/store.hooks';
import { useState, useEffect } from 'react';

interface TimerDisplayProps {
  progress?: number;
}

export default function TimerDisplay({ progress }: TimerDisplayProps) {
  const [mounted, setMounted] = useState(false);

  const minutes = useAppSelector(state => state.timer.minutes);
  const seconds = useAppSelector(state => state.timer.seconds);
  const isBreakMode = useAppSelector(state => state.timer.isBreakMode);
  const activeTab = useAppSelector(state => state.timer.activeTab);
  const customMinutes = useAppSelector(state => state.timer.customMinutes);
  const completedSessions = useAppSelector(state => state.timer.completedSessions);

  useEffect(() => {
    setMounted(true);
  }, []);

  const m = mounted ? minutes || 0 : 25;
  const s = mounted ? seconds || 0 : 0;
  const tab = mounted ? activeTab || 'pomodoro' : 'pomodoro';
  const onBreak = mounted ? isBreakMode : false;

  const totalMinutes = onBreak
    ? (completedSessions % 4 === 0 ? 15 : 5)
    : tab === 'timer'
      ? customMinutes || 15
      : tab === 'pomodoro'
        ? 25
        : 45;
  const total = totalMinutes * 60;
  const computed = progress ?? ((total - (m * 60 + s)) / total) * 100;
  const pct = mounted ? Math.min(100, Math.max(0, Number.isFinite(computed) ? computed : 0)) : 0;

  const label = onBreak
    ? completedSessions % 4 === 0 ? 'Long Break' : 'Short Break'
    : `${tab.charAt(0).toUpperCase() + tab.slice(1)} Session`;

  const R = 88;
const C = 2 * Math.PI * R; // ring circumference

// ...keep everything above `return` as is...

return (
  <div className="relative overflow-hidden rounded-xl border border-[#e0d8cf]/50 bg-gradient-to-br from-[#f6ede8] to-[#efe3d9] px-4 py-4">
    <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#8b6f47]/10 blur-2xl" />
    <div className="absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#6b4e3d]/10 blur-2xl" />

    <div className="relative mx-auto grid h-48 w-48 place-items-center sm:h-52 sm:w-52">
      <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="100" cy="100" r={R} fill="none" stroke="#e0d8cf" strokeWidth="10" opacity="0.7" />
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke={onBreak ? '#5f8f6b' : '#6b4e3d'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - pct / 100)}
          style={{ transition: 'stroke-dashoffset 1s linear' }}
        />
      </svg>

      <div className="relative text-center">
        <div
          role="timer"
          aria-live="off"
          className="text-4xl font-black tabular-nums leading-none tracking-tight text-[#4a3728] sm:text-5xl"
        >
          {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
        </div>
        <div className="mt-2 text-[11px] font-bold uppercase tracking-wider text-[#4a3728]/60">
          {label}
        </div>
      </div>
    </div>
  </div>
);
}