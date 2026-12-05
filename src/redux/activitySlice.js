import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { activitiesApi } from "../services/api";
import { logout } from "./authSlice";

export const fetchActivities = createAsyncThunk(
  "activities/fetchAll",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await activitiesApi.getAll(params);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  items: [],
  pagination: {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1
  },
  loading: false,
  error: null
};

const activitySlice = createSlice({
  name: "activities",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchActivities.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchActivities.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchActivities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logout, () => initialState);
  }
});

export default activitySlice.reducer;
