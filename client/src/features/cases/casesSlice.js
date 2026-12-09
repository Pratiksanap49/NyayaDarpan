import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { logout } from "../auth/authSlice.js";
import {
  createCase as createCaseRequest,
  getCaseJudges,
  getCourtCases,
} from "../../services/caseService.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

export const createCase = createAsyncThunk(
  "cases/createCase",
  async (data, { rejectWithValue }) => {
    try {
      return await createCaseRequest(data);
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Unable to create the case."),
      );
    }
  },
);

export const fetchCaseJudges = createAsyncThunk(
  "cases/fetchCaseJudges",
  async (_, { rejectWithValue }) => {
    try {
      return await getCaseJudges();
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Unable to load judges."),
      );
    }
  },
);

export const fetchCourtCases = createAsyncThunk(
  "cases/fetchCourtCases",
  async (_, { rejectWithValue }) => {
    try {
      return await getCourtCases();
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Unable to load cases."),
      );
    }
  },
);

const initialState = {
  judges: [],
  judgesStatus: "idle",
  judgesError: null,
  courtCases: [],
  courtCasesStatus: "idle",
  courtCasesError: null,
  createStatus: "idle",
  error: null,
  success: null,
};

const casesSlice = createSlice({
  name: "cases",
  initialState,
  reducers: {
    resetCreateCase: (state) => {
      state.createStatus = "idle";
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createCase.pending, (state) => {
        state.createStatus = "loading";
        state.error = null;
        state.success = null;
      })
      .addCase(createCase.fulfilled, (state, action) => {
        state.createStatus = "succeeded";
        state.success = action.payload;
      })
      .addCase(createCase.rejected, (state, action) => {
        state.createStatus = "failed";
        state.error = action.payload || "Unable to create the case.";
      })
      .addCase(fetchCaseJudges.pending, (state) => {
        state.judgesStatus = "loading";
        state.judgesError = null;
      })
      .addCase(fetchCaseJudges.fulfilled, (state, action) => {
        state.judgesStatus = "succeeded";
        state.judges = action.payload;
      })
      .addCase(fetchCaseJudges.rejected, (state, action) => {
        state.judgesStatus = "failed";
        state.judgesError = action.payload || "Unable to load judges.";
      })
      .addCase(fetchCourtCases.pending, (state) => {
        state.courtCasesStatus = "loading";
        state.courtCasesError = null;
      })
      .addCase(fetchCourtCases.fulfilled, (state, action) => {
        state.courtCasesStatus = "succeeded";
        state.courtCases = action.payload;
      })
      .addCase(fetchCourtCases.rejected, (state, action) => {
        state.courtCasesStatus = "failed";
        state.courtCasesError = action.payload || "Unable to load cases.";
      })
      .addCase(logout, () => initialState);
  },
});

export const { resetCreateCase } = casesSlice.actions;
export default casesSlice.reducer;
