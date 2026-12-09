import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { logout } from "../auth/authSlice.js";
import {
  getStats,
  getTodaySchedule,
  scheduleHearing as scheduleHearingRequest,
} from "../../services/hearingService.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

// Fetch the authenticated user's schedule for today.
export const fetchSchedule = createAsyncThunk(
  "hearings/fetchSchedule",
  async (_, { rejectWithValue }) => {
    try {
      return await getTodaySchedule();
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Unable to load today's schedule."),
      );
    }
  },
);

// Fetch the authenticated user's hearing and pending-case statistics.
export const fetchStats = createAsyncThunk(
  "hearings/fetchStats",
  async (_, { rejectWithValue }) => {
    try {
      return await getStats();
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Unable to load today's statistics."),
      );
    }
  },
);

export const scheduleHearing = createAsyncThunk(
  "hearings/scheduleHearing",
  async (data, { rejectWithValue }) => {
    try {
      return await scheduleHearingRequest(data);
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Unable to schedule the hearing."),
      );
    }
  },
);

const initialState = {
  schedule: [],
  stats: null,
  status: "idle",
  error: null,
  statsStatus: "idle",
  statsError: null,
  schedulingStatus: "idle",
  scheduleError: null,
  scheduledHearing: null,
};

const hearingSlice = createSlice({
  name: "hearings",
  initialState,
  reducers: {
    resetScheduleHearing: (state) => {
      state.schedulingStatus = "idle";
      state.scheduleError = null;
      state.scheduledHearing = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSchedule.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchSchedule.fulfilled, (state, action) => {
        state.schedule = action.payload;
        state.status = "succeeded";
      })
      .addCase(fetchSchedule.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Unable to load today's schedule.";
      })
      .addCase(fetchStats.pending, (state) => {
        state.statsStatus = "loading";
        state.statsError = null;
      })
      .addCase(fetchStats.fulfilled, (state, action) => {
        state.stats = action.payload;
        state.statsStatus = "succeeded";
      })
      .addCase(fetchStats.rejected, (state, action) => {
        state.statsStatus = "failed";
        state.statsError =
          action.payload || "Unable to load today's statistics.";
      })
      .addCase(scheduleHearing.pending, (state) => {
        state.schedulingStatus = "loading";
        state.scheduleError = null;
        state.scheduledHearing = null;
      })
      .addCase(scheduleHearing.fulfilled, (state, action) => {
        state.schedulingStatus = "succeeded";
        state.scheduledHearing = action.payload;
      })
      .addCase(scheduleHearing.rejected, (state, action) => {
        state.schedulingStatus = "failed";
        state.scheduleError =
          action.payload || "Unable to schedule the hearing.";
      })
      .addCase(logout, () => initialState);
  },
});

export const { resetScheduleHearing } = hearingSlice.actions;
export default hearingSlice.reducer;
