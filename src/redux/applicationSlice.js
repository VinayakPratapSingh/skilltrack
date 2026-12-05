import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { applicationsApi } from "../services/api";
import { logout } from "./authSlice";

export const fetchApplications = createAsyncThunk(
  "applications/fetchAll",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await applicationsApi.getAll(params);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchAnalytics = createAsyncThunk(
  "applications/fetchAnalytics",
  async (_, { rejectWithValue }) => {
    try {
      return await applicationsApi.getAnalytics();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createApplication = createAsyncThunk(
  "applications/create",
  async (payload, { rejectWithValue }) => {
    try {
      return await applicationsApi.create(payload);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateApplication = createAsyncThunk(
  "applications/update",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      return await applicationsApi.update(id, payload);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const removeApplication = createAsyncThunk(
  "applications/remove",
  async (id, { rejectWithValue }) => {
    try {
      await applicationsApi.remove(id);
      return id;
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
    limit: 9,
    totalPages: 1
  },
  summary: {
    totalApplications: 0,
    statusCounts: {
      Applied: 0,
      OA: 0,
      Interview: 0,
      Selected: 0
    }
  },
  analytics: {
    totalApplications: 0,
    statusCounts: {
      Applied: 0,
      OA: 0,
      Interview: 0,
      Selected: 0
    },
    interviewRate: 0,
    successRate: 0,
    monthlyApplications: []
  },
  loading: false,
  analyticsLoading: false,
  submitting: false,
  error: null
};

const applicationSlice = createSlice({
  name: "applications",
  initialState,
  reducers: {
    clearApplicationError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch all (paginated + summary)
      .addCase(fetchApplications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchApplications.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.pagination = action.payload.pagination;
        state.summary = action.payload.summary;
      })
      .addCase(fetchApplications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch analytics
      .addCase(fetchAnalytics.pending, (state) => {
        state.analyticsLoading = true;
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.analyticsLoading = false;
        state.analytics = action.payload;
      })
      .addCase(fetchAnalytics.rejected, (state, action) => {
        state.analyticsLoading = false;
        state.error = action.payload;
      })
      // Create
      .addCase(createApplication.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createApplication.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(createApplication.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })
      // Update
      .addCase(updateApplication.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(updateApplication.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(updateApplication.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })
      // Delete
      .addCase(removeApplication.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(removeApplication.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(removeApplication.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })
      // Clear items on logout
      .addCase(logout, () => initialState);
  }
});

export const { clearApplicationError } = applicationSlice.actions;

export default applicationSlice.reducer;
