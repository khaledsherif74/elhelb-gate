import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useSelector } from "react-redux";
import AuthCard, { errorText } from "../../components/AuthCard";
import CodeBoxes from "../../components/CodeBoxes";
import { homeFor } from "../../components/RequireAuth";
import {
  useLoginMutation,
  useRequestOtpMutation,
  useVerifyOtpMutation,
} from "../../app/api";
import { useT } from "../../app/i18n";

export default function ResidentLogin() {
  const { t } = useT();
  const user = useSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const from = useLocation().state?.from || "/";
  const [login, log] = useLoginMutation();
  const [requestOtp, req] = useRequestOtpMutation();
  const [verifyOtp, ver] = useVerifyOtpMutation();
  const [forgot, setForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [meta, setMeta] = useState(null);
  const [code, setCode] = useState("");
  const [left, setLeft] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const signIn = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login({ email: email.trim(), password }).unwrap();
      navigate(from, { replace: true });
    } catch (err) {
      setPassword("");
      setError(
        errorText(t, err, {
          400: "invalidCredentials",
          401: "invalidCredentials",
          403: "suspended",
        }),
      );
    }
  };

  const send = async (e) => {
    e?.preventDefault();
    setError("");
    try {
      const r = await requestOtp({ email: email.trim() }).unwrap();
      setMeta(r);
      setCode("");
      setLeft(r.cooldown);
    } catch (err) {
      if (err.status === 429 && err.data?.details?.retryAfter && meta)
        setLeft(err.data.details.retryAfter);
      setError(errorText(t, err, { 400: "emailInvalid" }));
    }
  };

  const verify = async (value) => {
    setError("");
    try {
      await verifyOtp({ email: email.trim(), code: value }).unwrap();
      navigate("/set-password", {
        replace: true,
        state: { from, forgot: true },
      });
    } catch (err) {
      setCode("");
      setError(errorText(t, err, { 400: "codeInvalid" }));
    }
  };

  const backToPassword = () => {
    setForgot(false);
    setMeta(null);
    setCode("");
    setError("");
  };

  if (!forgot) {
    return (
      <AuthCard title={t("loginTitle")}>
        <form className="auth-form" onSubmit={signIn}>
          <label htmlFor="email">{t("email")}</label>
          <input
            id="email"
            className="inp"
            type="email"
            dir="ltr"
            autoComplete="username"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <label htmlFor="password">{t("password")}</label>
          <input
            id="password"
            className="inp"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="auth-error" role="alert">
            {error}
          </div>
          <button className="btn" disabled={log.isLoading}>
            {log.isLoading ? t("loading") : t("signIn")}
          </button>
          <div className="auth-links">
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setForgot(true);
                setError("");
              }}
            >
              {t("forgotPassword")}
            </button>
          </div>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t("forgotTitle")}>
      {!meta ? (
        <form className="auth-form" onSubmit={send}>
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            {t("forgotHint")}
          </p>
          <label htmlFor="email">{t("email")}</label>
          <input
            id="email"
            className="inp"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="auth-error" role="alert">
            {error}
          </div>
          <button className="btn" disabled={req.isLoading}>
            {req.isLoading ? t("loading") : t("sendCode")}
          </button>
          <div className="auth-links">
            <button type="button" className="link-btn" onClick={backToPassword}>
              {t("backToLogin")}
            </button>
          </div>
        </form>
      ) : (
        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === meta.length) verify(code);
          }}
        >
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            {t("codeSentTo", { email: email.trim() })}
          </p>
          <div className={error ? "code-boxes-wrap error" : "code-boxes-wrap"}>
            <CodeBoxes
              length={meta.length}
              value={code}
              onChange={setCode}
              onComplete={verify}
              disabled={ver.isLoading}
              label={(n) => t("codeLabel", { n })}
            />
          </div>
          <div className="auth-error" role="alert">
            {error}
          </div>
          <button
            className="btn"
            disabled={ver.isLoading || code.length !== meta.length}
          >
            {ver.isLoading ? t("loading") : t("verify")}
          </button>
          <div className="auth-links">
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setMeta(null);
                setError("");
              }}
            >
              {t("changeEmail")}
            </button>
            <button
              type="button"
              className="link-btn"
              disabled={left > 0 || req.isLoading}
              onClick={send}
            >
              {left > 0 ? t("resendIn", { s: left }) : t("resend")}
            </button>
          </div>
        </form>
      )}
    </AuthCard>
  );
}
