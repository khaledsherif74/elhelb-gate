import { useState } from "react";
import {
  useGetAdminsQuery,
  useSaveAdminMutation,
  useDeleteAdminMutation,
} from "../../app/api";
import { useT } from "../../app/i18n";

const EMPTY = { name: "", email: "", buildingId: "", password: "" };

export default function AdminsSection({ buildings }) {
  const { t } = useT();
  const { data: admins = [], isLoading } = useGetAdminsQuery();
  const [saveAdmin, { isLoading: saving }] = useSaveAdminMutation();
  const [deleteAdmin] = useDeleteAdminMutation();
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState({ text: "", error: false });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const bName = (id) => buildings.find((b) => b.id === id)?.name || "—";

  const run = async (fn, ok = "") => {
    setMsg({ text: "", error: false });
    try {
      await fn();
      setMsg({ text: ok, error: false });
      return true;
    } catch (e) {
      setMsg({
        text:
          e.data?.details?.map((d) => `${d.path}: ${d.message}`).join(" · ") ||
          e.data?.message ||
          t("generic"),
        error: true,
      });
      return false;
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const body = {
      id: form.id,
      name: form.name.trim(),
      buildingId: Number(form.buildingId),
      ...(!form.id && { email: form.email.trim() }),
      ...(form.password && { password: form.password }),
    };
    if (await run(() => saveAdmin(body).unwrap(), t("saved"))) setForm(EMPTY);
  };

  return (
    <div className="row-wrap" style={{ marginTop: 20 }}>
      <section className="card main-panel">
        <div className="h">{t("buildingAdmins").toUpperCase()}</div>
        <p className="muted">{t("buildingAdminsHelp")}</p>
        {isLoading ? (
          <div className="muted">{t("loading")}</div>
        ) : admins.length ? (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("name")}</th>
                  <th>{t("email")}</th>
                  <th>{t("building")}</th>
                  <th>{t("status")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {admins.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td className="muted" dir="ltr">
                      {a.email}
                    </td>
                    <td>{bName(a.buildingId)}</td>
                    <td>{t(a.status)}</td>
                    <td>
                      <div className="actions">
                        <button
                          className="btn2"
                          onClick={() =>
                            setForm({
                              id: a.id,
                              name: a.name,
                              email: a.email,
                              buildingId: String(a.buildingId ?? ""),
                              password: "",
                            })
                          }
                        >
                          {t("edit")}
                        </button>
                        <button
                          className="btn2"
                          onClick={() =>
                            run(() =>
                              saveAdmin({
                                id: a.id,
                                status:
                                  a.status === "ACTIVE"
                                    ? "SUSPENDED"
                                    : "ACTIVE",
                              }).unwrap(),
                            )
                          }
                        >
                          {a.status === "ACTIVE" ? t("suspend") : t("activate")}
                        </button>
                        <button
                          className="btn2 danger"
                          onClick={() =>
                            window.confirm(
                              t("confirmDelete", { name: a.name }),
                            ) && run(() => deleteAdmin(a.id).unwrap())
                          }
                        >
                          {t("del")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="muted">{t("noAdmins")}</div>
        )}
      </section>

      <section className="card side-panel">
        <div className="h">{form.id ? t("editAdmin") : t("addAdmin")}</div>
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
            {t("email")}
            <input
              className="inp"
              type="email"
              dir="ltr"
              required
              maxLength={191}
              disabled={Boolean(form.id)}
              value={form.email}
              onChange={set("email")}
            />
          </label>
          <label>
            {t("building")}
            <select
              className="inp"
              required
              value={form.buildingId}
              onChange={set("buildingId")}
            >
              <option value="" disabled>
                —
              </option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {form.id ? t("newPasswordOptional") : t("initialPassword")}
            <input
              className="inp"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              required={!form.id}
              minLength={8}
              maxLength={128}
              value={form.password}
              onChange={set("password")}
            />
          </label>
          <div className="muted">{t("adminPasswordHint")}</div>
          <div className={msg.error ? "err-text" : "ok-text"} role="status">
            {msg.text}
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
    </div>
  );
}
