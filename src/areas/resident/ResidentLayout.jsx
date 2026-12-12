import { NavLink, Outlet, useLocation } from "react-router";
import { useSelector } from "react-redux";
import Icon from "../../components/Icon";
import { useT } from "../../app/i18n";
import { useLive } from "../../app/live";
import { useGetNotificationsQuery } from "../../app/api";
import useBranding from "../../components/useBranding";
import "../../styles/resident.css";

const HOME = { to: "/", key: "home", icon: "home" };
const ACCOUNT = { to: "/account", key: "account", icon: "user" };

const TABS = {
  RESIDENT: [
    HOME,
    { to: "/invites", key: "invitesFamily", icon: "family" },
    { to: "/notifications", key: "notifications", icon: "bell", badge: true },
    ACCOUNT,
  ],
  FAMILY: [HOME, ACCOUNT],
};

export default function ResidentLayout() {
  const { t, lang } = useT();
  const brand = useBranding();
  const { pathname } = useLocation();
  const role = useSelector((s) => s.auth.user?.role);
  const tabs = TABS[role] || TABS.FAMILY;
  const unread =
    useGetNotificationsQuery(undefined, { skip: role !== "RESIDENT" }).data
      ?.unread ?? 0;
  useLive();

  const i = tabs.findIndex((x) => x.to === pathname);
  const pos = ((i + 0.5) * 100) / tabs.length;
  const notchX = i < 0 ? "-200px" : `${lang === "ar" ? 100 - pos : pos}%`;
  const badge = (x) =>
    x.badge && unread > 0 ? <span className="badge">{unread}</span> : null;

  return (
    <div className="res">
      <header className="res-top">
        <div className="brand">
          <img className="brand-mark" src={brand.logoUrl} alt="" />
          <div>
            <div className="brand-name">{brand.name}</div>
            <div className="brand-sub">{brand.tagline}</div>
          </div>
        </div>
        <nav className="res-tabs" aria-label="main">
          {tabs.map((x) => (
            <NavLink
              key={x.key}
              to={x.to}
              end
              className={({ isActive }) =>
                `res-tab${isActive ? " active" : ""}`
              }
            >
              <Icon name={x.icon} size={20} />
              <span>{t(x.key)}</span>
              {badge(x)}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="res-main">
        <Outlet />
      </main>

      <nav className="bnav" aria-label="main" style={{ "--notch-x": notchX }}>
        <div className="bnav-bg" />
        <div className="bnav-row">
          {tabs.map((x) => (
            <NavLink
              key={x.key}
              to={x.to}
              end
              className={({ isActive }) =>
                `bnav-tab${isActive ? " active" : ""}`
              }
              aria-label={t(x.key)}
            >
              <span className="bnav-ic">
                <Icon name={x.icon} />
                {badge(x)}
              </span>
              <span className="bnav-label">{t(x.key)}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
