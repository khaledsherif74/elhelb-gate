import { useState } from 'react';
import { useGetGateStatusQuery, useGetGateEventsQuery, useOpenGateMutation } from '../../app/api';
import { useT } from '../../app/i18n';
import Icon from '../../components/Icon';
import { EventList } from '../../components/events';

export default function HomePage() {
  const { t, lang } = useT();
  const { data: gates = [], isLoading } = useGetGateStatusQuery();
  const { data: events = [] } = useGetGateEventsQuery({ limit: 4 });
  const [openGate, { isLoading: sending }] = useOpenGateMutation();
  const [error, setError] = useState('');

  const gate = gates[0];
  const state = isLoading ? 'loading' : !gate ? 'none' : !gate.online ? 'offline' : gate.state;
  const chip = { closed: ['chipClosed', 'var(--success)'], unknown: ['chipUnknown', 'var(--success)'], opening: ['chipOpening', 'var(--gold)'], open: ['chipOpen', 'var(--gold)'], offline: ['chipOffline', 'var(--danger)'], none: ['chipNone', 'var(--muted-2)'], loading: ['loading', 'var(--muted-2)'] }[state];
  const canOpen = (state === 'closed' || state === 'unknown') && !sending;
  const look = state === 'open' ? 'open' : state === 'opening' || sending ? 'busy opening' : canOpen ? '' : 'off';
  const text = state === 'open' ? t('isOpen') : state === 'opening' || sending ? t('opening') : state === 'offline' ? t('offline') : t('openGate');

  const open = async () => {
    setError('');
    try {
      await openGate({}).unwrap();
    } catch (e) {
      setError(e.status === 409 ? t('gateOffline') : e.data?.details?.reason === 'hours' ? t('hoursDenied', e.data.details) : e.status === 403 ? t('notAllowed') : e.status === 'FETCH_ERROR' ? t('network') : t('generic'));
    }
  };

  return (
    <div className="home-grid">
      <section className="home gate-card-res">
        <div className="gate-chip">
          <span className="dot" style={{ background: chip[1] }} />
          {t(chip[0])}
        </div>
        <div className="gate-hero">
          <button className={`gate-btn ${look}`} onClick={open} disabled={!canOpen} aria-live="polite">
            <Icon name="anchor" size={52} />
            {text}
          </button>
          <div className="err-text" role="alert">{error}</div>
          <div className="muted">{t('loggedInYourName')}</div>
        </div>
      </section>
      <section className="card">
        <div className="gold" style={{ fontWeight: 600, marginBottom: 8 }}>{t('recent')}</div>
        <EventList events={events} t={t} lang={lang} />
      </section>
    </div>
  );
}
