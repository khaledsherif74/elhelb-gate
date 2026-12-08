export default function Hologram({ open, off }) {
  const a = open ? 72 : 0;
  return (
    <div className={`holo${off ? " off" : ""}`} aria-hidden="true">
      <div className="holo-base" />
      <div className="holo-post" style={{ left: 40 }} />
      <div className="holo-post" style={{ right: 40 }} />
      <div
        className="holo-leaf"
        style={{
          left: 66,
          transformOrigin: "left center",
          transform: `rotateY(${a}deg)`,
        }}
      />
      <div
        className="holo-leaf"
        style={{
          right: 66,
          transformOrigin: "right center",
          transform: `rotateY(${-a}deg)`,
        }}
      />
      <div className="holo-scan" />
    </div>
  );
}
