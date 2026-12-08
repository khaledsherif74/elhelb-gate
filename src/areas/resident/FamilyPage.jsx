import { useState } from "react";
import { useSelector } from "react-redux";
import {
  useGetFamilyQuery,
  useAddFamilyMutation,
  useSetFamilyStatusMutation,
  useDeleteFamilyMutation,
  useResendActivationMutation,
  useSetFamilyPermsMutation,
} from "../../app/api";
import { useT } from "../../app/i18n";
import { errorText } from "../../components/AuthCard";

const RELATIONS = {
  ar: ["ابن", "ابنة", "زوجة", "زوج", "أخ", "أخت"],
  en: ["Son", "Daughter", "Wife", "Husband", "Brother", "Sister"],
};

export default function FamilyPage() {
  const { t, lang } = useT();
  const role = useSelector((s) => s.auth.user?.role);
  const isResident = role === "RESIDENT";
  const { data, isLoading } = useGetFamilyQuery(undefined, {
    skip: !isResident,
  });
  const [addFamily, { isLoading: adding }] = useAddFamilyMutation();
  const [setStatus] = useSetFamilyStatusMutation();
  const [remove] = useDeleteFamilyMutation();
  const [resend] = useResendActivationMutation();
  const [setPerms] = useSetFamilyPermsMutation();
  const [form, setForm] = useState({
    name: "",
    relation: RELATIONS[lang][0],
    email: "",
  });
  const [msg, setMsg] = useState({ text: "", error: false });

  if (!isResident) return <div className="card">{t("familyOnlyResident")}</div>;
  if (isLoading || !data) return <div className="muted">{t("loading")}</div>;

  const full = data.count >= data.max;
  const say = (text, error = false) => setMsg({ text, error });
  const run = async (fn, okText = "") => {
    try {
      await fn();
      say(okText);
    } catch (e) {
      say(e.status === 403 ? t("adminLockedHint") : errorText(t, e), true);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const body = { ...form, name: form.name.trim(), email: form.email.trim() };
    try {
      await addFamily(body).unwrap();
      say(t("linkSent", { email: body.email }));
      setForm({ ...form, name: "", email: "" });
    } catch (err) {
      say(
        err.status === 409
          ? t(/limit/i.test(err.data?.message) ? "limitReached" : "emailTaken")
          : errorText(t, err, { 400: "emailInvalid" }),
        true,
      );
    }
  };

  return (
    <div className="row-wrap">
      <section className="main-panel fam">
        <div className="fam-head">
          <h1 className="page-title">{t("family")}</h1>
          <span className="pill pill-gold">
            {t("familyCount", { n: data.count, max: data.max })}
          </span>
        </div>
        {data.members.length ? (
          <ul className="card fam-list">
            {data.members.map((m) => {
              const pending = m.status === "PENDING";
              const on = m.status === "ACTIVE" && !m.lockedByAdmin;
              const note = m.lockedByAdmin
                ? t("suspendedByAdmin")
                : pending
                  ? t("pendingActivation")
                  : on
                    ? t("allowedToOpen")
                    : t("suspendedByYou");
              return (
                <li
                  key={m.id}
                  className={`fam-row${m.lockedByAdmin ? " locked" : ""}`}
                >
                  <span className="avatar">{m.name.charAt(0)}</span>
                  <div className="fam-who">
                    <div className="fam-name">
                      {m.name} <span className="muted">· {m.relation}</span>
                    </div>
                    <div
                      className={
                        m.lockedByAdmin
                          ? "fam-note danger-text"
                          : "fam-note muted"
                      }
                    >
                      {note}
                    </div>
                    <div className="fam-perms">
                      {["invite", "log"].map((k) => (
                        <label
                          key={k}
                          className={data.allowed[k] ? "" : "muted"}
                          title={data.allowed[k] ? "" : t("notAllowedByAdmin")}
                        >
                          <input
                            type="checkbox"
                            disabled={!data.allowed[k]}
                            checked={
                              data.allowed[k] && m.familyPerms?.[k] !== false
                            }
                            onChange={(e) =>
                              run(() =>
                                setPerms({
                                  id: m.id,
                                  [k]: e.target.checked,
                                }).unwrap(),
                              )
                            }
                          />
                          {t(`perm_${k}`)}
                          {!data.allowed[k] && ` (${t("notAllowedByAdmin")})`}
                        </label>
                      ))}
                    </div>
                    <div className="fam-links">
                      {pending && (
                        <button
                          className="link-btn"
                          onClick={() =>
                            run(
                              () => resend(m.id).unwrap(),
                              t("linkSent", { email: m.email }),
                            )
                          }
                        >
                          {t("resendLink")}
                        </button>
                      )}
                      <button
                        className="link-btn"
                        onClick={() =>
                          window.confirm(
                            t("confirmRemove", { name: m.name }),
                          ) && run(() => remove(m.id).unwrap())
                        }
                      >
                        {t("removeMember")}
                      </button>
                    </div>
                  </div>
                  {!pending && (
                    <button
                      role="switch"
                      aria-checked={on}
                      aria-label={m.name}
                      aria-disabled={m.lockedByAdmin}
                      className={`switch${on ? " on" : ""}`}
                      onClick={() =>
                        m.lockedByAdmin
                          ? say(t("adminLockedHint"), true)
                          : run(() =>
                              setStatus({
                                id: m.id,
                                status: on ? "SUSPENDED" : "ACTIVE",
                              }).unwrap(),
                            )
                      }
                    >
                      <span className="knob" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="card muted">{t("noMembers")}</div>
        )}
        <div className={msg.error ? "err-text" : "ok-text"} role="status">
          {msg.text}
        </div>
      </section>

      <section className="card side-panel">
        <form className="form" onSubmit={submit}>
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
          <div className="form-label">{t("relation")}</div>
          <div className="chips" role="radiogroup" aria-label={t("relation")}>
            {RELATIONS[lang].map((r) => (
              <button
                type="button"
                key={r}
                role="radio"
                aria-checked={form.relation === r}
                className={`chip${form.relation === r ? " on" : ""}`}
                onClick={() => setForm({ ...form, relation: r })}
              >
                {r}
              </button>
            ))}
          </div>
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
          {full && <div className="muted">{t("limitReached")}</div>}
          <button className="btn" disabled={adding || full}>
            {adding ? t("loading") : t("addMember")}
          </button>
        </form>
      </section>
    </div>
  );
}
