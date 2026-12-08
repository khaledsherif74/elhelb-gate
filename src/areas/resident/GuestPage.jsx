import { useState } from "react";
import { useParams } from "react-router";
import AuthCard, { errorText } from "../../components/AuthCard";
import CodeBoxes from "../../components/CodeBoxes";
import Icon from "../../components/Icon";
import { fmtTime } from "../../components/events";
import {
  useGetGuestInviteQuery,
  useGuestOtpRequestMutation,
  useGuestOtpVerifyMutation,
  useGuestOpenMutation,
} from "../../app/api";
import { useT } from "../../app/i18n";

export default function GuestPage() {
  const { t, lang } = useT();
  const { token } = useParams();
  const key = `guest.${token}`;
  const info = useGetGuestInviteQuery(token);
  const [requestCode, req] = useGuestOtpRequestMutation();
  const [verify, ver] = useGuestOtpVerifyMutation();
  const [openGate, opening] = useGuestOpenMutation();
  const [guestToken, setGuestToken] = useState(() =>
    sessionStorage.getItem(key),
  );
  const [meta, setMeta] = useState(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState({ text: "", error: false });

  if (info.isError) {
    const text =
      info.error.status === "FETCH_ERROR"
        ? t("network")
        : info.error.status === 429
          ? errorText(t, info.error)
          : t("inviteNotFound");
    return (
      <AuthCard title={t("guestTitle")}>
        <p className="auth-error" role="alert">
          {text}
        </p>
      </AuthCard>
    );
  }
  if (!info.data)
    return (
      <AuthCard title={t("guestTitle")}>
        <p className="muted">{t("loading")}</p>
      </AuthCard>
    );
  const inv = info.data;
  const needCode = inv.requireEmailOtp && !guestToken;
  const say = (text, error = false) => setMsg({ text, error });

  const send = async (e) => {
    e?.preventDefault();
    say("");
    try {
      setMeta(await requestCode(token).unwrap());
      setCode("");
    } catch (err) {
      say(
        errorText(t, err, { 410: "inviteInvalid", 400: "inviteInvalid" }),
        true,
      );
    }
  };
  const confirm = async (value) => {
    say("");
    try {
      const r = await verify({ token, code: value }).unwrap();
      sessionStorage.setItem(key, r.guestToken);
      setGuestToken(r.guestToken);
    } catch (err) {
      setCode("");
      say(
        errorText(t, err, { 400: "codeInvalid", 410: "inviteInvalid" }),
        true,
      );
    }
  };
  const open = async () => {
    say("");
    try {
      const r = await openGate({ token, guestToken }).unwrap();
      say(t("guestOpened", { n: r.usesLeft }));
    } catch (err) {
      if (err.status === 401) {
        sessionStorage.removeItem(key);
        setGuestToken(null);
      }
      say(
        err.status === 409
          ? t("gateOffline")
          : errorText(t, err, { 410: "inviteInvalid", 404: "chipNone" }),
        true,
      );
    }
  };

  return (
    <AuthCard title={t("guestTitle")}>
      <div className="guest-info">
        <b>{t("guestHello", { name: inv.guestName })}</b>
        <div>
          {t("guestFrom", { host: inv.hostName, building: inv.building })}
        </div>
        {inv.status === "ACTIVE" && (
          <div className="muted">
            {t("guestValid", {
              time: fmtTime(inv.expiresAt, lang),
              n: inv.usesLeft,
            })}
          </div>
        )}
      </div>

      {inv.status !== "ACTIVE" ? (
        <p className="auth-error" role="alert">
          {t("inviteInvalid")} · {t(`inv${inv.status}`)}
        </p>
      ) : needCode ? (
        meta ? (
          <form
            className="auth-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.length === meta.length) confirm(code);
            }}
          >
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {t("codeSentTo", { email: inv.email })}
            </p>
            <div
              className={
                msg.error ? "code-boxes-wrap error" : "code-boxes-wrap"
              }
            >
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
              {msg.text}
            </div>
            <button
              className="btn"
              disabled={ver.isLoading || code.length !== meta.length}
            >
              {ver.isLoading ? t("loading") : t("verify")}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={send}>
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {t("guestConfirm", { email: inv.email })}
            </p>
            <div className="auth-error" role="alert">
              {msg.text}
            </div>
            <button className="btn" disabled={req.isLoading}>
              {req.isLoading ? t("loading") : t("sendCode")}
            </button>
          </form>
        )
      ) : (
        <div className="gate-hero">
          <button
            className={`gate-btn${opening.isLoading ? " busy opening" : ""}`}
            onClick={open}
            disabled={opening.isLoading}
            aria-live="polite"
          >
            <Icon name="anchor" size={52} />
            {opening.isLoading ? t("opening") : t("openGate")}
          </button>
          <div className={msg.error ? "err-text" : "ok-text"} role="status">
            {msg.text}
          </div>
        </div>
      )}
    </AuthCard>
  );
}
