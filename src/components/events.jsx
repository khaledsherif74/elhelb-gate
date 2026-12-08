const OPENED = {
  APP: "evOpenApp",
  ADMIN: "evOpenAdmin",
  BUTTON: "evOpenButton",
  MANUAL: "evOpenManual",
  INVITE: "evOpenInvite",
};
const KIND = {
  GATE_CLOSED: "evClosed",
  LEFT_OPEN: "evLeftOpen",
  OPEN_COMMAND: "evCommand",
  OPEN_DENIED: "evDenied",
  DEVICE_ONLINE: "evOnline",
  DEVICE_OFFLINE: "evOffline",
};

export const eventText = (t, e) => {
  const key =
    e.kind === "GATE_OPENED"
      ? OPENED[e.source] || "evOpened"
      : e.kind === "OPEN_DENIED" && e.meta?.reason === "hours"
        ? "evDeniedHours"
        : KIND[e.kind];
  return t(key || e.kind, {
    who: e.actor || e.guest || t("someone"),
    s: e.meta?.seconds,
    device: e.device || "",
  });
};

export const fmtTime = (iso, lang) => {
  const d = new Date(iso);
  const today = d.toDateString() === new Date().toDateString();
  const opts = today
    ? { hour: "numeric", minute: "2-digit" }
    : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" };
  return d.toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", opts);
};

const SOURCE_COLORS = {
  APP: ["#12402C", "#5BE08F"],
  ADMIN: ["#12402C", "#5BE08F"],
  BUTTON: ["#1E2A4A", "#8FB0FF"],
  MANUAL: ["#4A1E1E", "#F0A0A0"],
  INVITE: ["#4A3A12", "#F0CF82"],
  SENSOR: ["#2A3A32", "#B5CCBE"],
  DEVICE: ["#2A3A32", "#B5CCBE"],
  ALERT: ["#4A2E12", "#FFB070"],
};

export function SourceBadge({ source }) {
  const [bg, fg] = SOURCE_COLORS[source] || SOURCE_COLORS.DEVICE;
  return (
    <span className="pill" style={{ background: bg, color: fg }}>
      {source.charAt(0) + source.slice(1).toLowerCase()}
    </span>
  );
}

export function EventList({ events, t, lang, badges = false }) {
  if (!events.length) return <div className="muted">{t("noEvents")}</div>;
  return (
    <ul className="ev-list">
      {events.map((e) => (
        <li key={e.id} className={badges ? "ev-row ev-row-badge" : "ev-row"}>
          <span>{eventText(t, e)}</span>
          {badges && <SourceBadge source={e.source} />}
          <span className="muted">{fmtTime(e.at, lang)}</span>
        </li>
      ))}
    </ul>
  );
}
