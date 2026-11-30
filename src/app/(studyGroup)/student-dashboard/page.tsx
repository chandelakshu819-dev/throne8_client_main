"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Clock, Target, CheckSquare, Users } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/core/store/store.hooks";
import {
  fetchUserDashboardThunk,
  fetchStudyStatisticsThunk,
  fetchPerformanceAnalyticsThunk,
  fetchMyGroupsThunk,
  fetchHeatmapStatisticsThunk,
} from "@/hooks/studyGroup/features/studentDashboard/dashboard.thunks";
import {
  selectDashboardStats,
  selectStudyStatistics,
  selectStatisticsByPeriod,
  selectHeatmapStatistics,
  selectPerformanceAnalytics,
  selectDashboardMyGroups,
  selectDashboardLoading,
  selectStatisticsLoading,
  selectHeatmapLoading,
  selectMyGroupsLoading,
  selectDashboardErrors,
  selectDashboardUser,
} from "@/hooks/studyGroup/features/studentDashboard/dashboard.Slice";
import {
  getAllSessionsThunk,
  getTimerStatsThunk,
} from "@/hooks/studyGroup/features/timer/timer.thunks";
import {
  selectAllTimerSessions,
  selectAllSessionsLoading,
  selectTimerStats,
  selectTimerApiError,
} from "@/hooks/studyGroup/features/timer/timerSlice";
import {
  fetchAllGoalsThunk,
  fetchGoalStatsThunk,
} from "@/hooks/studyGroup/features/goals/goals.thunks";
import {
  selectAllGoals,
  selectGoalStats,
  selectGoalsLoading,
} from "@/hooks/studyGroup/features/goals/goalsSlice";
import {
  fetchAllTasksThunk,
  fetchStatsThunk,
  fetchUpcomingTasksThunk,
  fetchOverdueTasksThunk,
} from "@/hooks/studyGroup/features/todo/todo.thunks";
import { fetchAttendancePercentageThunk } from "@/hooks/studyGroup/features/groups/group.thunks";
import { selectAttendancePercentage } from "@/hooks/studyGroup/features/groups/groupsSlice";
import ProfileService from "@/lib/api/profile.service";
import type { StatsPeriod } from "@/features/studyGroup/types";
import { STUDY_PAGE_WRAP } from "@/features/study-group/constants/pageLayout";
import BackButton from "@/features/study-group/components/BackButton";
import { formatLocalDateKey } from "@/features/studyGroup/components/student-dashboard/DashboardPrimitives";
import WelcomeHeroSection from "@/features/studyGroup/components/student-dashboard/WelcomeHeroSection";
import PerformanceOverviewSection from "@/features/studyGroup/components/student-dashboard/PerformanceOverviewSection";
import StudyHeatmapSection from "@/features/studyGroup/components/student-dashboard/StudyHeatmapSection";
import RecentSessionsSection from "@/features/studyGroup/components/student-dashboard/RecentSessionsSection";
import MyStudyGroupsSection from "@/features/studyGroup/components/student-dashboard/MyStudyGroupsSection";
import GoalsAndTasksSection from "@/features/studyGroup/components/student-dashboard/GoalsAndTasksSection";
import ProductivityInsightsSection from "@/features/studyGroup/components/student-dashboard/ProductivityInsightsSection";

const StudyAnalyticsSection = dynamic(
  () =>
    import(
      "@/features/studyGroup/components/student-dashboard/StudyAnalyticsSection"
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[380px] w-full animate-pulse rounded-2xl border border-[#e0d8cf]/90 bg-white/80 p-5">
        <div className="h-6 w-40 rounded-lg bg-[#efe8de]" />
        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-[#f3ede4]" />
          ))}
        </div>
        <div className="mt-4 h-56 rounded-xl bg-[#f3ede4]" />
      </div>
    ),
  }
);

export default function StudentDashboard() {
  const dispatch = useAppDispatch();
  const [period, setPeriod] = useState<StatsPeriod>("7days");
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string | null>(null);
  const resolvedPhotoIdRef = useRef<string | null>(null);

  // Dashboard slice
  const user = useAppSelector(selectDashboardUser);
  const stats = useAppSelector(selectDashboardStats);
  const activeStatistics = useAppSelector(selectStudyStatistics);
  const statisticsByPeriod = useAppSelector(selectStatisticsByPeriod);
  const periodStatistics = statisticsByPeriod?.[period] ?? null;
  const heatmapStatistics = useAppSelector(selectHeatmapStatistics);
  const analytics = useAppSelector(selectPerformanceAnalytics);
  const myGroups = useAppSelector(selectDashboardMyGroups);

  const dashboardLoading = useAppSelector(selectDashboardLoading);
  const statisticsLoading = useAppSelector(selectStatisticsLoading);
  const heatmapLoading = useAppSelector(selectHeatmapLoading);
  const myGroupsLoading = useAppSelector(selectMyGroupsLoading);
  const dashboardErrors = useAppSelector(selectDashboardErrors);

  // Timer slice
  const timerSessions = useAppSelector(selectAllTimerSessions);
  const sessionsLoading = useAppSelector(selectAllSessionsLoading);
  const timerStats = useAppSelector(selectTimerStats);
  const timerError = useAppSelector(selectTimerApiError);
  const dailyGoalMinutes = useAppSelector((s: any) => s?.timer?.dailyGoal ?? 120);

  // Goals slice
  const goals = useAppSelector(selectAllGoals);
  const goalStats = useAppSelector(selectGoalStats);
  const goalsLoading = useAppSelector(selectGoalsLoading);
  const goalsError = useAppSelector((s: any) => s?.goals?.error ?? null);

  // Todos slice
  const tasks = useAppSelector((s: any) => s?.todos?.apiTasks ?? []);
  const upcomingTasks = useAppSelector((s: any) => s?.todos?.upcomingTasks ?? []);
  const overdueTasks = useAppSelector((s: any) => s?.todos?.overdueTasks ?? []);
  const todoStats = useAppSelector((s: any) => s?.todos?.stats ?? null);
  const todosLoading = useAppSelector(
    (s: any) => Boolean(s?.todos?.loading?.fetchAll || s?.todos?.loading?.stats)
  );
  const todosError = useAppSelector((s: any) => s?.todos?.error ?? null);

  // Groups attendance
  const attendanceData = useAppSelector(selectAttendancePercentage);

  // Profile / Login fallback for name & avatar
  const profileState = useAppSelector((s: any) => s?.profile);
  const loginUser = useAppSelector((s: any) => s?.login?.user);

  // Initial data fetch (all thunks with freshness guards avoid duplicate network calls)
  useEffect(() => {
    dispatch(fetchUserDashboardThunk());
    dispatch(fetchPerformanceAnalyticsThunk());
    dispatch(fetchMyGroupsThunk());
    dispatch(fetchHeatmapStatisticsThunk());
    dispatch(getAllSessionsThunk({ page: 1, limit: 10 }));
    dispatch(getTimerStatsThunk());
    dispatch(fetchAllGoalsThunk());
    dispatch(fetchGoalStatsThunk());
    dispatch(fetchAllTasksThunk(undefined));
    dispatch(fetchStatsThunk());
    dispatch(fetchUpcomingTasksThunk(7));
    dispatch(fetchOverdueTasksThunk());
    dispatch(fetchAttendancePercentageThunk());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchStudyStatisticsThunk(period));
  }, [period, dispatch]);

  // Resolve avatar URL if backend returned a profilePhotoId
  useEffect(() => {
    const existingUrl =
      profileState?.profilePhotoUrl ||
      profileState?.photoUrl ||
      loginUser?.avatar;
    if (typeof existingUrl === "string" && existingUrl.startsWith("http")) {
      setResolvedAvatarUrl(existingUrl);
      return;
    }

    const avatarVal = user?.avatar;
    if (!avatarVal) {
      setResolvedAvatarUrl(null);
      return;
    }
    if (typeof avatarVal === "string" && avatarVal.startsWith("http")) {
      setResolvedAvatarUrl(avatarVal);
      return;
    }
    if (resolvedPhotoIdRef.current === avatarVal) return;
    resolvedPhotoIdRef.current = avatarVal;

    let cancelled = false;
    ProfileService.getMultipleProfilePhotosByIds([avatarVal])
      .then((res) => {
        if (cancelled) return;
        const url = res?.data?.photos?.[0]?.cloudinarySecureUrl ?? null;
        if (url) setResolvedAvatarUrl(url);
      })
      .catch(() => {
        // Optional avatar — fallback to initials cleanly
      });

    return () => {
      cancelled = true;
    };
  }, [user?.avatar, profileState?.profilePhotoUrl, profileState?.photoUrl, loginUser?.avatar]);

  const studentName = useMemo(() => {
    const first = profileState?.profile?.firstName || loginUser?.firstName;
    const last = profileState?.profile?.lastName || loginUser?.lastName;
    const full = `${first ?? ""} ${last ?? ""}`.trim();
    if (full) return full;
    if (user?.name) return user.name;
    if (loginUser?.username) return loginUser.username;
    const email = user?.email || loginUser?.email;
    if (email) return email.split("@")[0];
    return "Student";
  }, [profileState?.profile, loginUser, user]);

  const studentEmail = user?.email || loginUser?.email || "";

  const dailyTargetHours = useMemo(() => {
    const groupGoals = myGroups
      .map((g: any) => Number(g?.goalHours) || 0)
      .filter((h: number) => h > 0);
    if (groupGoals.length > 0) {
      return Math.max(...groupGoals);
    }
    return dailyGoalMinutes > 0 ? dailyGoalMinutes / 60 : 2;
  }, [myGroups, dailyGoalMinutes]);

  const weeklyTargetHours = dailyTargetHours * 7;

  const weeklyStudyHours = useMemo(() => {
    if (typeof timerStats?.durationThisWeekInHours === "number") {
      return timerStats.durationThisWeekInHours;
    }
    const raw = heatmapStatistics?.statistics ?? [];
    if (raw.length === 0) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekKeys = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      weekKeys.add(formatLocalDateKey(d));
    }
    return raw.reduce((sum: number, item: any) => {
      const key = String(item?.date ?? "").slice(0, 10);
      return weekKeys.has(key) ? sum + (Number(item?.hours) || 0) : sum;
    }, 0);
  }, [timerStats?.durationThisWeekInHours, heatmapStatistics]);

  const displayedStatistics = periodStatistics ?? activeStatistics;

  const attendancePct = useMemo(() => {
    if (!attendanceData) return null;
    if (typeof attendanceData.attendancePercentage === "number") {
      return attendanceData.attendancePercentage;
    }
    if (typeof attendanceData.overallPercentage === "number") {
      return attendanceData.overallPercentage;
    }
    return null;
  }, [attendanceData]);

  // Retry callbacks
  const retryOverview = useCallback(() => {
    dispatch(fetchUserDashboardThunk({ force: true }));
    dispatch(fetchPerformanceAnalyticsThunk({ force: true }));
  }, [dispatch]);

  const retryStatistics = useCallback(() => {
    dispatch(fetchStudyStatisticsThunk(period));
  }, [dispatch, period]);

  const retryHeatmap = useCallback(() => {
    dispatch(fetchHeatmapStatisticsThunk({ force: true }));
  }, [dispatch]);

  const retrySessions = useCallback(() => {
    dispatch(getAllSessionsThunk({ page: 1, limit: 10 }));
  }, [dispatch]);

  const retryGroups = useCallback(() => {
    dispatch(fetchMyGroupsThunk({ force: true }));
  }, [dispatch]);

  const retryGoals = useCallback(() => {
    dispatch(fetchAllGoalsThunk({ force: true }));
    dispatch(fetchGoalStatsThunk({ force: true }));
  }, [dispatch]);

  const retryTodos = useCallback(() => {
    dispatch(fetchAllTasksThunk(undefined));
    dispatch(fetchStatsThunk());
    dispatch(fetchUpcomingTasksThunk(7));
    dispatch(fetchOverdueTasksThunk());
  }, [dispatch]);

  const todayStudyHours = stats?.todayStudyHours ?? 0;
  const totalStudyHours =
    stats?.totalStudyHours ?? analytics?.totalStudyHours ?? null;
  const currentStreak =
    stats?.currentStreak ?? analytics?.currentStreak ?? 0;
  const longestStreak =
    analytics?.longestStreak ?? stats?.longestStreak ?? 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#faf7f2] via-[#f6f0e7] to-[#efe7da] pt-20 pb-10">
      <div className={`${STUDY_PAGE_WRAP} space-y-5`}>
        {/* Top Bar: Back + Quick Module Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackButton />
          <nav
            aria-label="Quick study navigation"
            className="flex flex-wrap items-center gap-2"
          >
            <Link
              href="/study/timer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e0d8cf] bg-white/80 px-3 py-1.5 text-xs font-medium text-[#4a3728] transition-colors hover:bg-white hover:border-[#d4a574]"
            >
              <Clock className="h-3.5 w-3.5 text-[#8b6f47]" />
              Timer
            </Link>
            <Link
              href="/study/goals"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e0d8cf] bg-white/80 px-3 py-1.5 text-xs font-medium text-[#4a3728] transition-colors hover:bg-white hover:border-[#d4a574]"
            >
              <Target className="h-3.5 w-3.5 text-[#8b6f47]" />
              Goals
            </Link>
            <Link
              href="/study/todo"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e0d8cf] bg-white/80 px-3 py-1.5 text-xs font-medium text-[#4a3728] transition-colors hover:bg-white hover:border-[#d4a574]"
            >
              <CheckSquare className="h-3.5 w-3.5 text-[#8b6f47]" />
              Todo
            </Link>
            <Link
              href="/study/my-groups"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e0d8cf] bg-white/80 px-3 py-1.5 text-xs font-medium text-[#4a3728] transition-colors hover:bg-white hover:border-[#d4a574]"
            >
              <Users className="h-3.5 w-3.5 text-[#8b6f47]" />
              My Groups
            </Link>
          </nav>
        </div>

        {/* A. Student Welcome Hero */}
        <WelcomeHeroSection
          studentName={studentName}
          studentEmail={studentEmail}
          avatarUrl={resolvedAvatarUrl}
          globalRank={stats?.globalRank}
          currentStreak={currentStreak}
          todayStudyHours={todayStudyHours}
          dailyTargetHours={dailyTargetHours}
          weeklyStudyHours={weeklyStudyHours}
          weeklyTargetHours={weeklyTargetHours}
          loading={dashboardLoading && !stats}
          statsError={dashboardErrors.userDashboard}
        />

        {/* B. Performance Overview KPIs */}
        <PerformanceOverviewSection
          todayStudyHours={stats ? stats.todayStudyHours : null}
          totalStudyHours={totalStudyHours}
          currentStreak={stats || analytics ? currentStreak : null}
          longestStreak={stats || analytics ? longestStreak : null}
          totalSessions={analytics ? analytics.totalSessions : null}
          studyGroupsCount={
            stats ? stats.activeGroups : myGroups.length > 0 ? myGroups.length : null
          }
          activeGoals={stats ? stats.activeGoals : null}
          completedGoals={analytics ? analytics.totalGoalsAchieved : null}
          completedTasks={analytics ? analytics.totalTasksCompleted : null}
          loading={dashboardLoading}
          userDashboardError={dashboardErrors.userDashboard}
          analyticsError={dashboardErrors.analytics}
          onRetry={retryOverview}
        />

        {/* C & E. Asymmetric Main Analytics + Recent Study Sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8">
            <StudyAnalyticsSection
              period={period}
              onPeriodChange={setPeriod}
              statistics={displayedStatistics}
              loading={statisticsLoading}
              error={dashboardErrors.statistics}
              onRetry={retryStatistics}
            />
          </div>
          <div className="lg:col-span-4">
            <RecentSessionsSection
              sessions={timerSessions}
              myGroups={myGroups}
              loading={sessionsLoading}
              error={timerError}
              onRetry={retrySessions}
            />
          </div>
        </div>

        {/* D. Study Activity Heatmap */}
        <StudyHeatmapSection
          heatmapStatistics={heatmapStatistics}
          loading={heatmapLoading}
          error={dashboardErrors.heatmap}
          onRetry={retryHeatmap}
        />

        {/* H. Productivity Insights */}
        <ProductivityInsightsSection
          heatmapStatistics={heatmapStatistics}
          currentStreak={currentStreak}
          longestStreak={longestStreak}
          loading={heatmapLoading}
          error={dashboardErrors.heatmap}
          onRetry={retryHeatmap}
        />

        {/* G. Goals and Tasks Overview */}
        <GoalsAndTasksSection
          goals={goals}
          goalStats={goalStats}
          goalsLoading={goalsLoading}
          goalsError={goalsError}
          tasks={tasks}
          upcomingTasks={upcomingTasks}
          overdueTasks={overdueTasks}
          todoStats={todoStats}
          todosLoading={todosLoading}
          todosError={todosError}
          onRetryGoals={retryGoals}
          onRetryTodos={retryTodos}
        />

        {/* F. My Study Groups */}
        <MyStudyGroupsSection
          groups={myGroups}
          attendancePercentage={attendancePct}
          todayStudyHours={todayStudyHours}
          loading={myGroupsLoading}
          error={dashboardErrors.myGroups}
          onRetry={retryGroups}
        />
      </div>
    </div>
  );
}
