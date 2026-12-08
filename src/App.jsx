import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router";
import ResidentLayout from "./areas/resident/ResidentLayout";
import ResidentLogin from "./areas/resident/ResidentLogin";
import AccountPage from "./areas/resident/AccountPage";
import AdminLayout from "./areas/admin/AdminLayout";
import AdminLogin from "./areas/admin/AdminLogin";
import HomePage from "./areas/resident/HomePage";
import OverviewPage from "./areas/admin/OverviewPage";
import DevicesPage from "./areas/admin/DevicesPage";
import BuildingsPage from "./areas/admin/BuildingsPage";
import ResidentsPage from "./areas/admin/ResidentsPage";
import FamilyPage from "./areas/resident/FamilyPage";
import ActivatePage from "./areas/resident/ActivatePage";
import InvitesPage from "./areas/resident/InvitesPage";
import GuestPage from "./areas/resident/GuestPage";
import InvitationsPage from "./areas/admin/InvitationsPage";
import LogsPage from "./areas/admin/LogsPage";
import SettingsPage from "./areas/admin/SettingsPage";
import ProfilePage from "./areas/admin/ProfilePage";
import NotificationsPage from "./components/NotificationsPage";
import RequireAuth from "./components/RequireAuth";
import { refreshSession } from "./app/api";
import {
  setSession,
  clearSession,
  ADMIN_ROLES,
  RESIDENT_ROLES,
} from "./app/authSlice";
import { residentLangChosen, setLang } from "./app/store";
import useBranding from "./components/useBranding";

const router = createBrowserRouter([
  { path: "/login", element: <ResidentLogin /> },
  { path: "/admin/login", element: <AdminLogin /> },
  { path: "/activate", element: <ActivatePage /> },
  { path: "/i/:token", element: <GuestPage /> },
  {
    path: "/",
    element: (
      <RequireAuth roles={RESIDENT_ROLES} loginPath="/login">
        <ResidentLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <HomePage /> },
      { path: "invites", element: <InvitesPage /> },
      { path: "family", element: <FamilyPage /> },
      { path: "account", element: <AccountPage /> },
      { path: "notifications", element: <NotificationsPage /> },
    ],
  },
  {
    path: "/admin",
    element: (
      <RequireAuth roles={ADMIN_ROLES} loginPath="/admin/login">
        <AdminLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "buildings", element: <BuildingsPage /> },
      { path: "residents", element: <ResidentsPage /> },
      { path: "logs", element: <LogsPage /> },
      { path: "invitations", element: <InvitationsPage /> },
      { path: "devices", element: <DevicesPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "notifications", element: <NotificationsPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);

export default function App() {
  const dispatch = useDispatch();
  useEffect(() => {
    refreshSession().then((s) => dispatch(s ? setSession(s) : clearSession()));
  }, [dispatch]);

  const brand = useBranding();
  useEffect(() => {
    document.title = brand.name;
    const css = {
      gold: "--gold",
      emerald: "--emerald",
      emeraldDeep: "--emerald-deep",
    };
    for (const [k, v] of Object.entries(brand.colors || {}))
      if (css[k]) document.documentElement.style.setProperty(css[k], v);
    if (!residentLangChosen)
      dispatch(setLang({ area: "resident", lang: brand.defaultLocale }));
  }, [brand, dispatch]);

  return <RouterProvider router={router} />;
}
