import { useState } from 'react';
import { Link } from 'react-router';
import { useGetBuildingInvitesQuery, useCreateBuildingInviteMutation, useRevokeBuildingInviteMutation } from '../../app/api';
import { useT } from '../../app/i18n';
import useAdminBuilding from '../../components/useAdminBuilding';
import { fmtTime } from '../../components/events';
import { InviteStatus, copyText, DURATIONS } from '../../components/invites';

const NEW = { guestName: '', guestEmail: '', durationHours: 24, maxUses: 1 };

export default function InvitationsPage() {
  const { t, lang } = useT();
  const { buildingId, building, isLoading } = useAdminBuilding();
  const { data: invites = [] } = useGetBuildingInvitesQuery(buildingId, { skip: !buildingId });
  const [create, { isLoading: creating }] = useCreateBuildingInviteMutation();
  const [revoke] = useRevokeBuildingInviteMutation();
  const [form, setForm] = useState(NEW);
  const [msg, setMsg] = useState({ text: '', error: false });

  if (isLoading) return <div className="muted">{t('loading')}</div>;
  if (!building) return <div className="card">{t('pickBuilding')} <Link className="gold" to="/admin/buildings">{t('addFirstBuilding')}</Link></div>;

  const run = async (fn, okText) => {
    setMsg({ text: '', error: false });
    try {
      const r = await fn();
      setMsg({ text: typeof okText === 'function' ? await okText(r) : okText, error: false });
      return true;
    } catch (e) {
      setMsg({ text: e.data?.details?.map?.((d) => `${d.path}: ${d.message}`).join(' · ') || e.data?.message || t('generic'), error: true });
      return false;
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const body = { buildingId, guestName: form.guestName.trim(), guestEmail: form.guestEmail.trim(), durationHours: Number(form.durationHours), maxUses: Number(form.maxUses) };
    const ok = await run(() => create(body).unwrap(), async (inv) => t((await copyText(inv.link)) ? 'inviteReady' : 'inviteReadyNoCopy'));
    if (ok) setForm(NEW);
  };

  return (
    <div className="row-wrap">
      <section className="card main-panel">
        <div className="h">{t('invitationsTitle')} · {building.name}</div>
        {invites.length ? (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr><th>{t('guestName')}</th><th>{t('createdBy')}</th><th>{t('expiresCol')}</th><th>{t('uses')}</th><th>{t('status')}</th><th /></tr>
              </thead>
              <tbody>
                {invites.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inv.guestName}</div>
                      {inv.guestEmail && <div className="muted mono" dir="ltr" style={{ textAlign: 'start' }}>{inv.guestEmail}</div>}
                    </td>
                    <td className="muted">{inv.unit ? `${inv.createdBy} · ${inv.unit}` : `${inv.createdBy} (${t('byAdmin')})`}</td>
                    <td className="muted">{fmtTime(inv.expiresAt, lang)}</td>
                    <td>{inv.maxUses - inv.usesLeft} / {inv.maxUses}</td>
                    <td><InviteStatus status={inv.status} t={t} /></td>
                    <td>
                      {inv.status === 'ACTIVE' && (
                        <div className="actions">
                          <button className="btn2" onClick={() => run(() => copyText(inv.link), (copied) => (copied ? t('copied') : inv.link))}>{t('copyLink')}</button>
                          <button className="btn2 danger" onClick={() => window.confirm(t('confirmRevoke', { name: inv.guestName })) && run(() => revoke(inv.id).unwrap(), t('revoked'))}>{t('revoke')}</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="muted">{t('noInvites')}</div>
        )}
        <div className={msg.error ? 'err-text' : 'ok-text'} role="status">{msg.text}</div>
      </section>

      <section className="card side-panel">
        <div className="h">{t('createInvite')}</div>
        <form className="form" onSubmit={submit}>
          <label>{t('guestName')}<input className="inp" required maxLength={120} value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} /></label>
          <div className="chips">
            {DURATIONS.map((h) => (
              <button type="button" key={h} className={`chip${Number(form.durationHours) === h ? ' on' : ''}`} onClick={() => setForm({ ...form, durationHours: h })}>{t(`d${h}`)}</button>
            ))}
          </div>
          <div className="two">
            <label>{t('hoursLabel')}<input className="inp" type="number" min="1" max="8760" required value={form.durationHours} onChange={(e) => setForm({ ...form, durationHours: e.target.value })} /></label>
            <label>{t('maxUsesLabel')}<input className="inp" type="number" min="1" max="1000" required value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} /></label>
          </div>
          <label>{t('guestEmail')} {t('optional')}<input className="inp" type="email" dir="ltr" maxLength={191} value={form.guestEmail} onChange={(e) => setForm({ ...form, guestEmail: e.target.value })} /></label>
          <button className="btn" disabled={creating}>{creating ? t('loading') : t('createInvite')}</button>
        </form>
      </section>
    </div>
  );
}
