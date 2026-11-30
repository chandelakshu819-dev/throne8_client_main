'use client';

import { selectTimerStats, selectTodayTotalMinutes } from "@/hooks/studyGroup/features/timer/timerSlice";
import { useAppSelector } from "@/core/store/store.hooks";
import { useState, useEffect } from 'react';
import { Target, Clock, Flame } from 'lucide-react';

export default function TimerStats() {
  const [mounted, setMounted] = useState(false);

  const timerStats = useAppSelector(selectTimerStats);
  const todayMinutes = useAppSelector(selectTodayTotalMinutes);
  const storeSessions = useAppSelector(state => state.timer.completedSessions);
  const streakStore = useAppSelector(state => state.timer.streakCount);

  useEffect(() => {
    setMounted(true);
  }, []);

  const items = [
    { value: mounted ? (timerStats?.sessionsToday ?? storeSessions ?? 0) : 0, label: 'Sessions', Icon: Target, color: 'text-[#6b4e3d]' },
    { value: mounted ? (todayMinutes ?? 0) : 0, label: 'Minutes', Icon: Clock, color: 'text-[#6b4e3d]' },
    { value: mounted ? (streakStore ?? 0) : 0, label: 'Streak', Icon: Flame, color: 'text-orange-500' },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map(({ value, label, Icon, color }) => (
        <div key={label} className="rounded-xl border border-[#ece3da] bg-white px-2 py-2.5 text-center shadow-sm">
          <Icon size={16} className={`mx-auto mb-1 ${color}`} />
          <div className="text-xl font-black leading-tight text-[#4a3728]">{value}</div>
          <div className="text-[10px] font-bold uppercase tracking-wide text-[#4a3728]/60">{label}</div>
        </div>
      ))}
    </div>
  );
}