'use client';

import { useAppDispatch, useAppSelector } from '@/core/store/store.hooks';
import { setActiveTab } from '@/hooks/studyGroup/features/timer/timerSlice';
import { useState, useEffect } from 'react';
import { tabs } from '@/features/studyGroup/data';

export default function TimerTabs() {
  const dispatch = useAppDispatch();
  const [mounted, setMounted] = useState(false);
  const storeTab = useAppSelector(state => state.timer.activeTab);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTab = mounted ? storeTab : 'pomodoro';

  return (
    <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl bg-[#f6ede8] p-1">
      {tabs.map(tab => {
        const selected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={selected}
            onClick={() => mounted && dispatch(setActiveTab(tab.id))}
            className={`rounded-lg py-1.5 text-xs font-bold transition sm:text-sm ${
              selected
                ? 'bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] text-white shadow-sm'
                : 'text-[#4a3728] hover:bg-white/70'
            }`}
          >
            {tab.name}
          </button>
        );
      })}
    </div>
  );
}