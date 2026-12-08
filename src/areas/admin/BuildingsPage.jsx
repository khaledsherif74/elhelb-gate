import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  useGetBuildingsQuery,
  useSaveBuildingMutation,
  useDeleteBuildingMutation,
} from "../../app/api";
import { selectBuilding } from "../../app/store";
import { useT } from "../../app/i18n";
import AdminsSection from "./AdminsSection";

const EMPTY = { name: "", address: "", timezone: "Africa/Cairo" };

export default function BuildingsPage() {
  const { t } = useT();
  const dispatch = useDispatch();
  const isSuper = useSelector((s) => s.auth.user.role === "SUPER_ADMIN");
  const { data: buildings = [], isLoading } = useGetBuildingsQuery();
  const [saveBuilding, { isLoading: saving }] = useSaveBuildingMutation();
  const [deleteBuilding] = useDeleteBuildingMutation();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const run = async (fn) => {
    setError("");
    try {
      return await fn();
    } catch (e) {
      setError(
        e.data?.details?.map((d) => `${d.path}: ${d.message}`).join(" · ") ||
          e.data?.message ||
          t("generic"),
      );
      return null;
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const saved = await run(() =>
      saveBuilding({ ...form, address: form.address || null }).unwrap(),
    );
    if (!saved) return;
    if (!form.id) dispatch(selectBuilding(saved.id));
    setForm(EMPTY);
  };

  return (
    <>
      <div className="row-wrap">
        <section className="card main-panel">
          <div className="h">{t("buildings").toUpperCase()}</div>
          {isLoading ? (
            <div className="muted">{t("loading")}</div>
          ) : buildings.length ? (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{t("name")}</th>
                    <th>{t("address")}</th>
                    <th>{t("timezone")}</th>
                    <th>{t("status")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {buildings.map((b) => (
                    <tr key={b.id}>
                      <td>{b.name}</td>
                      <td className="muted">{b.address || "—"}</td>
                      <td className="muted">{b.timezone}</td>
                      <td>{t(b.status)}</td>
                      <td>
                        {isSuper && (
                          <div className="actions">
                            <button
                              className="btn2"
                              onClick={() =>
                                setForm({
                                  id: b.id,
                                  name: b.name,
                                  address: b.address || "",
                                  timezone: b.timezone,
                                })
                              }
                            >
                              {t("edit")}
                            </button>
                            <button
                              className="btn2"
                              onClick={() =>
                                run(() =>
                                  saveBuilding({
                                    id: b.id,
                                    status:
                                      b.status === "ACTIVE"
                                        ? "SUSPENDED"
                                        : "ACTIVE",
                                  }).unwrap(),
                                )
                              }
                            >
                              {b.status === "ACTIVE"
                                ? t("suspend")
                                : t("activate")}
                            </button>
                            <button
                              className="btn2 danger"
                              onClick={() =>
                                window.confirm(
                                  t("confirmDelete", { name: b.name }),
                                ) && run(() => deleteBuilding(b.id).unwrap())
                              }
                            >
                              {t("del")}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="muted">{t("noBuildings")}</div>
          )}
          {!isSuper && (
            <div className="err-text" role="alert">
              {error}
            </div>
          )}
        </section>

        {isSuper && (
          <section className="card side-panel">
            <div className="h">
              {form.id ? t("editBuilding") : t("addBuilding")}
            </div>
            <form className="form" onSubmit={submit}>
              <label>
                {t("name")}
                <input
                  className="inp"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={set("name")}
                />
              </label>
              <label>
                {t("address")}
                <input
                  className="inp"
                  maxLength={255}
                  value={form.address}
                  onChange={set("address")}
                />
              </label>
              <label>
                {t("timezone")}
                <input
                  className="inp"
                  dir="ltr"
                  required
                  maxLength={64}
                  value={form.timezone}
                  onChange={set("timezone")}
                />
              </label>
              <div className="err-text" role="alert">
                {error}
              </div>
              <div className="btns">
                <button className="btn" disabled={saving}>
                  {t("save")}
                </button>
                {form.id && (
                  <button
                    type="button"
                    className="btn2"
                    onClick={() => setForm(EMPTY)}
                  >
                    {t("cancel")}
                  </button>
                )}
              </div>
            </form>
          </section>
        )}
      </div>
      {isSuper && <AdminsSection buildings={buildings} />}
    </>
  );
}
