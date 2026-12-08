import { useState } from "react";
import { useSelector } from "react-redux";
import {
  useGetSettingsQuery,
  useSetSettingMutation,
  useResetSettingMutation,
  useGetRulesQuery,
  useSaveRuleMutation,
  useResetRuleMutation,
  useGetTemplatesQuery,
  useSaveTemplateMutation,
  useGetPermissionsQuery,
  useSetPermissionMutation,
} from "../../app/api";
import { useT } from "../../app/i18n";
import useAdminBuilding from "../../components/useAdminBuilding";

const HHMM = /^\d\d:\d\d$/;
const COLOR = /^#[0-9a-f]{6}$/i;
const ENUMS = { "i18n.defaultLocale": ["ar", "en"] };
const subKeys = (o) =>
  Object.keys(o).sort((a, b) =>
    a === "enabled" ? -1 : b === "enabled" ? 1 : a.localeCompare(b),
  );
const GROUPS = [
  "branding",
  "i18n",
  "email",
  "otp",
  "auth",
  "policy",
  "family",
  "access",
  "quietHours",
  "device",
  "gate",
  "alert",
];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const errMsg = (e) => {
  const d = e?.data?.details?.[0];
  return d ? `${d.path}: ${d.message}` : e?.data?.message || (e ? "Error" : "");
};

const showValue = (v, t) =>
  typeof v === "boolean"
    ? t(v ? "sub_enabled" : "off")
    : v && typeof v === "object"
      ? subKeys(v)
          .map((k) => showValue(v[k], t))
          .join(" · ")
      : String(v);

function Switch({ on, label, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={`switch${on ? " on" : ""}`}
      onClick={() => onChange(!on)}
    >
      <span className="knob" />
    </button>
  );
}

function ValueInput({ k, value, def, onChange, label, disabled, t }) {
  if (typeof def === "boolean")
    return (
      <Switch
        on={value}
        label={label}
        onChange={onChange}
        disabled={disabled}
      />
    );
  if (typeof def === "number")
    return (
      <input
        className="inp set-num"
        type="number"
        aria-label={label}
        disabled={disabled}
        value={value}
        onChange={(e) =>
          onChange(e.target.value === "" ? "" : Number(e.target.value))
        }
      />
    );
  if (typeof def === "string") {
    if (ENUMS[k])
      return (
        <select
          className="inp set-num"
          aria-label={label}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {ENUMS[k].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    if (HHMM.test(def))
      return (
        <input
          className="inp set-num"
          type="time"
          aria-label={label}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    if (COLOR.test(def))
      return (
        <input
          className="set-color"
          type="color"
          aria-label={label}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    return (
      <input
        className="inp"
        aria-label={label}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  if (def && typeof def === "object" && !Array.isArray(def)) {
    return (
      <div className="set-obj">
        {subKeys(def).map((sub) => (
          <label key={sub}>
            <span className="muted">{t(`sub_${sub}`)}</span>
            <ValueInput
              k={`${k}.${sub}`}
              value={value[sub]}
              def={def[sub]}
              label={`${label} ${t(`sub_${sub}`)}`}
              t={t}
              disabled={disabled}
              onChange={(v) => onChange({ ...value, [sub]: v })}
            />
          </label>
        ))}
      </div>
    );
  }
  return <code>{JSON.stringify(value)}</code>;
}

function SettingRow({ s, buildingId, canEditGlobal, t }) {
  const inBuilding = Boolean(buildingId);
  const current = inBuilding ? (s.override ?? s.global) : s.global;
  const [draft, setDraft] = useState(current);
  const [save, { isLoading, error }] = useSetSettingMutation();
  const [reset, { isLoading: resetting }] = useResetSettingMutation();
  const editable = inBuilding ? s.overridable : canEditGlobal;
  const dirty = !same(draft, current);
  const label = t(`set_${s.key}`);
  return (
    <li className="set-row">
      <div className="set-label">
        <div title={s.key}>{label}</div>
        {inBuilding && s.override != null && (
          <span className="pill pill-gold">{t("overridden")}</span>
        )}
        {inBuilding && s.override != null && (
          <div className="muted set-key">
            {t("defaultIs", { v: showValue(s.global, t) })}
          </div>
        )}
      </div>
      <div className="set-edit">
        <ValueInput
          k={s.key}
          value={draft}
          def={s.global}
          label={label}
          t={t}
          disabled={!editable}
          onChange={setDraft}
        />
        {editable && dirty && (
          <button
            className="btn2"
            disabled={isLoading}
            onClick={() => save({ key: s.key, buildingId, value: draft })}
          >
            {t("save")}
          </button>
        )}
        {inBuilding && s.override != null && (
          <button
            className="btn2"
            disabled={resetting}
            onClick={() =>
              reset({ key: s.key, buildingId })
                .unwrap()
                .then(() => setDraft(s.global))
                .catch(() => {})
            }
          >
            {t("useDefault")}
          </button>
        )}
      </div>
      {error && <div className="err-text">{errMsg(error)}</div>}
    </li>
  );
}

function GeneralTab({ buildingId, canEditGlobal, t }) {
  const { data = [], isLoading } = useGetSettingsQuery(buildingId);
  if (isLoading) return <div className="muted">{t("loading")}</div>;
  const rows = buildingId ? data.filter((s) => s.overridable) : data;
  const groups = {};
  for (const s of rows) (groups[s.key.split(".")[0]] ||= []).push(s);
  return Object.entries(groups)
    .sort(([a], [b]) => GROUPS.indexOf(a) - GROUPS.indexOf(b))
    .map(([g, list]) => (
      <section key={g} className="card">
        <div className="gold" style={{ fontWeight: 600 }}>
          {t(`grp_${g}`)}
        </div>
        <ul className="set-list">
          {list.map((s) => (
            <SettingRow
              key={`${buildingId || 0}:${s.key}:${JSON.stringify(s.override ?? s.global)}`}
              s={s}
              buildingId={buildingId}
              canEditGlobal={canEditGlobal}
              t={t}
            />
          ))}
        </ul>
      </section>
    ));
}

const CHANNELS = ["IN_APP", "EMAIL"];
const ROLES = ["SUPER_ADMIN", "BUILDING_ADMIN", "RESIDENT", "FAMILY"];
const toggle = (list, x) =>
  list.includes(x) ? list.filter((y) => y !== x) : [...list, x];

function RuleCard({ r, buildingId, canEditGlobal, t }) {
  const inBuilding = Boolean(buildingId);
  const cur = (inBuilding && r.override) || r.global;
  const pick = (x) => ({
    channels: x.channels,
    roles: x.roles,
    severity: x.severity,
    enabled: x.enabled,
  });
  const [d, setD] = useState(pick(cur));
  const [save, { isLoading, error }] = useSaveRuleMutation();
  const [reset, { isLoading: resetting }] = useResetRuleMutation();
  const editable = inBuilding || canEditGlobal;
  return (
    <section className="card">
      <div className="set-rule-head">
        <div>
          <div style={{ fontWeight: 700 }} title={r.event}>
            {t(`rule_${r.event}`)}
          </div>
        </div>
        {inBuilding && r.override && (
          <span className="pill pill-gold">{t("overridden")}</span>
        )}
        <Switch
          on={d.enabled}
          label={t("enabled")}
          disabled={!editable}
          onChange={(v) => setD({ ...d, enabled: v })}
        />
      </div>
      <div className="set-rule-grid">
        <span className="muted">{t("channels")}</span>
        <div className="chips">
          {CHANNELS.map((c) => (
            <button
              key={c}
              disabled={!editable}
              className={`chip${d.channels.includes(c) ? " on" : ""}`}
              aria-pressed={d.channels.includes(c)}
              onClick={() => setD({ ...d, channels: toggle(d.channels, c) })}
            >
              {t(`ch_${c}`)}
            </button>
          ))}
        </div>
        <span className="muted">{t("recipients")}</span>
        <div className="chips">
          {ROLES.map((x) => (
            <button
              key={x}
              disabled={!editable}
              className={`chip${d.roles.includes(x) ? " on" : ""}`}
              aria-pressed={d.roles.includes(x)}
              onClick={() => setD({ ...d, roles: toggle(d.roles, x) })}
            >
              {t(`role_${x}`)}
            </button>
          ))}
        </div>
        <span className="muted">{t("severity")}</span>
        <select
          className="inp set-num"
          aria-label={t("severity")}
          disabled={!editable}
          value={d.severity}
          onChange={(e) => setD({ ...d, severity: e.target.value })}
        >
          {["INFO", "WARNING", "CRITICAL"].map((s) => (
            <option key={s} value={s}>
              {t(`sev${s}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="set-edit" style={{ marginTop: 12 }}>
        {editable && !same(d, pick(cur)) && (
          <button
            className="btn2"
            disabled={isLoading}
            onClick={() => save({ event: r.event, buildingId, ...d })}
          >
            {inBuilding && !r.override ? t("saveForBuilding") : t("save")}
          </button>
        )}
        {inBuilding && r.override && (
          <button
            className="btn2"
            disabled={resetting}
            onClick={() =>
              reset({ event: r.event, buildingId })
                .unwrap()
                .then(() => setD(pick(r.global)))
                .catch(() => {})
            }
          >
            {t("useDefault")}
          </button>
        )}
      </div>
      {error && <div className="err-text">{errMsg(error)}</div>}
    </section>
  );
}

function RulesTab({ buildingId, canEditGlobal, t }) {
  const { data = [], isLoading } = useGetRulesQuery(buildingId);
  if (isLoading) return <div className="muted">{t("loading")}</div>;
  return (
    <>
      <div className="muted">{t("rulesHelp")}</div>
      {data.map((r) => (
        <RuleCard
          key={`${buildingId || 0}:${r.event}:${JSON.stringify(r.override || r.global)}`}
          r={r}
          buildingId={buildingId}
          canEditGlobal={canEditGlobal}
          t={t}
        />
      ))}
    </>
  );
}

function TemplateCard({ tpl, t }) {
  const [d, setD] = useState({ subject: tpl.subject || "", body: tpl.body });
  const [save, { isLoading, error, isSuccess }] = useSaveTemplateMutation();
  const vars = [
    ...new Set((tpl.subject + " " + tpl.body).match(/\{\{\w+\}\}/g) || []),
  ];
  const dirty = d.subject !== (tpl.subject || "") || d.body !== tpl.body;
  return (
    <div className="set-tpl" dir={tpl.locale === "ar" ? "rtl" : "ltr"}>
      <div className="muted set-key">
        {tpl.locale === "ar" ? "العربية" : "English"} · {t(`ch_${tpl.channel}`)}
      </div>
      <input
        className="inp"
        aria-label={`${tpl.key} ${tpl.locale} ${t("subject")}`}
        value={d.subject}
        onChange={(e) => setD({ ...d, subject: e.target.value })}
      />
      <textarea
        className="inp set-body"
        aria-label={`${tpl.key} ${tpl.locale} ${t("body")}`}
        value={d.body}
        onChange={(e) => setD({ ...d, body: e.target.value })}
      />
      <div className="set-edit">
        <span className="muted set-key" dir="ltr">
          {vars.join(" ")}
        </span>
        {dirty && (
          <button
            className="btn2"
            disabled={isLoading}
            onClick={() =>
              save({ id: tpl.id, subject: d.subject || null, body: d.body })
            }
          >
            {t("save")}
          </button>
        )}
        {isSuccess && !dirty && <span className="ok-text">{t("saved")}</span>}
      </div>
      {error && <div className="err-text">{errMsg(error)}</div>}
    </div>
  );
}

function TemplatesTab({ t }) {
  const { data = [], isLoading } = useGetTemplatesQuery();
  if (isLoading) return <div className="muted">{t("loading")}</div>;
  const groups = {};
  for (const x of data) (groups[x.key] ||= []).push(x);
  return (
    <>
      <div className="muted">{t("templatesHelp")}</div>
      {Object.entries(groups).map(([key, list]) => (
        <section key={key} className="card">
          <div className="gold" style={{ fontWeight: 600 }}>
            <span title={key}>{t(`tpl_${key}`)}</span>
          </div>
          <div className="set-tpls">
            {list.map((tpl) => (
              <TemplateCard
                key={`${tpl.id}:${tpl.updatedAt}`}
                tpl={tpl}
                t={t}
              />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function PermissionsTab({ t }) {
  const { data, isLoading } = useGetPermissionsQuery();
  const [setPerm, { isLoading: saving, error }] = useSetPermissionMutation();
  if (isLoading || !data) return <div className="muted">{t("loading")}</div>;
  return (
    <section className="card">
      <div className="muted" style={{ marginBottom: 8 }}>
        {t("permsHelp")}
      </div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>{t("permission")}</th>
              {data.roles.map((r) => (
                <th key={r} style={{ textAlign: "center" }}>
                  {t(`role_${r}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.permissions.map((p) => (
              <tr key={p}>
                <td>
                  <div title={p}>{t(`perm_${p}`)}</div>
                </td>
                {data.roles.map((r) => {
                  const on = data.grants[r].includes(p);
                  return (
                    <td key={r} style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        className="set-check"
                        aria-label={`${r} ${p}`}
                        checked={on}
                        disabled={r === "SUPER_ADMIN" || saving}
                        onChange={() =>
                          setPerm({ role: r, permission: p, granted: !on })
                        }
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {error && <div className="err-text">{errMsg(error)}</div>}
    </section>
  );
}

export default function SettingsPage() {
  const { t } = useT();
  const role = useSelector((s) => s.auth.user.role);
  const isSuper = role === "SUPER_ADMIN";
  const { building } = useAdminBuilding();
  const [tab, setTab] = useState("general");
  const [scope, setScope] = useState(isSuper ? "global" : "building");
  const buildingId = scope === "building" ? building?.id : undefined;
  const tabs = [
    "general",
    "rules",
    ...(isSuper ? ["templates", "permissions"] : []),
  ];
  const scoped = tab === "general" || tab === "rules";

  return (
    <div className="set-page">
      <section className="card set-bar">
        <div className="h">{t("settingsTitle")}</div>
        <div className="chips" role="tablist">
          {tabs.map((x) => (
            <button
              key={x}
              role="tab"
              aria-selected={tab === x}
              className={`chip${tab === x ? " on" : ""}`}
              onClick={() => setTab(x)}
            >
              {t(`tab_${x}`)}
            </button>
          ))}
        </div>
        {scoped && isSuper && (
          <div className="chips" role="radiogroup" aria-label={t("scope")}>
            <button
              role="radio"
              aria-checked={scope === "global"}
              className={`chip${scope === "global" ? " on" : ""}`}
              onClick={() => setScope("global")}
            >
              {t("scopeGlobal")}
            </button>
            <button
              role="radio"
              aria-checked={scope === "building"}
              disabled={!building}
              className={`chip${scope === "building" ? " on" : ""}`}
              onClick={() => setScope("building")}
            >
              {building
                ? t("scopeBuilding", { name: building.name })
                : t("pickBuilding")}
            </button>
          </div>
        )}
        {scoped && (
          <div className="muted">
            {buildingId ? t("scopeBuildingHelp") : t("scopeGlobalHelp")}
          </div>
        )}
      </section>
      {scoped && scope === "building" && !building ? (
        <div className="card">{t("pickBuilding")}</div>
      ) : (
        <>
          {tab === "general" && (
            <GeneralTab buildingId={buildingId} canEditGlobal={isSuper} t={t} />
          )}
          {tab === "rules" && (
            <RulesTab buildingId={buildingId} canEditGlobal={isSuper} t={t} />
          )}
          {tab === "templates" && <TemplatesTab t={t} />}
          {tab === "permissions" && <PermissionsTab t={t} />}
        </>
      )}
    </div>
  );
}
