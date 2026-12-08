import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import AuthCard, { errorText } from "../../components/AuthCard";
import CodeBoxes from "../../components/CodeBoxes";
import {
  useGetActivationQuery,
  useRequestActivationCodeMutation,
  useVerifyActivationMutation,
} from "../../app/api";
import { useT } from "../../app/i18n";

export default function ActivatePage() {
  const { t } = useT();
  const navigate = useNavigate();
  const token = useSearchParams()[0].get("token") || "";
  const info = useGetActivationQuery(token, { skip: !token });
  const [requestCode, req] = useRequestActivationCodeMutation();
  const [verify, ver] = useVerifyActivationMutation();
  const [meta, setMeta] = useState(null);
  const [code, setCode] = useState("");
  const [left, setLeft] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  if (!token || info.isError) {
    return (
      <AuthCard title={t("activateTitle")}>
        <p className="auth-error" role="alert">
          {info.error?.status === "FETCH_ERROR"
            ? t("network")
            : t("linkInvalid")}
        </p>
        <Link className="btn btn-link" to="/login">
          {t("toLogin")}
        </Link>
      </AuthCard>
    );
  }
  if (!info.data)
    return (
      <AuthCard title={t("activateTitle")}>
        <p className="muted">{t("loading")}</p>
      </AuthCard>
    );
  const u = info.data;

  const send = async (e) => {
    e?.preventDefault();
    setError("");
    try {
      const r = await requestCode(token).unwrap();
      setMeta(r);
      setCode("");
      setLeft(r.cooldown);
    } catch (err) {
      if (err.status === 429 && err.data?.details?.retryAfter && meta)
        setLeft(err.data.details.retryAfter);
      setError(errorText(t, err, { 404: "linkInvalid", 403: "suspended" }));
    }
  };

  const confirm = async (value) => {
    setError("");
    try {
      await verify({ token, code: value }).unwrap();
      navigate("/", { replace: true });
    } catch (err) {
      setCode("");
      setError(errorText(t, err, { 400: "codeInvalid", 404: "linkInvalid" }));
    }
  };

  return (
    <AuthCard title={t("activateTitle")}>
      <p style={{ textAlign: "center", margin: 0 }}>
        {t("activateHello", {
          name: u.name,
          resident: u.residentName,
          unit: u.unit,
        })}
      </p>
      {!meta ? (
        <form className="auth-form" onSubmit={send}>
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            {t("activateEmail", { email: u.email })}
          </p>
          <div className="auth-error" role="alert">
            {error}
          </div>
          <button className="btn" disabled={req.isLoading}>
            {req.isLoading ? t("loading") : t("sendCode")}
          </button>
        </form>
      ) : (
        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === meta.length) confirm(code);
          }}
        >
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            {t("codeSentTo", { email: u.email })}
          </p>
          <div className={error ? "code-boxes-wrap error" : "code-boxes-wrap"}>
            <CodeBoxes
              length={meta.length}
              value={code}
              onChange={setCode}
              onComplete={confirm}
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
