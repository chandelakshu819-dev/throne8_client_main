"use client";

import { useState, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { useAppDispatch } from "@/store/hooks";
import CalendarHeader from "@/features/studyGroup/components/CalendarHeader";
import MonthView from "@/features/studyGroup/components/MonthView";
import SummaryPanel from "@/features/studyGroup/components/SummaryPanel"; // same folder as MonthView

const YearView = dynamic(() => import("@/features/studyGroup/components/YearView"), {
  ssr: false,
  loading: () => <div className="h-full rounded-xl bg-white/70 animate-pulse" />,
});
const TaskDrawer = dynamic(() => import("@/features/studyGroup/components/TaskDrawer"), {
  ssr: false,
});
import {
  fetchAllTasksThunk,
  fetchUpcomingTasksThunk,
  fetchOverdueTasksThunk,
} from "@/hooks/studyGroup/features/todo/todo.thunks";
import { STUDY_PAGE_WRAP } from "@/features/study-group/constants/pageLayout";

export default function CalendarTodo() {
  const dispatch = useAppDispatch();
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [view, setView] = useState<"month" | "year">("month");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDrawer, setShowDrawer] = useState<boolean>(false);

  useEffect(() => {
    dispatch(fetchAllTasksThunk(undefined));
    dispatch(fetchUpcomingTasksThunk(7));
    dispatch(fetchOverdueTasksThunk());
  }, [dispatch]);

  const formatDate = useCallback((date: Date): string => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }, []);

  const changeMonth = useCallback((increment: number): void => {
    setCurrentDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + increment, 1)
    );
  }, []);

  const handleDateClick = useCallback(
    (day: number): void => {
      setSelectedDate(
        new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
      );
      setShowDrawer(true);
    },
    [currentDate]
  );

  const handleAddTask = useCallback((): void => {
    setSelectedDate(new Date());
    setShowDrawer(true);
  }, []);

  const handleYearClick = useCallback((year: number): void => {
    setCurrentDate(new Date(year, 0, 1));
    setView("month");
  }, []);

  return (
    // 65px = top nav height. Adjust if yours differs.
    <div className="h-[calc(100dvh-65px)] overflow-hidden pb-4 pt-2 sm:pt-3">
      <div className={`${STUDY_PAGE_WRAP} flex h-full min-h-0 flex-col gap-3`}>
        <CalendarHeader
          currentDate={currentDate}
          view={view}
          setView={setView}
          changeMonth={changeMonth}
          setCurrentDate={setCurrentDate}
          onAddTask={handleAddTask}
        />

        <div className="min-h-0 flex-1">
          {view === "month" ? (
            <div className="grid h-full min-h-0 grid-rows-1 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
              <MonthView
                currentDate={currentDate}
                onDateClick={handleDateClick}
                selectedDate={selectedDate}
              />
              {/* Right column: stretches to full height */}
              <div className="hidden min-h-0 self-stretch xl:flex xl:flex-col">
                <SummaryPanel />
              </div>
            </div>
          ) : (
            <div className="h-full overflow-y-auto">
              <YearView onYearClick={handleYearClick} />
            </div>
          )}
        </div>

        <TaskDrawer
          selectedDate={selectedDate}
          showDrawer={showDrawer}
          setShowDrawer={setShowDrawer}
          formatDate={formatDate}
          groupId={null}
        />
      </div>
    </div>
  );
}