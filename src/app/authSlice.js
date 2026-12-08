import { createSlice } from "@reduxjs/toolkit";

const auth = createSlice({
  name: "auth",
  initialState: { accessToken: null, user: null, ready: false },
  reducers: {
    setSession(state, { payload }) {
      state.accessToken = payload.accessToken;
      state.user = payload.user;
      state.ready = true;
    },
    setUser(state, { payload }) {
      state.user = { ...state.user, ...payload };
    },
    clearSession(state) {
      state.accessToken = null;
      state.user = null;
      state.ready = true;
    },
  },
});

export const { setSession, setUser, clearSession } = auth.actions;
export default auth.reducer;

export const ADMIN_ROLES = ["SUPER_ADMIN", "BUILDING_ADMIN"];
export const RESIDENT_ROLES = ["RESIDENT", "FAMILY"];
