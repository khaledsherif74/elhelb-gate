import { useDispatch, useSelector } from "react-redux";
import { useT } from "../app/i18n";
import { setLang } from "../app/store";
import { useUpdateProfileMutation } from "../app/api";

export default function LanguagePicker() {
  const { t, lang, area } = useT();
  const dispatch = useDispatch();
  const signedIn = useSelector((s) => Boolean(s.auth.user));
  const [updateProfile] = useUpdateProfileMutation();
  const pick = (l) => {
    if (l === lang) return;
    dispatch(setLang({ area, lang: l }));
    if (signedIn) updateProfile({ locale: l }).catch(() => {});
  };
  return (
    <div className="chips" role="radiogroup" aria-label={t("language")}>
      {[
        ["ar", "العربية"],
        ["en", "English"],
      ].map(([l, label]) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={lang === l}
          className={`chip${lang === l ? " on" : ""}`}
          onClick={() => pick(l)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
