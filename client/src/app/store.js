import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice.js";
import hearingReducer from "../features/hearings/hearingSlice.js";
import rojnamaReducer from "../features/rojnama/rojnamaSlice.js";
import casesReducer from "../features/cases/casesSlice.js";

const store = configureStore({
  reducer: {
    auth: authReducer,
    hearings: hearingReducer,
    rojnama: rojnamaReducer,
    cases: casesReducer,
  },
});

export default store;
