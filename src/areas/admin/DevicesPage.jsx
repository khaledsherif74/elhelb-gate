import { useState } from 'react';
import { Link } from 'react-router';
import { useGetDevicesQuery, useSaveDeviceMutation, useDeleteDeviceMutation } from '../../app/api';
import { useT } from '../../app/i18n';
import useAdminBuilding from '../../components/useAdminBuilding';
import { fmtTime } from '../../components/events';

const EMPTY = { type: 'SHELLY_PLUS_1', name: '', mqttTopic: '', switchId: 0, sensorInputId: 100, sensorClosedWhen: true, buttonInputId: '' };
const toForm = (d) => ({ ...EMPTY, ...d.config, id: d.id, type: d.type, name: d.name, mqttTopic: d.mqttTopic, buttonInputId: d.config?.buttonInputId ?? '' });

export default function DevicesPage() {
  const { t, lang } = useT();
  const { buildingId, building, isLoading } = useAdminBuilding();
  const { data: devices = [] } = useGetDevicesQuery(buildingId, { skip: !buildingId });
  const [saveDevice, { isLoading: saving }] = useSaveDeviceMutation();
  const [deleteDevice] = useDeleteDeviceMutation();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (isLoading) return <div className="muted">{t('loading')}</div>;
  if (!building) return <div className="card">{t('pickBuilding')} <Link className="gold" to="/admin/buildings">{t('addFirstBuilding')}</Link></div>;

  const run = async (fn) => {
    setError('');
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e.data?.details?.map((d) => `${d.path}: ${d.message}`).join(' · ') || e.data?.message || t('generic'));
      return false;
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const config = {
      switchId: Number(form.switchId),
      sensorInputId: Number(form.sensorInputId),
      sensorClosedWhen: String(form.sensorClosedWhen) === 'true',
      buttonInputId: form.buttonInputId === '' ? null : Number(form.buttonInputId),
    };
    const body = { id: form.id, type: form.type, name: form.name, mqttTopic: form.mqttTopic.trim(), config, ...(form.id ? {} : { buildingId }) };
    if (await run(() => saveDevice(body).unwrap())) setForm(EMPTY);
  };

  return (
    <div className="row-wrap">
      <section className="card main-panel">
        <div className="h">{t('devices').toUpperCase()} · {building.name}</div>
        {devices.length ? (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr><th>{t('name')}</th><th>{t('mqttTopic')}</th><th>{t('gate')}</th><th>{t('lastSeen')}</th><th>{t('status')}</th><th /></tr>
              </thead>
              <tbody>
                {devices.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                        <span className="dot" style={{ background: d.online ? 'var(--success)' : 'var(--danger)' }} title={d.online ? t('online') : t('offline')} />
                        {d.name}
                      </span>
                    </td>
                    <td className="mono" dir="ltr">{d.mqttTopic}</td>
                    <td>{d.online ? d.gateState || t('unknown') : t('offline')}</td>
                    <td className="muted">{d.lastSeen ? fmtTime(d.lastSeen, lang) : t('never')}</td>
                    <td>{t(d.status)}</td>
                    <td>
                      <div className="actions">
                        <button className="btn2" onClick={() => setForm(toForm(d))}>{t('edit')}</button>
                        <button className="btn2" onClick={() => run(() => saveDevice({ id: d.id, status: d.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' }).unwrap())}>
                          {d.status === 'ACTIVE' ? t('suspend') : t('activate')}
                        </button>
                        <button className="btn2 danger" onClick={() => window.confirm(t('confirmDelete', { name: d.name })) && run(() => deleteDevice(d.id).unwrap())}>{t('del')}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="muted">{t('noDevices')}</div>
        )}
      </section>

      <section className="card side-panel">
        <div className="h">{form.id ? t('editDevice') : t('addDevice')}</div>
        <form className="form" onSubmit={submit}>
          <label>{t('name')}<input className="inp" required maxLength={80} value={form.name} onChange={set('name')} /></label>
          <label>{t('deviceType')}
            <select className="inp" value={form.type} onChange={set('type')}>
              <option value="SHELLY_PLUS_1">Shelly Plus 1 (Gen2)</option>
              <option value="SHELLY_1">Shelly 1 (Gen1)</option>
            </select>
          </label>
          <label>{t('mqttTopic')}<input className="inp mono" dir="ltr" required maxLength={150} placeholder="elhelb/building-1/main-gate" value={form.mqttTopic} onChange={set('mqttTopic')} /></label>
          <div className="two">
            <label>{t('switchId')}<input className="inp" type="number" min="0" max="15" required value={form.switchId} onChange={set('switchId')} /></label>
            <label>{t('sensorInputId')}<input className="inp" type="number" min="0" max="299" required value={form.sensorInputId} onChange={set('sensorInputId')} /></label>
          </div>
          <label>{t('sensorClosedWhen')}
            <select className="inp" value={String(form.sensorClosedWhen)} onChange={set('sensorClosedWhen')}>
              <option value="true">{t('inputOn')}</option>
              <option value="false">{t('inputOff')}</option>
            </select>
          </label>
          <label>{t('buttonInputId')}<input className="inp" type="number" min="0" max="299" placeholder={t('none')} value={form.buttonInputId} onChange={set('buttonInputId')} /></label>
          <div className="err-text" role="alert">{error}</div>
          <div className="btns">
            <button className="btn" disabled={saving}>{t('save')}</button>
            {form.id && <button type="button" className="btn2" onClick={() => setForm(EMPTY)}>{t('cancel')}</button>}
          </div>
          <p className="muted" style={{ margin: 0 }}>{t(form.type === 'SHELLY_1' ? 'shellyHelpGen1' : 'shellyHelp')}</p>
        </form>
      </section>
    </div>
  );
}
