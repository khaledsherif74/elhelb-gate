import { useDispatch } from "react-redux";
import { useT } from "../app/i18n";
import { toggleLang } from "../app/store";
import useBranding from "./useBranding";
import "../styles/auth.css";

export default function AuthCard({ title, children }) {
  const { t, lang, area } = useT();
  const brand = useBranding();
  const dispatch = useDispatch();
  return (
    <div className="auth-page">
      <button
        className="lang-btn auth-lang"
        onClick={() => dispatch(toggleLang(area))}
      >
        {lang === "ar" ? "EN" : "ع"}
      </button>
      <main className="auth-card">
        <img className="auth-logo" src={brand.logoUrl} alt="" />
        <div className="brand-name">{brand.name}</div>
        <div className="brand-sub">{brand.tagline}</div>
        <h1 className="auth-title">{title}</h1>
        {children}
      </main>
    </div>
  );
}

export const errorText = (t, e, map = {}) => {
  if (!e) return "";
  if (e.status === "FETCH_ERROR") return t("network");
  if (e.status === 429)
    return e.data?.details?.retryAfter
      ? t("tooMany", { s: e.data.details.retryAfter })
      : t("tooManyCodes");
  return map[e.status] ? t(map[e.status]) : t("generic");
};
