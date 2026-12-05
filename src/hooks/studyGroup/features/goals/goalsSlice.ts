// src/hooks/studyGroup/features/goals/goalsSlice.ts
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { GoalResponse } from "@/lib/api/studyGroup.service";
import {
  fetchAllGoalsThunk,
  fetchActiveGoalsThunk,
  createGoalThunk,
  updateGoalThunk,
  deleteGoalThunk,
  markGoalCompleteThunk,
  fetchGoalStatsThunk,
  updateGoalProgressThunk,
  markGoalIncompleteThunk,
} from "./goals.thunks";

// Frontend-only fields ke liye extended type
export interface GoalWithUI extends GoalResponse {
  color: string; // frontend only — user's chosen color (saved per goalId)
}

// Weekly tracker ke liye local type — backend se sync nahi hota
export interface WeeklyGoal {
  goalId: string;
  title: string;
  color: string;
  completed: boolean;
}

// Weekly plan is keyed by real date ("YYYY-MM-DD"), so a goal planned for
// 4 Jul 2026 does not also show on every other Saturday.
export type WeeklyGoals = Record<string, WeeklyGoal[]>;

// Local-date key, e.g. "2026-12-05" (not UTC, so it is correct in IST too)
export const toDateKey = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// Default palette — only used when a goal has no saved color yet
const GOAL_COLORS = [
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#ec4899",
  "#f97316",
  "#ef4444",
  "#14b8a6",
];

// ---- Color persistence (goalId -> color) ----
// Backend does not store color, so we remember the user's choice in the browser.
const COLOR_STORAGE_KEY = "goalColors";

const readColorMap = (): Record<string, string> => {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(COLOR_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
};

const writeColorMap = (map: Record<string, string>) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COLOR_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* storage full or blocked — ignore */
  }
};

const saveGoalColor = (goalId: string, color: string) => {
  const map = readColorMap();
  map[goalId] = color;
  writeColorMap(map);
};

const removeGoalColor = (goalId: string) => {
  const map = readColorMap();
  if (goalId in map) {
    delete map[goalId];
    writeColorMap(map);
  }
};

interface GoalsState {
  items: GoalWithUI[];
  activeGoals: GoalResponse[];
  weeklyGoals: WeeklyGoals;
  stats: any | null;
  loading: boolean;
  createLoading: boolean;
  updateLoading: boolean;
  deleteLoading: string | null; // goalId of item being deleted
  error: string | null;
}

const initialState: GoalsState = {
  items: [],
  activeGoals: [],
  weeklyGoals: {},
  stats: null,
  loading: false,
  createLoading: false,
  updateLoading: false,
  deleteLoading: null,
  error: null,
};

const goalsSlice = createSlice({
  name: "goals",
  initialState,
  reducers: {
    // Weekly tracker — local only. `day` is a date key like "2026-12-05" (see toDateKey)
    addGoalToDay: (
      state,
      action: PayloadAction<{ goal: GoalWithUI; day: string }>
    ) => {
      const key = action.payload.day;
      const list = (state.weeklyGoals[key] ??= []);
      const exists = list.some((g) => g.goalId === action.payload.goal.goalId);
      if (!exists) {
        // Prefer the color stored on the goal in state (payload may be a raw API goal)
        const stateGoal = state.items.find(
          (g) => g.goalId === action.payload.goal.goalId
        );
        list.push({
          goalId: action.payload.goal.goalId,
          title: action.payload.goal.title,
          color: stateGoal?.color ?? action.payload.goal.color,
          completed: false,
        });
      }
    },

    toggleDayGoalCompletion: (
      state,
      action: PayloadAction<{ day: string; goalId: string }>
    ) => {
      const goal = state.weeklyGoals[action.payload.day]?.find(
        (g) => g.goalId === action.payload.goalId
      );
      if (goal) goal.completed = !goal.completed;
    },

    removeGoalFromDay: (
      state,
      action: PayloadAction<{ day: string; goalId: string }>
    ) => {
      const key = action.payload.day;
      if (state.weeklyGoals[key]) {
        state.weeklyGoals[key] = state.weeklyGoals[key].filter(
          (g) => g.goalId !== action.payload.goalId
        );
      }
    },

    clearError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    // Fetch All Goals
    builder
      .addCase(fetchAllGoalsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllGoalsThunk.fulfilled, (state, action) => {
        state.loading = false;
        const colorMap = readColorMap();
        let changed = false;

        state.items = (action.payload.data ?? []).map((goal, index) => {
          // 1) color the user picked (saved)  2) color from backend, if any  3) palette fallback
          let color =
            colorMap[goal.goalId] ??
            (goal as any).color ??
            GOAL_COLORS[index % GOAL_COLORS.length];

          // Remember it so it never changes when the list order changes
          if (colorMap[goal.goalId] !== color) {
            colorMap[goal.goalId] = color;
            changed = true;
          }
          return { ...goal, color };
        });

        if (changed) writeColorMap(colorMap);
      })
      .addCase(fetchAllGoalsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch Active Goals
    builder.addCase(fetchActiveGoalsThunk.fulfilled, (state, action) => {
      state.activeGoals = Array.isArray(action.payload) ? action.payload : [];
    });

    // Create Goal
    builder
      .addCase(createGoalThunk.pending, (state) => {
        state.createLoading = true;
        state.error = null;
      })
      .addCase(createGoalThunk.fulfilled, (state, action) => {
        state.createLoading = false;
        // action.meta.arg is the data sent from CreateGoalModal (includes _color)
        const chosenColor = (action.meta.arg as any)?._color as string | undefined;
        const color =
          chosenColor ?? GOAL_COLORS[state.items.length % GOAL_COLORS.length];

        saveGoalColor(action.payload.goalId, color);

        const newGoal: GoalWithUI = {
          ...action.payload,
          color,
        };
        state.items.push(newGoal);
      })
      .addCase(createGoalThunk.rejected, (state, action) => {
        state.createLoading = false;
        state.error = action.payload as string;
      });

    // Update Goal
    builder
      .addCase(updateGoalThunk.pending, (state) => {
        state.updateLoading = true;
      })
      .addCase(updateGoalThunk.fulfilled, (state, action) => {
        state.updateLoading = false;
        const index = state.items.findIndex(
          (g) => g.goalId === action.payload.goalId
        );
        if (index !== -1) {
          // If the edit form sends a new _color, use it; otherwise keep the current one
          const editedColor = (action.meta.arg as any)?.data?._color as
            | string
            | undefined;
          const color = editedColor ?? state.items[index].color;
          if (editedColor) saveGoalColor(action.payload.goalId, editedColor);

          state.items[index] = {
            ...action.payload,
            color,
          };
        }
        // Weekly goals mein bhi update karo
        Object.keys(state.weeklyGoals).forEach((day) => {
          const dayKey = day as keyof WeeklyGoals;
          state.weeklyGoals[dayKey] = state.weeklyGoals[dayKey].map((g) =>
            g.goalId === action.payload.goalId
              ? { ...g, title: action.payload.title }
              : g
          );
        });
      })
      .addCase(updateGoalThunk.rejected, (state, action) => {
        state.updateLoading = false;
        state.error = action.payload as string;
      });

    // Delete Goal
    builder
      .addCase(deleteGoalThunk.pending, (state, action) => {
        state.deleteLoading = action.meta.arg;
      })
      .addCase(deleteGoalThunk.fulfilled, (state, action) => {
        state.deleteLoading = null;
        state.items = state.items.filter((g) => g.goalId !== action.payload);
        removeGoalColor(action.payload as string);
        // Weekly goals se bhi hatao
        Object.keys(state.weeklyGoals).forEach((day) => {
          const dayKey = day as keyof WeeklyGoals;
          state.weeklyGoals[dayKey] = state.weeklyGoals[dayKey].filter(
            (g) => g.goalId !== action.payload
          );
        });
      })
      .addCase(deleteGoalThunk.rejected, (state, action) => {
        state.deleteLoading = null;
        state.error = action.payload as string;
      });

    // Goal hours progress update
    builder.addCase(updateGoalProgressThunk.fulfilled, (state, action) => {
      const index = state.items.findIndex(
        (g) => g.goalId === action.payload.goalId
      );
      if (index !== -1) {
        state.items[index] = {
          ...state.items[index],
          ...action.payload,
          color: state.items[index].color,
        };
      }
    });

    builder.addCase(markGoalIncompleteThunk.fulfilled, (state, action) => {
      const index = state.items.findIndex(
        (g) => g.goalId === action.payload.goalId
      );
      if (index !== -1) {
        state.items[index] = {
          ...state.items[index],
          ...action.payload,
          color: state.items[index].color,
        };
      }
    });

    // Mark Complete
    builder.addCase(markGoalCompleteThunk.fulfilled, (state, action) => {
      const index = state.items.findIndex(
        (g) => g.goalId === action.payload.goalId
      );
      if (index !== -1) {
        state.items[index] = {
          ...state.items[index],
          ...action.payload,
          color: state.items[index].color,
        };
      }
    });

    // Goal Stats
    builder.addCase(fetchGoalStatsThunk.fulfilled, (state, action) => {
      state.stats = action.payload;
    });
  },
});

export const {
  addGoalToDay,
  toggleDayGoalCompletion,
  removeGoalFromDay,
  clearError,
} = goalsSlice.actions;

// Selectors
export const selectAllGoals = (state: any) => state.goals.items;
export const selectActiveGoals = (state: any) => state.goals.activeGoals;
export const selectGoalsLoading = (state: any) => state.goals.loading;
export const selectCreateLoading = (state: any) => state.goals.createLoading;
export const selectGoalStats = (state: any) => state.goals.stats;
export const selectWeeklyGoals = (state: any) => state.goals.weeklyGoals;

export const goalsReducer = goalsSlice.reducer;

// Backward compat — purane components ke liye
export type Goal = GoalWithUI;