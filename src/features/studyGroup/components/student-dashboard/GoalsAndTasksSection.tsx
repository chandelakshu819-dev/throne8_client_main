"use client";

import React, { memo, useMemo } from "react";
import Link from "next/link";
import {
  Target,
  CheckSquare,
  ArrowRight,
  CalendarClock,
  AlertTriangle,
} from "lucide-react";
import type {
  GoalResponse,
  GoalStatsResponse,
  TaskResponse,
  TaskStatsResponse,
} from "@/lib/api/studyGroup.service";
import {
  SectionCard,
  SectionHeader,
  SectionErrorState,
  SectionEmptyState,
  CardSkeleton,
} from "./DashboardPrimitives";

interface GoalsAndTasksSectionProps {
  goals: GoalResponse[];
  goalStats: GoalStatsResponse | null;
  goalsLoading: boolean;
  goalsError: string | null;
  tasks: TaskResponse[];
  upcomingTasks: TaskResponse[];
  overdueTasks: TaskResponse[];
  todoStats: TaskStatsResponse | null;
  todosLoading: boolean;
  todosError: string | null;
  onRetryGoals?: () => void;
  onRetryTodos?: () => void;
}

const PRIORITY_BADGE: Record<string, string> = {
  urgent: "bg-red-50 text-red-700 border-red-200",
  high: "bg-amber-50 text-amber-800 border-amber-200",
  medium: "bg-[#f6ede8] text-[#6b5847] border-[#e0d8cf]",
  low: "bg-stone-100 text-stone-600 border-stone-200",
};

const GoalsAndTasksSection = memo(function GoalsAndTasksSection({
  goals,
  goalStats,
  goalsLoading,
  goalsError,
  tasks,
  upcomingTasks,
  overdueTasks,
  todoStats,
  todosLoading,
  todosError,
  onRetryGoals,
  onRetryTodos,
}: GoalsAndTasksSectionProps) {
  const activeGoals = useMemo(
    () => goals.filter((g) => !g.completed).slice(0, 3),
    [goals]
  );

  const completedGoalsCount = useMemo(() => {
    if (typeof goalStats?.completedGoals === "number") {
      return goalStats.completedGoals;
    }
    return goals.filter((g) => g.completed).length;
  }, [goalStats, goals]);

  const totalGoalsCount = useMemo(() => {
    if (typeof goalStats?.totalGoals === "number") return goalStats.totalGoals;
    return goals.length;
  }, [goalStats, goals]);

  const goalCompletionRate = useMemo(() => {
    if (typeof goalStats?.completionRate === "number") {
      return Math.round(goalStats.completionRate);
    }
    if (totalGoalsCount === 0) return 0;
    return Math.round((completedGoalsCount / totalGoalsCount) * 100);
  }, [goalStats, totalGoalsCount, completedGoalsCount]);

  const pendingTasksCount = useMemo(() => {
    if (typeof todoStats?.pendingTasks === "number") {
      return todoStats.pendingTasks;
    }
    return tasks.filter((t) => !t.completed).length;
  }, [todoStats, tasks]);

  const completedTasksCount = useMemo(() => {
    if (typeof todoStats?.completedTasks === "number") {
      return todoStats.completedTasks;
    }
    return tasks.filter((t) => t.completed).length;
  }, [todoStats, tasks]);

  const deadlinesList = useMemo(() => {
    const merged = new Map<string, TaskResponse>();
    for (const t of overdueTasks) {
      if (!t.completed && t.taskId) merged.set(t.taskId, t);
    }
    for (const t of upcomingTasks) {
      if (!t.completed && t.taskId && !merged.has(t.taskId)) {
        merged.set(t.taskId, t);
      }
    }
    return Array.from(merged.values())
      .sort((a, b) => {
        const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
        return da - db;
      })
      .slice(0, 4);
  }, [overdueTasks, upcomingTasks]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Goals Overview */}
      <SectionCard className="flex flex-col">
        <SectionHeader
          title="Goals Overview"
          subtitle="Active targets & overall goal progress"
          icon={<Target className="h-4.5 w-4.5" />}
          action={
            <Link
              href="/study/goals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8b6f47] hover:text-[#4a3728] transition-colors"
            >
              Manage Goals
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        {goalsError ? (
          <SectionErrorState message={goalsError} onRetry={onRetryGoals} />
        ) : goalsLoading && goals.length === 0 ? (
          <CardSkeleton rows={3} />
        ) : goals.length === 0 ? (
          <SectionEmptyState
            icon={<Target className="h-5 w-5" />}
            title="No study goals yet"
            description="Create a study goal with target hours and deadlines to track your milestones."
            ctaLabel="Create Goal"
            ctaHref="/study/goals"
          />
        ) : (
          <div className="space-y-4">
            {/* Overall Progress Bar */}
            <div className="rounded-xl border border-[#e0d8cf]/80 bg-[#faf8f5] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#4a3728]">
                  Goal Completion Progress
                </span>
                <span className="font-bold text-[#4a3728]">
                  {goalCompletionRate}% ({completedGoalsCount}/{totalGoalsCount})
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e8dfd3]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8b6f47] to-[#4a3728] transition-all duration-500"
                  style={{ width: `${goalCompletionRate}%` }}
                />
              </div>
            </div>

            {/* Active Goals List */}
            {activeGoals.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#e0d8cf] py-4 text-center text-xs text-[#8b6f47]">
                All goals completed! Set a new goal to keep your momentum going.
              </p>
            ) : (
              <div className="space-y-2.5">
                {activeGoals.map((goal) => {
                  const pct = Math.min(
                    100,
                    Math.max(
                      0,
                      Math.round(
                        goal.progressPercentage ??
                          (goal.targetHours > 0
                            ? (goal.currentHours / goal.targetHours) * 100
                            : 0)
                      )
                    )
                  );
                  return (
                    <div
                      key={goal.goalId}
                      className="rounded-xl border border-[#e0d8cf]/80 bg-white p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#4a3728]">
                          {goal.title}
                        </p>
                        <span
                          className={`flex-shrink-0 text-[11px] font-semibold ${
                            goal.isOverdue ? "text-red-600" : "text-[#8b6f47]"
                          }`}
                        >
                          {goal.isOverdue
                            ? "Overdue"
                            : `${goal.daysRemaining ?? 0}d left`}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#f0e9e0]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#d4a574] to-[#4a3728]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-[#4a3728] tabular-nums">
                          {goal.currentHours.toFixed(1)}/{goal.targetHours}h ({pct}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </SectionCard>

      {/* Tasks & Upcoming Deadlines */}
      <SectionCard className="flex flex-col">
        <SectionHeader
          title="Tasks & Upcoming Deadlines"
          subtitle="Pending tasks, completions & urgent due dates"
          icon={<CheckSquare className="h-4.5 w-4.5" />}
          action={
            <Link
              href="/study/todo"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8b6f47] hover:text-[#4a3728] transition-colors"
            >
              Open Todo
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        {todosError ? (
          <SectionErrorState message={todosError} onRetry={onRetryTodos} />
        ) : todosLoading && tasks.length === 0 && !todoStats ? (
          <CardSkeleton rows={3} />
        ) : (
          <div className="space-y-4">
            {/* Task Counters */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-[#e0d8cf]/80 bg-[#faf8f5] p-3 text-center">
                <p className="text-[11px] text-[#8b6f47]">Pending</p>
                <p className="mt-0.5 text-xl font-bold text-[#4a3728]">
                  {pendingTasksCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#e0d8cf]/80 bg-[#faf8f5] p-3 text-center">
                <p className="text-[11px] text-[#8b6f47]">Completed</p>
                <p className="mt-0.5 text-xl font-bold text-emerald-700">
                  {completedTasksCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#e0d8cf]/80 bg-[#faf8f5] p-3 text-center">
                <p className="text-[11px] text-[#8b6f47]">Overdue</p>
                <p
                  className={`mt-0.5 text-xl font-bold ${
                    (todoStats?.overdueTasks ?? overdueTasks.length) > 0
                      ? "text-red-600"
                      : "text-[#4a3728]"
                  }`}
                >
                  {todoStats?.overdueTasks ?? overdueTasks.length}
                </p>
              </div>
            </div>

            {/* Upcoming Deadlines */}
            {deadlinesList.length === 0 ? (
              <SectionEmptyState
                icon={<CalendarClock className="h-5 w-5" />}
                title="No upcoming deadlines"
                description="You have no pending tasks with upcoming due dates."
                ctaLabel="Add a Task"
                ctaHref="/study/todo"
              />
            ) : (
              <div className="divide-y divide-[#f0e9e0] rounded-xl border border-[#e0d8cf]/80 bg-white px-3.5">
                {deadlinesList.map((task) => {
                  const dueDate = task.deadline
                    ? new Date(task.deadline).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })
                    : "No date";

                  return (
                    <div
                      key={task.taskId}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {task.isOverdue && (
                            <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 text-red-500" />
                          )}
                          <p className="truncate text-sm font-medium text-[#4a3728]">
                            {task.title}
                          </p>
                        </div>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            task.isOverdue ? "text-red-600 font-medium" : "text-[#8b6f47]"
                          }`}
                        >
                          {task.isOverdue ? `Overdue · ${dueDate}` : `Due ${dueDate}`}
                        </p>
                      </div>
                      <span
                        className={`flex-shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          PRIORITY_BADGE[task.priority] ?? PRIORITY_BADGE.medium
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </SectionCard>
    </div>
  );
});

export default GoalsAndTasksSection;
