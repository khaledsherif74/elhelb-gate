import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import AuthCard, { errorText } from "../../components/AuthCard";
import { useChangePasswordMutation } from "../../app/api";
import { setUser } from "../../app/authSlice";
import { useT } from "../../app/i18n";

export default function SetPasswordPage() {
  const { t } = useT();
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const state = useLocation().state;
  const from = state?.from || "/";
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [form, setForm] = useState({ next: "", confirm: "" });
  const [error, setError] = useState("");

  if (!user) return <Navigate to="/login" replace />;
  const first = !user.hasPassword;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.next.length < 8) return setError(t("pwTooShort"));
    if (form.next !== form.confirm) return setError(t("pwMismatch"));
    try {
      await changePassword({ next: form.next }).unwrap();
      dispatch(setUser({ hasPassword: true }));
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorText(t, err, { 400: "pwTooShort", 403: "pwNeedCurrent" }));
    }
  };

  return (
    <AuthCard title={t(first ? "setPasswordTitle" : "resetPasswordTitle")}>
      <form className="auth-form" onSubmit={submit}>
        <p className="muted" style={{ textAlign: "center", margin: 0 }}>
          {t(first ? "setPasswordHint" : "resetPasswordHint")}
        </p>
        <label htmlFor="new-password">{t("newPassword")}</label>
        <input
          id="new-password"
          className="inp"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          required
          minLength={8}
          autoFocus
          value={form.next}
          onChange={(e) => setForm({ ...form, next: e.target.value })}
        />
        <label htmlFor="confirm-password">{t("confirmPassword")}</label>
        <input
          id="confirm-password"
          className="inp"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          required
          minLength={8}
          value={form.confirm}
          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
        />
        <div className="auth-error" role="alert">
          {error}
        </div>
        <button className="btn" disabled={isLoading}>
          {isLoading ? t("loading") : t("savePassword")}
        </button>
        {!first && (
          <div className="auth-links">
            <button
              type="button"
              className="link-btn"
              onClick={() => navigate(from, { replace: true })}
            >
              {t("skipForNow")}
            </button>
          </div>
        )}
      </form>
    </AuthCard>
  );
}
