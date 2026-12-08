import { useState } from "react";
import { Link } from "react-router";
import { useGetLogsQuery, useGetDevicesQuery } from "../../app/api";
import { useT } from "../../app/i18n";
import useAdminBuilding from "../../components/useAdminBuilding";
import { eventText, fmtTime, SourceBadge } from "../../components/events";

const SOURCES = [
  "APP",
  "ADMIN",
  "BUTTON",
  "MANUAL",
  "INVITE",
  "SENSOR",
  "ALERT",
  "DEVICE",
];
const PAGE = 50;
const MAX = 200;

export default function LogsPage() {
  const { t, lang } = useT();
  const { buildingId, building, isLoading } = useAdminBuilding();
  const [f, setF] = useState({ source: "", deviceId: "", from: "", to: "" });
  const [limit, setLimit] = useState(PAGE);
  const set = (k, v) => {
    setF({ ...f, [k]: v });
    setLimit(PAGE);
  };
  const params = {
    buildingId,
    limit,
    ...(f.source && { source: f.source }),
    ...(f.deviceId && { deviceId: f.deviceId }),
    ...(f.from && { from: new Date(`${f.from}T00:00`).toISOString() }),
    ...(f.to && {
      to: new Date(
        new Date(`${f.to}T00:00`).getTime() + 86400_000,
      ).toISOString(),
    }),
  };
  const { data, isFetching } = useGetLogsQuery(params, { skip: !buildingId });
  const { data: devices = [] } = useGetDevicesQuery(buildingId, {
    skip: !buildingId,
  });

  if (isLoading) return <div className="muted">{t("loading")}</div>;
  if (!building)
    return (
      <div className="card">
        {t("pickBuilding")}{" "}
        <Link className="gold" to="/admin/buildings">
          {t("addFirstBuilding")}
        </Link>
      </div>
    );
  const items = data?.items ?? [];

  return (
    <section className="card">
      <div className="h">
        {t("accessLogs")} · {building.name}
      </div>
      <div
        className="chips"
        role="radiogroup"
        aria-label={t("source")}
        style={{ marginBottom: 12 }}
      >
        {["", ...SOURCES].map((s) => (
          <button
            key={s || "all"}
            role="radio"
            aria-checked={f.source === s}
            className={`chip${f.source === s ? " on" : ""}`}
            onClick={() => set("source", s)}
          >
            {s ? s.charAt(0) + s.slice(1).toLowerCase() : t("all")}
          </button>
        ))}
      </div>
      <div className="log-filters">
        <select
          className="inp"
          aria-label={t("devices")}
          value={f.deviceId}
          onChange={(e) => set("deviceId", e.target.value)}
        >
          <option value="">{t("allDevices")}</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <label>
          {t("from")}
          <input
            className="inp"
            type="date"
            value={f.from}
            onChange={(e) => set("from", e.target.value)}
          />
        </label>
        <label>
          {t("to")}
          <input
            className="inp"
            type="date"
            value={f.to}
            onChange={(e) => set("to", e.target.value)}
          />
        </label>
      </div>
      {items.length ? (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{t("time")}</th>
                <th>{t("event")}</th>
                <th>{t("unit")}</th>
                <th>{t("gate")}</th>
                <th>{t("source")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id}>
                  <td className="muted" style={{ whiteSpace: "nowrap" }}>
                    {fmtTime(e.at, lang)}
                  </td>
                  <td>{eventText(t, e)}</td>
                  <td className="muted">{e.unit || "—"}</td>
                  <td className="muted">{e.device || "—"}</td>
                  <td>
                    <SourceBadge source={e.source} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="muted">{isFetching ? t("loading") : t("noEvents")}</div>
      )}
      <div className="log-foot">
        <span className="muted">{t("showing", { n: items.length })}</span>
        {data?.nextBefore && limit < MAX && (
          <button
            className="btn2"
            disabled={isFetching}
            onClick={() => setLimit(Math.min(limit + PAGE, MAX))}
          >
            {t("loadMore")}
          </button>
        )}
      </div>
    </section>
  );
}
