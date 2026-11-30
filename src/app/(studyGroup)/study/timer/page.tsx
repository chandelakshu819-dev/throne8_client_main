"use client";

import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/core/store/store.hooks";
import {
  decrementTime,
  completeSession,
  startBreak,
  resetTimer,
  continueUnfinishedSession,
} from "@/hooks/studyGroup/features/timer/timerSlice";
import {
  getActiveTimerThunk,
  getTodaySessionsThunk,
  getTimerStatsThunk,
  stopTimerThunk,
  resumeTimerThunk,
  cancelTimerThunk,
} from "@/hooks/studyGroup/features/timer/timer.thunks";
import TimerTabs from "@/features/study-group/components/timer/TimerTabs";
import TimerDisplay from "@/features/study-group/components/timer/TimerDisplay";
import TimerControls from "@/features/study-group/components/timer/TimerControls";
import TimerStats from "@/features/study-group/components/timer/TimerStats";
import SubjectInput from "@/features/study-group/components/timer/SubjectInput";
import CustomTimerControls from "@/features/study-group/components/timer/CustomTimerControls";
import StudyProgress from "@/features/study-group/components/timer/StudyProgress";
// import MotivationalQuote from "@/features/study-group/components/timer/MotivationalQuote";

export default function TimerPage() {
  const dispatch = useAppDispatch();

  const activeTab = useAppSelector((s) => s.timer.activeTab);
  const isActive = useAppSelector((s) => s.timer.isActive);
  const minutes = useAppSelector((s) => s.timer.minutes);
  const seconds = useAppSelector((s) => s.timer.seconds);
  const isBreakMode = useAppSelector((s) => s.timer.isBreakMode);
  const completedSessions = useAppSelector((s) => s.timer.completedSessions);
  const activeSession = useAppSelector((s) => s.timer.activeSession);
  const unfinishedSession = useAppSelector((s) => s.timer.unfinishedSession);

  useEffect(() => {
    dispatch(getActiveTimerThunk());
    dispatch(getTodaySessionsThunk());
    dispatch(getTimerStatsThunk({ force: true }));
  }, [dispatch]);

  // Countdown: one tick per second while running
  useEffect(() => {
    if (!isActive) return;
    const id = setInterval(() => dispatch(decrementTime()), 1000);
    return () => clearInterval(id);
  }, [isActive, dispatch]);

  // At 00:00: save the session, then start a break if needed
  const finishing = useRef(false);
  useEffect(() => {
    if (!isActive || minutes !== 0 || seconds !== 0 || finishing.current) return;
    finishing.current = true;

    (async () => {
      try {
        if (isBreakMode) {
          dispatch(resetTimer());
          return;
        }
        dispatch(completeSession());
        if (activeSession) await dispatch(stopTimerThunk(undefined));
        dispatch(getTodaySessionsThunk());
        dispatch(getTimerStatsThunk({ force: true }));

        if (activeTab === "pomodoro") {
          dispatch(startBreak((completedSessions + 1) % 4 === 0 ? "long" : "short"));
        } else {
          dispatch(resetTimer());
        }
      } finally {
        finishing.current = false;
      }
    })();
  }, [isActive, minutes, seconds, isBreakMode, activeSession, activeTab, completedSessions, dispatch]);

  const handleResume = async () => {
    if (!unfinishedSession) return;
    const wasPaused = unfinishedSession.status === "paused";
    dispatch(continueUnfinishedSession());
    if (wasPaused) await dispatch(resumeTimerThunk());
  };

  const handleDiscard = async () => {
    await dispatch(cancelTimerThunk());
    dispatch(resetTimer());
  };

  return (
    // 65px = top nav height. Scrolls only on small screens as a fallback.
    <div className="h-[calc(100dvh-65px)] overflow-y-auto bg-gradient-to-br from-[#faf6f1] via-[#f6ede8] to-[#efe3d9] lg:overflow-hidden">
      <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col gap-3 px-3 py-3 sm:px-5 lg:h-full lg:min-h-0">
        {/* Header */}
        <header className="flex shrink-0 items-baseline justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-[#4a3728] sm:text-2xl">Study Timer</h1>
            <p className="hidden text-xs text-[#6b5847] sm:block">
              Pick a mode, name what you are working on, and press Start.
            </p>
          </div>
        </header>

        {/* Unfinished session banner */}
        {unfinishedSession && (
          <div
            role="alert"
            className="flex shrink-0 flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-xs text-amber-900">
              <span className="font-bold">Unfinished session:</span>{" "}
              {unfinishedSession.subject ? `"${unfinishedSession.subject}" is ` : "a session is "}
              still {unfinishedSession.status}. Resume or discard it to start a new one.
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                onClick={handleResume}
                className="rounded-lg bg-[#4a3728] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3a2a1e]"
              >
                Resume
              </button>
              <button
                onClick={handleDiscard}
                className="rounded-lg border border-[#d4c4b5] bg-white px-3 py-1.5 text-xs font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {/* Main area fills the remaining height */}
        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Left: timer */}
          <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-col gap-3 lg:max-w-none">
            <section className="flex flex-col gap-3 rounded-2xl border border-[#ece3da] bg-white p-3 shadow-[0_8px_32px_-12px_rgba(74,55,40,0.2)] sm:p-4">
              <TimerTabs />
              {activeTab === "timer" && <CustomTimerControls />}
              <TimerDisplay />
              <SubjectInput />
              <TimerControls />
            </section>

            <TimerStats />

            {/* Only shown when the screen is tall enough */}
            {/* <div className="hidden [@media(min-height:860px)]:block">
              <MotivationalQuote />
            </div> */}
          </div>

          {/* Right: progress (desktop only) */}
          <div className="hidden min-h-0 lg:flex lg:flex-col lg:self-start">
  <StudyProgress />
</div>
        </div>
      </div>
    </div>
  );
}