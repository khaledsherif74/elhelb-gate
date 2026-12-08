import { useState } from 'react';
import { Link } from 'react-router';
import { useGetGateStatusQuery, useGetGateEventsQuery, useOpenGateMutation } from '../../app/api';
import { useT } from '../../app/i18n';
import useAdminBuilding from '../../components/useAdminBuilding';
import Hologram from '../../components/Hologram';
import { EventList, fmtTime } from '../../components/events';

const COLOR = { open: 'var(--success)', opening: 'var(--gold-light)', closed: 'var(--gold-light)', offline: 'var(--danger-light)', unknown: 'var(--muted)' };

export default function OverviewPage() {
  const { t, lang } = useT();
  const { buildingId, building, isLoading } = useAdminBuilding();
  const skip = !buildingId;
  const { data: gates = [] } = useGetGateStatusQuery(buildingId, { skip });
  const { data: events = [] } = useGetGateEventsQuery({ buildingId, limit: 12 }, { skip });
  const [openGate, { isLoading: sending }] = useOpenGateMutation();
  const [pick, setPick] = useState(null);
  const [error, setError] = useState('');

  if (isLoading) return <div className="muted">{t('loading')}</div>;
  if (!building) return <div className="card">{t('noBuildings')} <Link className="gold" to="/admin/buildings">{t('addFirstBuilding')}</Link></div>;

  const gate = gates.find((g) => g.deviceId === pick) || gates[0];
  const state = !gate ? 'unknown' : gate.online ? gate.state : 'offline';
  const label = { open: 'OPEN', opening: 'OPENING', closed: 'CLOSED', offline: 'OFFLINE', unknown: '—' }[state];

  const open = async () => {
    setError('');
    try {
      await openGate({ deviceId: gate.deviceId }).unwrap();
    } catch (e) {
      setError(e.data?.message || t('generic'));
    }
  };

  return (
    <div className="adm-page">
      <div className="row-wrap">
        <section className="card gate-card">
          <div className="gate-info">
            <div className="muted" style={{ letterSpacing: 2 }}>{t('gateStatus')} · {building.name}</div>
            <div className="gate-big" style={{ color: COLOR[state], textShadow: `0 0 24px ${COLOR[state]}` }}>{label}</div>
            {gate ? (
              <div className="muted">
                {gate.name} · {gate.online ? t('online') : t('offline')} · {t('lastSeen')}: {gate.lastSeen ? fmtTime(gate.lastSeen, lang) : t('never')}
              </div>
            ) : (
              <div className="muted">{t('noDevices')} <Link className="gold" to="/admin/devices">{t('addDevice')}</Link></div>
            )}
            {gates.length > 1 && (
              <select className="inp" value={gate.deviceId} onChange={(e) => setPick(Number(e.target.value))} aria-label={t('devices')}>
                {gates.map((g) => <option key={g.deviceId} value={g.deviceId}>{g.name}</option>)}
              </select>
            )}
            <div>
              <button className="btn" onClick={open} disabled={!gate?.online || sending || state === 'opening'}>
                {state === 'opening' ? t('opening') : t('openGate')}
              </button>
            </div>
            <div className="err-text" role="alert">{error}</div>
          </div>
          <Hologram open={state === 'open' || state === 'opening'} off={state === 'offline'} />
        </section>
        <section className="card" style={{ flex: '1 1 300px' }}>
          <div className="h">{t('devices').toUpperCase()}</div>
          {gates.length ? (
            <ul className="ev-list">
              {gates.map((g) => (
                <li key={g.deviceId} className="ev-row">
                  <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="dot" style={{ background: g.online ? 'var(--success)' : 'var(--danger)' }} />
                    {g.name}
                  </span>
                  <span className="muted">{g.online ? g.state : t('offline')}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="muted">{t('noDevices')}</div>
          )}
        </section>
      </div>
      <section className="card">
        <div className="h">{t('liveEvents')}</div>
        <EventList events={events} t={t} lang={lang} badges />
      </section>
    </div>
  );
}
