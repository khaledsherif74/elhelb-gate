import { useState } from "react";
import { Link } from "react-router";
import {
  useGetResidentsQuery,
  useSaveResidentMutation,
  useDeleteResidentMutation,
  useRevokeSessionsMutation,
  useSetAllowedHoursMutation,
  useSetFamilyMaxMutation,
} from "../../app/api";
import { useT } from "../../app/i18n";
import useAdminBuilding from "../../components/useAdminBuilding";

const NEW = { name: "", email: "", unitLabel: "", locale: "ar" };
const STATUS = {
  locked: ["lockedByAdmin", "#4A1E1E", "#F0A0A0"],
  PENDING: ["PENDING", "#4A3A12", "#F0CF82"],
  SUSPENDED: ["SUSPENDED", "#4A1E1E", "#F0A0A0"],
  ACTIVE: ["ACTIVE", "#12402C", "#5BE08F"],
};

export default function ResidentsPage() {
  const { t } = useT();
  const { buildingId, building, isLoading } = useAdminBuilding();
  const { data: units = [] } = useGetResidentsQuery(buildingId, {
    skip: !buildingId,
  });
  const [saveResident, { isLoading: saving }] = useSaveResidentMutation();
  const [deleteResident] = useDeleteResidentMutation();
  const [revoke] = useRevokeSessionsMutation();
  const [setHours] = useSetAllowedHoursMutation();
  const [setFamilyMax] = useSetFamilyMaxMutation();
  const [form, setForm] = useState(NEW);
  const [hours, setHoursForm] = useState(null);
  const [msg, setMsg] = useState({ text: "", error: false });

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

  const run = async (fn, okText = "") => {
    setMsg({ text: "", error: false });
    try {
      const r = await fn();
      setMsg({
        text: typeof okText === "function" ? okText(r) : okText,
        error: false,
      });
      return true;
    } catch (e) {
      setMsg({
        text:
          e.data?.details
            ?.map?.((d) => `${d.path}: ${d.message}`)
            .join(" · ") ||
          e.data?.message ||
          t("generic"),
        error: true,
      });
      return false;
    }
  };

  const addResident = async (e) => {
    e.preventDefault();
    const body = {
      ...form,
      buildingId,
      name: form.name.trim(),
      email: form.email.trim(),
      unitLabel: form.unitLabel.trim(),
    };
    if (await run(() => saveResident(body).unwrap())) setForm(NEW);
  };
  const saveHours = async (e) => {
    e.preventDefault();
    const { id, enabled, from, to } = hours;
    if (await run(() => setHours({ id, enabled, from, to }).unwrap()))
      setHoursForm(null);
  };

  const statusPill = (p) => {
    const [key, bg, fg] = STATUS[p.lockedByAdmin ? "locked" : p.status];
    return (
      <span className="pill" style={{ background: bg, color: fg }}>
        {t(key)}
      </span>
    );
  };

  return (
    <div className="row-wrap">
      <section className="card main-panel">
        <div className="h">
          {t("residentsTitle")} · {building.name}
        </div>
        {units.length ? (
          <div className="tbl-wrap">
            <table className="tbl res-tbl">
              <thead>
                <tr>
                  <th>{t("resident")}</th>
                  <th>{t("unit")}</th>
                  <th>{t("familyLimit")}</th>
                  <th>{t("status")}</th>
                  <th />
                </tr>
              </thead>
              {units.map((u) => {
                const residents = u.people.filter((p) => p.role === "RESIDENT");
                const family = u.people.filter((p) => p.role === "FAMILY");
                const byId = Object.fromEntries(u.people.map((p) => [p.id, p]));
                const rows = [...residents, ...family];
                const span = Math.max(rows.length, 1);
                const unitCells = (
                  <>
                    <td rowSpan={span} className="unit-cell">
                      {u.label}
                    </td>
                    <td rowSpan={span}>
                      <div className="stepper">
                        <button
                          className="btn2"
                          aria-label={t("decrease")}
                          disabled={u.familyMax <= 0}
                          onClick={() =>
                            run(() =>
                              setFamilyMax({
                                id: u.id,
                                familyMax: u.familyMax - 1,
                              }).unwrap(),
                            )
                          }
                        >
                          −
                        </button>
                        <span>
                          <b>{family.length}</b> / {u.familyMax}
                        </span>
                        <button
                          className="btn2"
                          aria-label={t("increase")}
                          disabled={u.familyMax >= 50}
                          onClick={() =>
                            run(() =>
                              setFamilyMax({
                                id: u.id,
                                familyMax: u.familyMax + 1,
                              }).unwrap(),
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                    </td>
                  </>
                );
                return (
                  <tbody key={u.id}>
                    {!rows.length && (
                      <tr>
                        <td className="muted">—</td>
                        {unitCells}
                        <td />
                        <td />
                      </tr>
                    )}
                    {rows.map((p, i) => (
                      <tr
                        key={p.id}
                        className={p.role === "FAMILY" ? "fam-sub" : ""}
                      >
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {p.role === "FAMILY" ? "↳ " : ""}
                            {p.name}
                          </div>
                          <div
                            className="muted mono"
                            dir="ltr"
                            style={{ textAlign: "start" }}
                          >
                            {p.email}
                          </div>
                          {p.role === "FAMILY" && (
                            <div className="muted">
                              {t("familyOf", {
                                rel: p.relation,
                                name: byId[p.parentUserId]?.name ?? "",
                              })}
                            </div>
                          )}
                          {p.allowedHours.enabled && (
                            <div className="gold" style={{ fontSize: 12 }}>
                              {t("hoursShort", p.allowedHours)}
                            </div>
                          )}
                        </td>
                        {i === 0 && unitCells}
                        <td>{statusPill(p)}</td>
                        <td>
                          <div className="actions">
                            <button
                              className="btn2"
                              onClick={() =>
                                run(() =>
                                  saveResident({
                                    id: p.id,
                                    lockedByAdmin: !p.lockedByAdmin,
                                  }).unwrap(),
                                )
                              }
                            >
                              {p.lockedByAdmin ? t("unlock") : t("lock")}
                            </button>
                            <button
                              className="btn2"
                              onClick={() =>
                                setHoursForm({
                                  id: p.id,
                                  name: p.name,
                                  ...p.allowedHours,
                                })
                              }
                            >
                              {t("hours")}
                            </button>
                            <button
                              className="btn2"
                              onClick={() =>
                                run(
                                  () => revoke(p.id).unwrap(),
                                  (r) => t("signedOut", { n: r.revoked }),
                                )
                              }
                            >
                              {t("signOut")}
                            </button>
                            <button
                              className="btn2 danger"
                              onClick={() =>
                                window.confirm(
                                  t(
                                    p.role === "RESIDENT"
                                      ? "confirmDeleteResident"
                                      : "confirmDelete",
                                    { name: p.name },
                                  ),
                                ) && run(() => deleteResident(p.id).unwrap())
                              }
                            >
                              {t("del")}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                );
              })}
            </table>
          </div>
        ) : (
          <div className="muted">{t("noResidents")}</div>
        )}
        <div className={msg.error ? "err-text" : "ok-text"} role="status">
          {msg.text}
        </div>
      </section>

      <section className="card side-panel">
        {hours ? (
          <form className="form" onSubmit={saveHours}>
            <div className="h">{t("hoursFor", { name: hours.name })}</div>
            <label className="check">
              <input
                type="checkbox"
                checked={hours.enabled}
                onChange={(e) =>
                  setHoursForm({ ...hours, enabled: e.target.checked })
                }
              />
              {t("hoursEnabled")}
            </label>
            <div className="two">
              <label>
                {t("from")}
                <input
                  className="inp"
                  type="time"
                  required
                  value={hours.from}
                  onChange={(e) =>
                    setHoursForm({ ...hours, from: e.target.value })
                  }
                />
              </label>
              <label>
                {t("to")}
                <input
                  className="inp"
                  type="time"
                  required
                  value={hours.to}
                  onChange={(e) =>
                    setHoursForm({ ...hours, to: e.target.value })
                  }
                />
              </label>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              {t("hoursHelp")}
            </p>
            <div className="btns">
              <button className="btn">{t("save")}</button>
              <button
                type="button"
                className="btn2"
                onClick={() => setHoursForm(null)}
              >
                {t("cancel")}
              </button>
            </div>
          </form>
        ) : (
          <form className="form" onSubmit={addResident}>
            <div className="h">{t("addResident")}</div>
            <label>
              {t("name")}
              <input
                className="inp"
                required
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              {t("email")}
              <input
                className="inp"
                type="email"
                dir="ltr"
                required
                maxLength={191}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <div className="two">
              <label>
                {t("unitLabel")}
                <input
                  className="inp"
                  required
                  maxLength={60}
                  placeholder="Flat 4"
                  value={form.unitLabel}
                  onChange={(e) =>
                    setForm({ ...form, unitLabel: e.target.value })
                  }
                />
              </label>
              <label>
                {t("language")}
                <select
                  className="inp"
                  value={form.locale}
                  onChange={(e) => setForm({ ...form, locale: e.target.value })}
                >
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>
            <button className="btn" disabled={saving}>
              {saving ? t("loading") : t("addResident")}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
