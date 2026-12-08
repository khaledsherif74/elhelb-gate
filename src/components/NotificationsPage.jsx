import { Link } from "react-router";
import {
  useGetNotificationsQuery,
  useReadNotificationMutation,
  useReadAllNotificationsMutation,
} from "../app/api";
import { useT } from "../app/i18n";
import { fmtTime } from "./events";

const SEVERITY = {
  INFO: ["#12402C", "#5BE08F"],
  WARNING: ["#4A2E12", "#FFB070"],
  CRITICAL: ["#4A1E1E", "#F0A0A0"],
};

export default function NotificationsPage() {
  const { t, lang, area } = useT();
  const { data, isLoading } = useGetNotificationsQuery();
  const [read] = useReadNotificationMutation();
  const [readAll, { isLoading: clearing }] = useReadAllNotificationsMutation();

  if (isLoading || !data) return <div className="muted">{t("loading")}</div>;

  return (
    <section className="card notif-page">
      <div className="fam-head">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {area === "resident" && (
            <Link className="link-btn" to="/">
              {lang === "ar" ? "→" : "←"} {t("back")}
            </Link>
          )}
          <h1 className="page-title">{t("notifications")}</h1>
          {data.unread > 0 && (
            <span className="pill pill-gold">
              {t("unreadCount", { n: data.unread })}
            </span>
          )}
        </div>
        <button
          className="btn2"
          disabled={!data.unread || clearing}
          onClick={() => readAll()}
        >
          {t("markAllRead")}
        </button>
      </div>
      {data.items.length ? (
        <ul className="notif-list">
          {data.items.map((n) => {
            const [bg, fg] = SEVERITY[n.severity] || SEVERITY.INFO;
            return (
              <li key={n.id}>
                <button
                  className={`notif-row${n.readAt ? "" : " unread"}`}
                  onClick={() => !n.readAt && read(n.id)}
                  aria-label={`${n.title}. ${n.body}`}
                >
                  <span
                    className="dot"
                    style={{
                      background: n.readAt ? "transparent" : "var(--gold)",
                    }}
                  />
                  <span className="notif-text">
                    <b>{n.title}</b>
                    <span className="muted">{n.body}</span>
                  </span>
                  <span className="notif-side">
                    <span
                      className="pill"
                      style={{ background: bg, color: fg }}
                    >
                      {t(`sev${n.severity}`)}
                    </span>
                    <span className="muted">{fmtTime(n.at, lang)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="muted">{t("noNotifications")}</div>
      )}
    </section>
  );
}
