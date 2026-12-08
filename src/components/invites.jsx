const COLORS = {
  ACTIVE: ["#12402C", "#5BE08F"],
  USED: ["#2A3A32", "#B5CCBE"],
  REVOKED: ["#4A1E1E", "#F0A0A0"],
  EXPIRED: ["#2A3A32", "#B5CCBE"],
};

export function InviteStatus({ status, t }) {
  const [bg, fg] = COLORS[status] || COLORS.EXPIRED;
  return (
    <span className="pill" style={{ background: bg, color: fg }}>
      {t(`inv${status}`)}
    </span>
  );
}

export const copyText = (text) =>
  navigator.clipboard?.writeText(text).then(
    () => true,
    () => false,
  ) ?? Promise.resolve(false);

export const DURATIONS = [1, 24, 168];
