import { createSlice } from "@reduxjs/toolkit";

const savedApplications = localStorage.getItem("applications");

const initialState = savedApplications
  ? JSON.parse(savedApplications)
  : [
      {
        id: 1,
        company: "Google",
        role: "Software Engineer",
        status: "OA"
      },
      {
        id: 2,
        company: "Microsoft",
        role: "Frontend Developer",
        status: "Interview"
      },
      {
        id: 3,
        company: "TCS",
        role: "Graduate Engineer",
        status: "Applied"
      }
    ];

const applicationSlice = createSlice({
  name: "applications",

  initialState,

  reducers: {
    addApplication: (state, action) => {
      state.push(action.payload);
    },

    deleteApplication: (state, action) => {
      return state.filter(
        (application) => application.id !== action.payload
      );
    },

    editApplication: (state, action) => {
      const index = state.findIndex(
        (application) => application.id === action.payload.id
      );

      if (index !== -1) {
        state[index] = action.payload;
      }
    }
  }
});

export const {
  addApplication,
  deleteApplication,
  editApplication
} = applicationSlice.actions;

export default applicationSlice.reducer;