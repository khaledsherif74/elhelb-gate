import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import Icon from "../../components/Icon";
import useAdminBuilding from "../../components/useAdminBuilding";
import { useT } from "../../app/i18n";
import { useLive } from "../../app/live";
import { useGetNotificationsQuery } from "../../app/api";
import { selectBuilding } from "../../app/store";
import useBranding from "../../components/useBranding";
import "../../styles/admin.css";

const TABS = [
  { to: "/admin", key: "overview" },
  { to: "/admin/residents", key: "residents" },
  { to: "/admin/logs", key: "logs" },
  { to: "/admin/invitations", key: "invitations" },
  { to: "/admin/devices", key: "devices" },
  { to: "/admin/settings", key: "settings" },
];

export default function AdminLayout() {
  const { t } = useT();
  const brand = useBranding();
  const dispatch = useDispatch();
  const unread = useGetNotificationsQuery().data?.unread ?? 0;
  const user = useSelector((s) => s.auth.user);
  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { buildings, buildingId } = useAdminBuilding();
  const [menuOpen, setMenuOpen] = useState(false);
  useLive();
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="adm">
      <header className={`adm-top${menuOpen ? " menu-open" : ""}`}>
        <button
          type="button"
          className="icon-btn adm-menu-btn"
          aria-label={t("menu")}
          aria-expanded={menuOpen}
          aria-controls="adm-tabs"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Icon name={menuOpen ? "close" : "menu"} size={22} />
        </button>
        <NavLink to="/admin" end className="brand" aria-label={t("overview")}>
          <img className="brand-mark" src={brand.logoUrl} alt="" />
          <div>
            <div className="brand-name">{brand.name}</div>
            <div className="brand-sub">{brand.tagline}</div>
          </div>
        </NavLink>
        <nav id="adm-tabs" className="adm-tabs" aria-label="admin">
          {TABS.map((x) => (
            <NavLink
              key={x.key}
              to={x.to}
              end
              className={({ isActive }) =>
                `adm-tab${isActive ? " active" : ""}`
              }
            >
              {t(x.key)}
            </NavLink>
          ))}
        </nav>
        <div className="adm-actions">
          <select
            className="adm-building"
            aria-label={t("buildings")}
            value={buildingId ?? ""}
            onChange={(e) =>
              e.target.value === "manage"
                ? navigate("/admin/buildings")
                : dispatch(selectBuilding(Number(e.target.value)))
            }
          >
            {!buildings.length && <option value="">{t("noBuildings")}</option>}
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
            <option value="manage">{t("manageBuildings")}</option>
          </select>
          <NavLink
            to="/admin/notifications"
            className={({ isActive }) => `icon-btn${isActive ? " active" : ""}`}
            aria-label={t("notifications")}
          >
            <Icon name="bell" size={20} />
            {unread > 0 && <span className="badge">{unread}</span>}
          </NavLink>
          <NavLink
            to="/admin/profile"
            className={({ isActive }) => `avatar${isActive ? " active" : ""}`}
            title={`${user.name} · ${user.email}`}
            aria-label={t("profileTitle")}
          >
            {initials}
          </NavLink>
        </div>
      </header>
      <main className="adm-main">
        <Outlet />
      </main>
    </div>
  );
}
