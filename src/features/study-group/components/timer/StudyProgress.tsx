

"use client";

import {
  deleteSessionThunk,
  getAllSessionsThunk,
} from "@/hooks/studyGroup/features/timer/timer.thunks";

import {
  selectTodayTotalMinutes,
  selectTodaySessions,
  selectAllTimerSessions,
  selectAllSessionsLoading,
} from "@/hooks/studyGroup/features/timer/timerSlice";

import { useAppDispatch, useAppSelector } from "@/core/store/store.hooks";
import { TimerSessionResponse } from "@/lib/api/studyGroup.service";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import DeleteEventModal from "@/features/company/modal/DeleteEventModal";

// Change this import path according to your project

const formatMinutes = (seconds?: number | null) =>
  seconds == null ? "0 min" : `${Math.round(seconds / 60)} min`;

const formatDay = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const STATUS_STYLE: Record<string, string> = {
  completed: "bg-green-100 text-green-700",
  active: "bg-blue-100 text-blue-700",
  paused: "bg-yellow-100 text-yellow-700",
};

export default function StudyProgress() {
  const dispatch = useAppDispatch();

  const [activeSession, setActiveSession] =
    useState<TimerSessionResponse | null>(null);

  const [deleteSession, setDeleteSession] =
    useState<TimerSessionResponse | null>(null);

  const [deleting, setDeleting] = useState(false);
  const [mounted, setMounted] = useState(false);

  const totalStudyTime = useAppSelector(selectTodayTotalMinutes) ?? 0;
  const todaySessions = useAppSelector(selectTodaySessions) ?? [];
  const allSessions = useAppSelector(selectAllTimerSessions) ?? [];
  const allSessionsLoading = useAppSelector(selectAllSessionsLoading);

  useEffect(() => {
    setMounted(true);
    dispatch(getAllSessionsThunk({ limit: 10 }));
  }, [dispatch]);

  const subjects = todaySessions.map((s) => ({
    subject: s.subject || "Other",
    time: Math.round((s.duration ?? 0) / 60),
  }));

  // Open delete confirmation
  const openDeleteModal = (session: TimerSessionResponse) => {
    setDeleteSession(session);
  };

  // Cancel delete
  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteSession(null);
  };

  // Confirm delete
  const handleDelete = async () => {
    if (!deleteSession || deleting) return;

    try {
      setDeleting(true);

      const result = await dispatch(
        deleteSessionThunk(deleteSession.sessionId)
      );

      if (deleteSessionThunk.fulfilled.match(result)) {
        await dispatch(getAllSessionsThunk({ limit: 10 }));

        if (activeSession?.sessionId === deleteSession.sessionId) {
          setActiveSession(null);
        }

        setDeleteSession(null);
      }
    } catch (error) {
      console.error("Delete session failed:", error);
    } finally {
      setDeleting(false);
    }
  };

  const row =
    "flex items-center gap-2.5 rounded-lg border border-[#e0d8cf]/50 bg-[#f6ede8]/70 p-2";

  const badge =
    "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[#4a3728] to-[#6b4e3d] text-[10px] font-black text-[#f6ede8]";

  return (
    <aside className="flex h-full min-h-0 w-full flex-col gap-3 rounded-2xl border border-[#ece3da] bg-white p-4 shadow-[0_8px_32px_-12px_rgba(74,55,40,0.2)]">

      {/* Header */}
      <div className="flex shrink-0 items-center justify-between">
        <h2 className="text-base font-black text-[#4a3728]">
          Today's Progress
        </h2>

        <div className="rounded-full bg-[#f6ede8] px-3 py-1 text-sm font-black text-[#4a3728]">
          {totalStudyTime} min
        </div>
      </div>

      {/* Subject breakdown */}
      <div className="shrink-0">
        <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8a7566]">
          Subjects
        </h3>

        {subjects.length === 0 ? (
          <p className="rounded-lg bg-[#faf6f1] py-3 text-center text-xs font-semibold text-[#4a3728]/50">
            No study sessions yet. Start a timer!
          </p>
        ) : (
          <div className="max-h-32 space-y-1.5 overflow-y-auto">
            {subjects.map((s, i) => (
              <div key={i} className={row}>
                <div className={badge}>
                  {s.subject.substring(0, 2).toUpperCase()}
                </div>

                <span className="min-w-0 flex-1 truncate text-xs font-bold text-[#4a3728]">
                  {s.subject}
                </span>

                <span className="text-sm font-black text-[#4a3728]">
                  {s.time}m
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent sessions */}
      <div className="flex min-h-0 flex-1 flex-col">
        <h3 className="mb-1.5 shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#8a7566]">
          Recent sessions
        </h3>

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
          {allSessionsLoading ? (
            <p className="py-4 text-center text-xs font-semibold text-[#4a3728]/50">
              Loading...
            </p>
          ) : allSessions.length === 0 ? (
            <p className="py-4 text-center text-xs font-semibold text-[#4a3728]/50">
              No sessions found.
            </p>
          ) : (
            allSessions.map((session) => (
              <div
                key={session.sessionId}
                onClick={() => setActiveSession(session)}
                className={`${row} group relative cursor-pointer transition hover:shadow-sm`}
              >
                {/* Delete icon */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDeleteModal(session);
                  }}
                  aria-label="Delete session"
                  className="absolute -right-1.5 -top-1.5 z-10 hidden h-5 w-5 place-items-center rounded-full bg-[#4a3728] text-[#f6ede8] transition hover:bg-red-600 group-hover:grid"
                >
                  <X size={11} />
                </button>

                <div className={badge}>
                  {(session.subject || "NA")
                    .substring(0, 2)
                    .toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[#4a3728]">
                    {session.subject || "No subject"}
                  </div>

                  <div className="text-[10px] font-semibold text-[#4a3728]/60">
                    {formatMinutes(session.duration)} ·{" "}
                    {formatDay(session.startTime)}
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                    STATUS_STYLE[session.status] ??
                    "bg-[#e0d8cf]/60 text-[#4a3728]/60"
                  }`}
                >
                  {session.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Session details modal */}
      {mounted &&
        activeSession &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
            onMouseDown={() => setActiveSession(null)}
          >
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[#e0d8cf]/50 bg-white p-5 shadow-2xl"
            >
              <h3 className="text-lg font-black text-[#4a3728]">
                Session details
              </h3>

              <dl className="mt-3 space-y-2 text-sm text-[#4a3728]">
                {[
                  ["Subject", activeSession.subject || "No subject"],
                  ["Status", String(activeSession.status).toUpperCase()],
                  ["Start", formatDay(activeSession.startTime)],
                  ["End", formatDay(activeSession.endTime)],
                  ["Duration", formatMinutes(activeSession.duration)],
                  ["Paused", formatMinutes(activeSession.totalPausedDuration)],
                  ["Goal", activeSession.goal ?? "No goal linked"],
                  ["Notes", activeSession.notes || "—"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="font-bold">{k}</dt>
                    <dd className="break-words text-right">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openDeleteModal(activeSession)}
                  className="rounded-lg bg-red-100/70 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-200"
                >
                  Delete
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSession(null)}
                  className="rounded-lg bg-[#e0d8cf]/60 px-4 py-2 text-xs font-bold text-[#4a3728] hover:bg-[#e0d8cf]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Delete confirmation modal */}
      {mounted && createPortal(
        <DeleteEventModal
          isOpen={!!deleteSession}
          eventTitle={deleteSession?.subject || "Study Session"}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={closeDeleteModal}
        />,
        document.body
      )}

    </aside>
  );
}
