import { NavLink, Outlet, useLocation } from "react-router";
import Icon from "../../components/Icon";
import { useT } from "../../app/i18n";
import { useLive } from "../../app/live";
import { useGetNotificationsQuery } from "../../app/api";
import useBranding from "../../components/useBranding";
import "../../styles/resident.css";

const TABS = [
  { to: "/", key: "home", icon: "home" },
  { to: "/invites", key: "invites", icon: "mail" },
  { to: "/family", key: "family", icon: "family" },
  { to: "/account", key: "account", icon: "user" },
];

export default function ResidentLayout() {
  const { t, lang } = useT();
  const brand = useBranding();
  const { pathname } = useLocation();
  const unread = useGetNotificationsQuery().data?.unread ?? 0;
  useLive();

  const i = TABS.findIndex((x) => x.to === pathname);
  const pos = i * 25 + 12.5;
  const notchX = i < 0 ? "-200px" : `${lang === "ar" ? 100 - pos : pos}%`;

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
          {TABS.map((x) => (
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
            </NavLink>
          ))}
        </nav>
        <div className="res-actions">
          <NavLink
            to="/notifications"
            className={({ isActive }) => `icon-btn${isActive ? " active" : ""}`}
            aria-label={t("notifications")}
          >
            <Icon name="bell" size={22} />
            {unread > 0 && <span className="badge">{unread}</span>}
          </NavLink>
        </div>
      </header>

      <main className="res-main">
        <Outlet />
      </main>

      <nav className="bnav" aria-label="main" style={{ "--notch-x": notchX }}>
        <div className="bnav-bg" />
        <div className="bnav-row">
          {TABS.map((x) => (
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
              </span>
              <span className="bnav-label">{t(x.key)}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
