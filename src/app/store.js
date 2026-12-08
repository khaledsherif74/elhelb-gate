import { configureStore, createSlice } from "@reduxjs/toolkit";
import { api } from "./api";
import auth from "./authSlice";

const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
};

export const residentLangChosen = read("lang.resident", null) != null;

const ui = createSlice({
  name: "ui",
  initialState: {
    lang: {
      resident: read("lang.resident", "ar"),
      admin: read("lang.admin", "en"),
    },
    adminBuildingId: Number(read("admin.buildingId", 0)) || null,
  },
  reducers: {
    toggleLang(state, { payload: area }) {
      state.lang[area] = state.lang[area] === "ar" ? "en" : "ar";
    },
    setLang(state, { payload: { area, lang } }) {
      state.lang[area] = lang;
    },
    selectBuilding(state, { payload: id }) {
      state.adminBuildingId = id;
      write("admin.buildingId", String(id));
    },
  },
});

export const { toggleLang, setLang, selectBuilding } = ui.actions;

export const store = configureStore({
  reducer: { ui: ui.reducer, auth, [api.reducerPath]: api.reducer },
  middleware: (gdm) => gdm().concat(api.middleware),
});
