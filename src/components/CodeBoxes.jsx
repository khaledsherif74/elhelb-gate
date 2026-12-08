import { useRef } from "react";

export default function CodeBoxes({
  length,
  value,
  onChange,
  onComplete,
  disabled,
  label,
}) {
  const refs = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  const set = (next) => {
    const code = next.join("").slice(0, length);
    onChange(code);
    if (code.length === length && !next.includes("")) onComplete(code);
  };

  const onInput = (i, e) => {
    const d = e.target.value.replace(/\D/g, "");
    if (!d) return;
    if (d.length > 1) return fill(d, i);
    const next = [...digits];
    next[i] = d;
    set(next);
    refs.current[i + 1]?.focus();
  };

  const fill = (text, from = 0) => {
    const next = [...digits];
    text
      .replace(/\D/g, "")
      .slice(0, length - from)
      .split("")
      .forEach((d, k) => (next[from + k] = d));
    set(next);
    refs.current[Math.min(from + text.length, length - 1)]?.focus();
  };

  const onKeyDown = (i, e) => {
    if (e.key !== "Backspace") return;
    e.preventDefault();
    const next = [...digits];
    if (next[i]) next[i] = "";
    else if (i > 0) {
      next[i - 1] = "";
      refs.current[i - 1]?.focus();
    }
    onChange(next.join(""));
  };

  return (
    <div className="code-boxes" dir="ltr">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          className="code-box"
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={label(i + 1)}
          disabled={disabled}
          autoFocus={i === 0}
          onChange={(e) => onInput(i, e)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={(e) => {
            e.preventDefault();
            fill(e.clipboardData.getData("text"));
          }}
        />
      ))}
    </div>
  );
}
