"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Pause, Play, Square, Timer as TimerIcon } from "lucide-react";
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
  pauseTimerThunk,
  resumeTimerThunk,
  cancelTimerThunk,
} from "@/hooks/studyGroup/features/timer/timer.thunks";

const pad = (n: number) => String(n).padStart(2, "0");

export default function GlobalTimerWidget() {
  const dispatch = useAppDispatch();

  const activeTab = useAppSelector((s) => s.timer.activeTab);
  const isActive = useAppSelector((s) => s.timer.isActive);
  const minutes = useAppSelector((s) => s.timer.minutes);
  const seconds = useAppSelector((s) => s.timer.seconds);
  const isBreakMode = useAppSelector((s) => s.timer.isBreakMode);
  const completedSessions = useAppSelector((s) => s.timer.completedSessions);
  const activeSession = useAppSelector((s) => s.timer.activeSession);
  const unfinishedSession = useAppSelector((s) => s.timer.unfinishedSession);
  const customMinutes = useAppSelector((s) => s.timer.customMinutes);

  useEffect(() => {
    dispatch(getActiveTimerThunk());
  }, [dispatch]);

  // Reload ke baad server ka "active" session apne aap chalu karo
  useEffect(() => {
    if (unfinishedSession?.status === "active" && !isActive) {
      dispatch(continueUnfinishedSession());
    }
  }, [unfinishedSession, isActive, dispatch]);

  // Countdown: poori site par sirf yahi ek jagah
  useEffect(() => {
    if (!isActive) return;
    const id = setInterval(() => dispatch(decrementTime()), 1000);
    return () => clearInterval(id);
  }, [isActive, dispatch]);

  // 00:00 handling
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

  if (!isActive && !activeSession && !unfinishedSession) return null;

  const isPaused = !isActive;

  const handlePause = async () => {
    const res: any = await dispatch(pauseTimerThunk());
    if (res?.meta?.requestStatus === "rejected") dispatch(getActiveTimerThunk());
  };

  const handleResume = async () => {
    if (!activeSession && unfinishedSession) {
      const wasPaused = unfinishedSession.status === "paused";
      dispatch(continueUnfinishedSession());
      if (wasPaused) await dispatch(resumeTimerThunk());
      return;
    }
    const res: any = await dispatch(resumeTimerThunk());
    if (res?.meta?.requestStatus === "rejected") dispatch(getActiveTimerThunk());
  };

  const handleStop = async () => {
    const total =
      (activeTab === "pomodoro" ? 25 : activeTab === "focus" ? 45 : customMinutes || 15) * 60;
    const studied = total - ((minutes || 0) * 60 + (seconds || 0));
    if (activeSession?.status === "paused") await dispatch(resumeTimerThunk());
    if (studied < 30) {
      await dispatch(cancelTimerThunk());
    } else {
      await dispatch(stopTimerThunk(undefined));
      dispatch(getTodaySessionsThunk());
      dispatch(getTimerStatsThunk({ force: true }));
    }
    dispatch(resetTimer());
  };

  const label = isBreakMode
    ? "Break"
    : activeSession?.subject || unfinishedSession?.subject || "Study";

   return (
    <div
      role="status"
      style={{
        position: "fixed",
        top: 14,        // navbar (65px) ke beech me align
        right: 220,     // <-- profile/avatar icons ke left me. Overlap ho to badhao, door ho to ghatao
        zIndex: 2147483647,
      }}
      className="flex h-9 items-center gap-2 rounded-full bg-[#4a3728] pl-3 pr-1.5 text-white shadow-md"
    >
      <Link href="/study/timer" title="Open timer" className="flex items-center gap-1.5">
        <TimerIcon size={14} className={isPaused ? "" : "animate-pulse"} />
        <span className="text-sm font-bold tabular-nums">
          {pad(minutes)}:{pad(seconds)}
        </span>
        <span className="hidden max-w-[70px] truncate text-[10px] uppercase tracking-wide text-white/70 md:inline">
          {isPaused ? "Paused · " : ""}
          {label}
        </span>
      </Link>

      {isActive ? (
        <button onClick={handlePause} aria-label="Pause" className="rounded-full bg-white p-1.5 text-[#4a3728]">
          <Pause size={12} />
        </button>
      ) : (
        <button onClick={handleResume} aria-label="Resume" className="rounded-full bg-white p-1.5 text-[#4a3728]">
          <Play size={12} />
        </button>
      )}
      <button onClick={handleStop} aria-label="Stop" className="rounded-full border border-white/40 p-1.5">
        <Square size={12} />
      </button>
    </div>
  );
}