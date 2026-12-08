import { useState } from "react";
import { useSelector } from "react-redux";
import { useUpdateProfileMutation, useChangePasswordMutation } from "../../app/api";
import { useT } from "../../app/i18n";
import useLogout from "../../components/useLogout";
import LanguagePicker from "../../components/LanguagePicker";

const errText = (e, t) =>
  e?.data?.details?.map((d) => d.message).join(" · ") || e?.data?.message || (e ? t("generic") : "");

export default function ProfilePage() {
  const { t } = useT();
  const user = useSelector((s) => s.auth.user);
  const logout = useLogout("/admin/login");
  const [info, setInfo] = useState({ name: user.name, email: user.email });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMismatch, setPwMismatch] = useState(false);
  const [pwDone, setPwDone] = useState(null);
  const [save, { isLoading: saving, error: saveErr, isSuccess: saved, reset: resetSave }] = useUpdateProfileMutation();
  const [changePw, { isLoading: changing, error: pwErr }] = useChangePasswordMutation();
  const dirty = info.name.trim() !== user.name || info.email.trim().toLowerCase() !== user.email;

  const submitInfo = (e) => {
    e.preventDefault();
    save({ name: info.name.trim(), email: info.email.trim() });
  };
  const submitPw = async (e) => {
    e.preventDefault();
    setPwDone(null);
    setPwMismatch(pw.next !== pw.confirm);
    if (pw.next !== pw.confirm) return;
    try {
      const r = await changePw({ current: pw.current, next: pw.next }).unwrap();
      setPw({ current: "", next: "", confirm: "" });
      setPwDone(r.signedOut);
    } catch {
      /* shown below */
    }
  };

  return (
    <div className="account-grid">
      <div className="fam">
        <section className="card">
          <div className="h">{t("profileTitle")}</div>
          <form className="form" onSubmit={submitInfo}>
            <label>
              {t("name")}
              <input className="inp" required maxLength={120} value={info.name} onChange={(e) => (resetSave(), setInfo({ ...info, name: e.target.value }))} />
            </label>
            <label>
              {t("email")}
              <input className="inp" type="email" dir="ltr" required maxLength={191} value={info.email} onChange={(e) => (resetSave(), setInfo({ ...info, email: e.target.value }))} />
            </label>
            <div className="muted">{t(`role_${user.role}`)}</div>
            <div className="err-text" role="alert">{errText(saveErr, t)}</div>
            {saved && !dirty && <div className="ok-text">{t("saved")}</div>}
            <div className="btns">
              <button className="btn" disabled={saving || !dirty}>{t("save")}</button>
            </div>
          </form>
        </section>

        <section className="card">
          <div className="h">{t("language")}</div>
          <LanguagePicker />
          <p className="muted" style={{ marginBottom: 0 }}>{t("languageHelp")}</p>
        </section>

        <button className="btn2 danger" style={{ height: 48 }} onClick={logout}>{t("logout")}</button>
      </div>

      <section className="card">
        <div className="h">{t("changePassword")}</div>
        <form className="form" onSubmit={submitPw}>
          <label>
            {t("currentPassword")}
            <input className="inp" type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          </label>
          <label>
            {t("newPassword")}
            <input className="inp" type="password" autoComplete="new-password" required minLength={8} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </label>
          <label>
            {t("confirmPassword")}
            <input className="inp" type="password" autoComplete="new-password" required minLength={8} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </label>
          <div className="err-text" role="alert">{pwMismatch ? t("pwMismatch") : pwDone == null ? errText(pwErr, t) : ""}</div>
          {pwDone != null && <div className="ok-text">{t("pwChanged", { n: pwDone })}</div>}
          <div className="btns">
            <button className="btn" disabled={changing}>{t("changePassword")}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
