import { createSlice } from "@reduxjs/toolkit";
import {
  UserDashboardResponse,
  StudyStatisticsResponse,
  PerformanceAnalyticsResponse,
  GroupResponse,
} from "@/lib/api/studyGroup.service";
import {
  fetchUserDashboardThunk,
  fetchStudyStatisticsThunk,
  fetchPerformanceAnalyticsThunk,
  fetchMyGroupsThunk,
  fetchHeatmapStatisticsThunk,
} from "./dashboard.thunks";

type PeriodKey = "7days" | "30days" | "90days";

interface DashboardState {
  userDashboard: UserDashboardResponse | null;
  statistics: StudyStatisticsResponse | null;
  statisticsByPeriod: Partial<Record<PeriodKey, StudyStatisticsResponse>>;
  heatmapStatistics: StudyStatisticsResponse | null;
  analytics: PerformanceAnalyticsResponse | null;
  myGroups: GroupResponse[];
  loading: boolean;
  statisticsLoading: boolean;
  heatmapLoading: boolean;
  analyticsLoading: boolean;
  myGroupsLoading: boolean;
  error: string | null;
  userDashboardError: string | null;
  statisticsError: string | null;
  heatmapError: string | null;
  analyticsError: string | null;
  myGroupsError: string | null;
}

const initialState: DashboardState = {
  userDashboard: null,
  statistics: null,
  statisticsByPeriod: {},
  heatmapStatistics: null,
  analytics: null,
  myGroups: [],
  loading: false,
  statisticsLoading: false,
  heatmapLoading: false,
  analyticsLoading: false,
  myGroupsLoading: false,
  error: null,
  userDashboardError: null,
  statisticsError: null,
  heatmapError: null,
  analyticsError: null,
  myGroupsError: null,
};

const dashboardSlice = createSlice({
  name: "studyDashboard",
  initialState,
  reducers: {
    clearDashboardError: (state) => {
      state.error = null;
      state.userDashboardError = null;
      state.statisticsError = null;
      state.heatmapError = null;
      state.analyticsError = null;
      state.myGroupsError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserDashboardThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.userDashboardError = null;
      })
      .addCase(fetchUserDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.userDashboard = action.payload;
      })
      .addCase(fetchUserDashboardThunk.rejected, (state, action) => {
        state.loading = false;
        const msg = (action.payload as string) || "Failed to fetch user dashboard.";
        state.error = msg;
        state.userDashboardError = msg;
      });

    builder
      .addCase(fetchStudyStatisticsThunk.pending, (state) => {
        state.statisticsLoading = true;
        state.statisticsError = null;
      })
      .addCase(fetchStudyStatisticsThunk.fulfilled, (state, action) => {
        state.statisticsLoading = false;
        state.statistics = action.payload;
        const period = (action.meta.arg || "7days") as PeriodKey;
        state.statisticsByPeriod[period] = action.payload;
        if (period === "90days") {
          state.heatmapStatistics = action.payload;
        }
      })
      .addCase(fetchStudyStatisticsThunk.rejected, (state, action) => {
        state.statisticsLoading = false;
        const msg = (action.payload as string) || "Failed to fetch study statistics.";
        state.error = msg;
        state.statisticsError = msg;
      });

    builder
      .addCase(fetchHeatmapStatisticsThunk.pending, (state) => {
        state.heatmapLoading = true;
        state.heatmapError = null;
      })
      .addCase(fetchHeatmapStatisticsThunk.fulfilled, (state, action) => {
        state.heatmapLoading = false;
        state.heatmapStatistics = action.payload;
        state.statisticsByPeriod["90days"] = action.payload;
      })
      .addCase(fetchHeatmapStatisticsThunk.rejected, (state, action) => {
        state.heatmapLoading = false;
        state.heatmapError =
          (action.payload as string) || "Failed to fetch study activity.";
      });

    builder
      .addCase(fetchPerformanceAnalyticsThunk.pending, (state) => {
        state.analyticsLoading = true;
        state.analyticsError = null;
      })
      .addCase(fetchPerformanceAnalyticsThunk.fulfilled, (state, action) => {
        state.analyticsLoading = false;
        state.analytics = action.payload;
      })
      .addCase(fetchPerformanceAnalyticsThunk.rejected, (state, action) => {
        state.analyticsLoading = false;
        const msg = (action.payload as string) || "Failed to fetch performance analytics.";
        state.error = msg;
        state.analyticsError = msg;
      });

    builder
      .addCase(fetchMyGroupsThunk.pending, (state) => {
        state.myGroupsLoading = true;
        state.myGroupsError = null;
      })
      .addCase(fetchMyGroupsThunk.fulfilled, (state, action) => {
        state.myGroupsLoading = false;
        state.myGroups = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchMyGroupsThunk.rejected, (state, action) => {
        state.myGroupsLoading = false;
        const msg = (action.payload as string) || "Failed to fetch groups.";
        state.error = msg;
        state.myGroupsError = msg;
      })
      .addMatcher(
        (action) => action.type.startsWith("dashboard/"),
        () => {}
      );
  },
});

export const { clearDashboardError } = dashboardSlice.actions;

export const selectUserDashboard = (state: any) =>
  state?.studyDashboard?.userDashboard ?? null;
export const selectDashboardStats = (state: any) =>
  state?.studyDashboard?.userDashboard?.stats ?? null;
export const selectDashboardUser = (state: any) =>
  state?.studyDashboard?.userDashboard?.user ?? null;
export const selectStudyStatistics = (state: any) =>
  state?.studyDashboard?.statistics ?? null;
export const selectStatisticsByPeriod = (state: any) =>
  state?.studyDashboard?.statisticsByPeriod ?? null;
export const selectStudyStatisticsByPeriod =
  (period: PeriodKey) => (state: any) =>
    state?.studyDashboard?.statisticsByPeriod?.[period] ?? null;
export const selectHeatmapStatistics = (state: any) =>
  state?.studyDashboard?.heatmapStatistics ?? null;
export const selectPerformanceAnalytics = (state: any) =>
  state?.studyDashboard?.analytics ?? null;
export const selectDashboardMyGroups = (state: any) =>
  state?.studyDashboard?.myGroups ?? [];
export const selectDashboardLoading = (state: any) =>
  state?.studyDashboard?.loading ?? false;
export const selectStatisticsLoading = (state: any) =>
  state?.studyDashboard?.statisticsLoading ?? false;
export const selectHeatmapLoading = (state: any) =>
  state?.studyDashboard?.heatmapLoading ?? false;
export const selectAnalyticsLoading = (state: any) =>
  state?.studyDashboard?.analyticsLoading ?? false;
export const selectMyGroupsLoading = (state: any) =>
  state?.studyDashboard?.myGroupsLoading ?? false;
export const selectDashboardErrors = (state: any) => ({
  userDashboard: state?.studyDashboard?.userDashboardError ?? null,
  statistics: state?.studyDashboard?.statisticsError ?? null,
  heatmap: state?.studyDashboard?.heatmapError ?? null,
  analytics: state?.studyDashboard?.analyticsError ?? null,
  myGroups: state?.studyDashboard?.myGroupsError ?? null,
});

export const dashboardReducer = dashboardSlice.reducer;
