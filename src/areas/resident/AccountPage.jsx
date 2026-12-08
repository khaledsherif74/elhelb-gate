import { useSelector } from 'react-redux';
import useLogout from '../../components/useLogout';
import { useGetNotifyPrefsQuery, useSetNotifyPrefsMutation, useGetMyLogsQuery } from '../../app/api';
import { useT } from '../../app/i18n';
import { EventList } from '../../components/events';
import LanguagePicker from '../../components/LanguagePicker';

export default function AccountPage() {
  const { t, lang } = useT();
  const user = useSelector((s) => s.auth.user);
  const logout = useLogout('/login');
  const { data: prefs } = useGetNotifyPrefsQuery();
  const [setPrefs, { isLoading: saving }] = useSetNotifyPrefsMutation();
  const { data: log = [] } = useGetMyLogsQuery();

  const toggle = (event) => {
    const muted = prefs.muted.includes(event) ? prefs.muted.filter((e) => e !== event) : [...prefs.muted, event];
    setPrefs(muted);
  };

  return (
    <div className="account-grid">
      <div className="fam">
        <section className="card">
          <div style={{ fontSize: 20, fontWeight: 800 }}>{user.name}</div>
          <div className="muted" dir="ltr" style={{ textAlign: 'start' }}>{user.email}</div>
        </section>

        <section className="card">
          <div className="gold" style={{ fontWeight: 600, marginBottom: 4 }}>{t('notifPrefs')}</div>
          {prefs ? (
            <ul className="fam-list" style={{ padding: 0 }}>
              {prefs.events.map((ev) => {
                const on = !prefs.muted.includes(ev);
                return (
                  <li key={ev} className="fam-row">
                    <span className="fam-who">{t(`ev_${ev}`)}</span>
                    <button role="switch" aria-checked={on} aria-label={t(`ev_${ev}`)} disabled={saving} className={`switch${on ? ' on' : ''}`} onClick={() => toggle(ev)}>
                      <span className="knob" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="muted">{t('loading')}</div>
          )}
        </section>

        <section className="card">
          <div className="gold" style={{ fontWeight: 600, marginBottom: 10 }}>{t('language')}</div>
          <LanguagePicker />
        </section>

        <button className="btn2" style={{ height: 48, borderColor: '#C95A5A', color: 'var(--danger-light)' }} onClick={logout}>{t('logout')}</button>
      </div>

      <section className="card">
        <div className="gold" style={{ fontWeight: 600, marginBottom: 8 }}>{t('myLog')}</div>
        <EventList events={log} t={t} lang={lang} />
      </section>
    </div>
  );
}
