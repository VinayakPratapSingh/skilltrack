import { configureStore } from "@reduxjs/toolkit";
import activityReducer from "./activitySlice";
import applicationReducer from "./applicationSlice";
import authReducer from "./authSlice";
import interviewReducer from "./interviewSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    applications: applicationReducer,
    interviews: interviewReducer,
    activities: activityReducer
  }
});
