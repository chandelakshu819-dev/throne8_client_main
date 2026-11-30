"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { months } from "../data";

interface CalendarHeaderProps {
  currentDate: Date;
  view: "month" | "year";
  setView: (view: "month" | "year") => void;
  changeMonth: (increment: number) => void;
  setCurrentDate: (date: Date) => void;
  onAddTask?: () => void;
}

const navBtn =
  "grid h-8 w-8 place-items-center rounded-lg border border-[#e0d8cf] bg-white text-[#4a3728] shadow-sm transition hover:bg-[#4a3728] hover:text-white active:scale-95 sm:h-9 sm:w-9";

export default function CalendarHeader({
  currentDate,
  view,
  setView,
  changeMonth,
  setCurrentDate,
  onAddTask,
}: CalendarHeaderProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {/* Title */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#4a3728] to-[#6b4e3d] text-white shadow-md sm:h-11 sm:w-11">
          <CalendarDays size={20} />
        </div>
        <div className="min-w-0 leading-tight">
          <h1 className="truncate text-lg font-bold text-[#4a3728] sm:text-2xl">
            Calendar &amp; Todos
          </h1>
          <p className="text-xs font-medium text-[#8a7566] sm:text-sm">
            {view === "month"
              ? `${months[currentDate.getMonth()]} ${currentDate.getFullYear()}`
              : "All Years"}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex gap-1 rounded-xl bg-[#f0e4dc] p-1">
          {(["month", "year"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all sm:px-4 sm:py-1.5 sm:text-sm ${
                view === v
                  ? "bg-[#4a3728] text-white shadow-sm"
                  : "text-[#4a3728] hover:bg-white/70"
              }`}
            >
              {v === "month" ? "Month" : "Years"}
            </button>
          ))}
        </div>

        {view === "month" && (
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)} className={navBtn}>
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => setCurrentDate(new Date())}
              className="h-8 rounded-lg border border-[#e0d8cf] bg-white px-3 text-xs font-semibold text-[#4a3728] shadow-sm transition hover:bg-[#4a3728] hover:text-white active:scale-95 sm:h-9 sm:px-4 sm:text-sm"
            >
              Today
            </button>
            <button type="button" aria-label="Next month" onClick={() => changeMonth(1)} className={navBtn}>
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {onAddTask && (
          <button
            type="button"
            onClick={onAddTask}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#4a3728] px-3 text-xs font-semibold text-white shadow-md transition hover:bg-[#6b4e3d] active:scale-95 sm:h-9 sm:px-4 sm:text-sm"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Add Task</span>
          </button>
        )}
      </div>
    </div>
  );
}