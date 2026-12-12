import { useSearchParams } from "react-router";
import { useT } from "../../app/i18n";
import InvitesPage from "./InvitesPage";
import FamilyPage from "./FamilyPage";

const TABS = [
  { key: "invites", label: "invites" },
  { key: "family", label: "family" },
];

export default function InvitesFamilyPage() {
  const { t } = useT();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "family" ? "family" : "invites";

  return (
    <div className="fam">
      <div
        className="chips"
        role="tablist"
        aria-label={t("invitesFamily")}
        style={{ marginBottom: 12 }}
      >
        {TABS.map((x) => (
          <button
            key={x.key}
            type="button"
            role="tab"
            aria-selected={tab === x.key}
            className={`chip${tab === x.key ? " on" : ""}`}
            onClick={() =>
              setParams(x.key === "invites" ? {} : { tab: x.key }, {
                replace: true,
              })
            }
          >
            {t(x.label)}
          </button>
        ))}
      </div>
      {tab === "family" ? <FamilyPage /> : <InvitesPage />}
    </div>
  );
}
