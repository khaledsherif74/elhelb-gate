import { useState } from "react";
import { useSelector } from "react-redux";
import useLogout from "../../components/useLogout";
import {
  useGetNotifyPrefsQuery,
  useSetNotifyPrefsMutation,
  useGetMyLogsQuery,
  useChangePasswordMutation,
} from "../../app/api";
import { errorText } from "../../components/AuthCard";
import { useT } from "../../app/i18n";
import { EventList } from "../../components/events";
import LanguagePicker from "../../components/LanguagePicker";

export default function AccountPage() {
  const { t, lang } = useT();
  const user = useSelector((s) => s.auth.user);
  const logout = useLogout("/login");
  const { data: prefs } = useGetNotifyPrefsQuery();
  const [setPrefs, { isLoading: saving }] = useSetNotifyPrefsMutation();
  const { data: log = [] } = useGetMyLogsQuery();
  const [changePassword, { isLoading: changing }] = useChangePasswordMutation();
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState({ text: "", error: false });

  const submitPassword = async (e) => {
    e.preventDefault();
    const say = (text, error = false) => setPwMsg({ text, error });
    if (pw.next.length < 8) return say(t("pwTooShort"), true);
    if (pw.next !== pw.confirm) return say(t("pwMismatch"), true);
    try {
      const r = await changePassword({
        current: pw.current,
        next: pw.next,
      }).unwrap();
      setPw({ current: "", next: "", confirm: "" });
      say(t("pwChanged", { n: r.signedOut }));
    } catch (err) {
      say(
        errorText(t, err, { 400: "pwWrongCurrent", 403: "pwNeedCurrent" }),
        true,
      );
    }
  };

  const toggle = (event) => {
    const muted = prefs.muted.includes(event)
      ? prefs.muted.filter((e) => e !== event)
      : [...prefs.muted, event];
    setPrefs(muted);
  };

  return (
    <div className="account-grid">
      <div className="fam">
        <section className="card">
          <div style={{ fontSize: 20, fontWeight: 800 }}>{user.name}</div>
          <div className="muted" dir="ltr" style={{ textAlign: "start" }}>
            {user.email}
          </div>
        </section>

        <section className="card">
          <div className="gold" style={{ fontWeight: 600, marginBottom: 4 }}>
            {t("notifPrefs")}
          </div>
          {prefs ? (
            <ul className="fam-list" style={{ padding: 0 }}>
              {prefs.events.map((ev) => {
                const on = !prefs.muted.includes(ev);
                return (
                  <li key={ev} className="fam-row">
                    <span className="fam-who">{t(`ev_${ev}`)}</span>
                    <button
                      role="switch"
                      aria-checked={on}
                      aria-label={t(`ev_${ev}`)}
                      disabled={saving}
                      className={`switch${on ? " on" : ""}`}
                      onClick={() => toggle(ev)}
                    >
                      <span className="knob" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="muted">{t("loading")}</div>
          )}
        </section>

        <section className="card">
          <div className="gold" style={{ fontWeight: 600, marginBottom: 10 }}>
            {t("language")}
          </div>
          <LanguagePicker />
        </section>

        <section className="card">
          <div className="gold" style={{ fontWeight: 600, marginBottom: 10 }}>
            {t("changePassword")}
          </div>
          <form className="form" onSubmit={submitPassword}>
            <label>
              {t("currentPassword")}
              <input
                className="inp"
                type="password"
                dir="ltr"
                autoComplete="current-password"
                required
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
              />
            </label>
            <label>
              {t("newPassword")}
              <input
                className="inp"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                required
                minLength={8}
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
              />
            </label>
            <label>
              {t("confirmPassword")}
              <input
                className="inp"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                required
                minLength={8}
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
              />
            </label>
            <div className={pwMsg.error ? "err-text" : "ok-text"} role="status">
              {pwMsg.text}
            </div>
            <button className="btn" disabled={changing}>
              {changing ? t("loading") : t("changePassword")}
            </button>
          </form>
        </section>

        <button
          className="btn2"
          style={{
            height: 48,
            borderColor: "#C95A5A",
            color: "var(--danger-light)",
          }}
          onClick={logout}
        >
          {t("logout")}
        </button>
      </div>

      <section className="card">
        <div className="gold" style={{ fontWeight: 600, marginBottom: 8 }}>
          {t("myLog")}
        </div>
        <EventList events={log} t={t} lang={lang} />
      </section>
    </div>
  );
}
