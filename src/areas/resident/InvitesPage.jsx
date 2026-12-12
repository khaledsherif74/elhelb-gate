import { useState } from "react";
import {
  useGetInvitesQuery,
  useCreateInviteMutation,
  useRevokeInviteMutation,
} from "../../app/api";
import { useT } from "../../app/i18n";
import { errorText } from "../../components/AuthCard";
import { fmtTime } from "../../components/events";
import { InviteStatus, copyText, DURATIONS } from "../../components/invites";

export default function InvitesPage() {
  const { t, lang } = useT();
  const { data, isLoading, error: loadError } = useGetInvitesQuery();
  const [createInvite, { isLoading: creating }] = useCreateInviteMutation();
  const [revokeInvite] = useRevokeInviteMutation();
  const [form, setForm] = useState({
    guestName: "",
    guestEmail: "",
    durationHours: 24,
  });
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState({ text: "", error: false });

  if (loadError?.status === 403)
    return <div className="card">{t("notAllowed")}</div>;
  if (isLoading || !data) return <div className="muted">{t("loading")}</div>;
  const { policy, invites } = data;
  const say = (text, error = false) => setMsg({ text, error });
  const fail = (e) =>
    say(
      errorText(t, e, {
        409: "maxActiveReached",
        403: "invitesOff",
        400: "emailRequired",
      }),
      true,
    );

  const submit = async (e) => {
    e.preventDefault();
    try {
      const inv = await createInvite({
        guestName: form.guestName.trim(),
        guestEmail: form.guestEmail.trim(),
        durationHours: form.durationHours,
      }).unwrap();
      say(t((await copyText(inv.link)) ? "inviteReady" : "inviteReadyNoCopy"));
      setForm({ ...form, guestName: "", guestEmail: "" });
      setOpen(false);
    } catch (err) {
      fail(err);
    }
  };
  const copy = async (inv) =>
    say((await copyText(inv.link)) ? t("copied") : inv.link);
  const revoke = async (inv) => {
    if (!window.confirm(t("confirmRevoke", { name: inv.guestName }))) return;
    try {
      await revokeInvite(inv.id).unwrap();
      say(t("revoked"));
    } catch (err) {
      fail(err);
    }
  };

  const formEl = (
    <form className="form" onSubmit={submit}>
      <label>
        {t("guestName")}
        <input
          className="inp"
          required
          maxLength={120}
          value={form.guestName}
          onChange={(e) => setForm({ ...form, guestName: e.target.value })}
        />
      </label>
      <div className="form-label">{t("duration")}</div>
      <div className="chips" role="radiogroup" aria-label={t("duration")}>
        {DURATIONS.filter((h) => h <= policy.maxDurationHours).map((h) => (
          <button
            type="button"
            key={h}
            role="radio"
            aria-checked={form.durationHours === h}
            className={`chip${form.durationHours === h ? " on" : ""}`}
            onClick={() => setForm({ ...form, durationHours: h })}
          >
            {t(`d${h}`)}
          </button>
        ))}
      </div>
      <label>
        {t("guestEmail")} {policy.requireEmailOtp ? "" : t("optional")}
        <input
          className="inp"
          type="email"
          dir="ltr"
          maxLength={191}
          required={policy.requireEmailOtp}
          value={form.guestEmail}
          onChange={(e) => setForm({ ...form, guestEmail: e.target.value })}
        />
      </label>
      {policy.requireEmailOtp && (
        <div className="muted">{t("emailRequiredHint")}</div>
      )}
      <button className="btn" disabled={creating}>
        {creating ? t("loading") : t("createInvite")}
      </button>
    </form>
  );

  return (
    <div className="row-wrap inv-page">
      <section className="main-panel fam">
        <div className="fam-head">
          <h2 className="page-title">{t("invites")}</h2>
          {policy.enabled && (
            <button className="btn2 inv-toggle" onClick={() => setOpen(!open)}>
              {open ? t("close") : t("newInvite")}
            </button>
          )}
        </div>
        {open && policy.enabled && (
          <div className="card inv-form-mobile">{formEl}</div>
        )}
        {!policy.enabled && <div className="card muted">{t("invitesOff")}</div>}
        <div className={msg.error ? "err-text" : "ok-text"} role="status">
          {msg.text}
        </div>
        {invites.length ? (
          <div className="inv-grid">
            {invites.map((inv) => (
              <div key={inv.id} className="card inv-card">
                <div className="fam-head">
                  <b>{inv.guestName}</b>
                  <InviteStatus status={inv.status} t={t} />
                </div>
                <div className="muted">
                  {t("expiresAt", { time: fmtTime(inv.expiresAt, lang) })} ·{" "}
                  {t("usesLeft", { n: inv.usesLeft, max: inv.maxUses })}
                </div>
                {inv.status === "ACTIVE" && (
                  <>
                    <div className="muted mono inv-link" dir="ltr">
                      {inv.link}
                    </div>
                    <div className="btns">
                      <button className="btn2" onClick={() => copy(inv)}>
                        {t("copyLink")}
                      </button>
                      <button
                        className="btn2 danger"
                        onClick={() => revoke(inv)}
                      >
                        {t("revoke")}
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="card muted">{t("noInvites")}</div>
        )}
      </section>

      {policy.enabled && (
        <section className="card side-panel inv-form-side">{formEl}</section>
      )}
    </div>
  );
}
