import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { interviewsApi } from "../services/api";
import { logout } from "./authSlice";

export const fetchInterviews = createAsyncThunk(
  "interviews/fetchAll",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await interviewsApi.getAll(params);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchUpcomingInterviews = createAsyncThunk(
  "interviews/fetchUpcoming",
  async (_, { rejectWithValue }) => {
    try {
      return await interviewsApi.getAll({ upcoming: true });
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createInterview = createAsyncThunk(
  "interviews/create",
  async (payload, { rejectWithValue }) => {
    try {
      return await interviewsApi.create(payload);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateInterview = createAsyncThunk(
  "interviews/update",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      return await interviewsApi.update(id, payload);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const removeInterview = createAsyncThunk(
  "interviews/remove",
  async (id, { rejectWithValue }) => {
    try {
      await interviewsApi.remove(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  items: [],
  upcoming: [],
  loading: false,
  upcomingLoading: false,
  submitting: false,
  error: null
};

const interviewSlice = createSlice({
  name: "interviews",
  initialState,
  reducers: {
    clearInterviewError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInterviews.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInterviews.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchInterviews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchUpcomingInterviews.pending, (state) => {
        state.upcomingLoading = true;
      })
      .addCase(fetchUpcomingInterviews.fulfilled, (state, action) => {
        state.upcomingLoading = false;
        state.upcoming = action.payload;
      })
      .addCase(fetchUpcomingInterviews.rejected, (state) => {
        state.upcomingLoading = false;
      })
      .addCase(createInterview.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createInterview.fulfilled, (state, action) => {
        state.submitting = false;
        state.items.unshift(action.payload);
      })
      .addCase(createInterview.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })
      .addCase(updateInterview.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(updateInterview.fulfilled, (state, action) => {
        state.submitting = false;
        const index = state.items.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateInterview.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })
      .addCase(removeInterview.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(removeInterview.fulfilled, (state, action) => {
        state.submitting = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(removeInterview.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })
      .addCase(logout, () => initialState);
  }
});

export const { clearInterviewError } = interviewSlice.actions;

export default interviewSlice.reducer;
