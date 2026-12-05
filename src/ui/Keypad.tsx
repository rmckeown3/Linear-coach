import type { RefObject } from "react";

const NUMBER = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "/", ".", "⌫"];
const SLOPE = [...NUMBER, "undefined"];
const EQUATION = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "x", "y", "+", "-", "=", "(", ")", "/", ".", "⌫"];

export function Keypad({
  kind,
  inputRef,
  value,
  onChange,
}: {
  kind: "number" | "slope" | "equation";
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
}) {
  const keys = kind === "equation" ? EQUATION : kind === "slope" ? SLOPE : NUMBER;

  function insert(key: string) {
    const el = inputRef.current;
    if (key === "undefined") {
      onChange("undefined");
      return;
    }
    if (!el) {
      onChange(key === "⌫" ? value.slice(0, -1) : value + key);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = key === "⌫" ? value.slice(0, Math.max(0, start - (start === end ? 1 : 0))) + value.slice(end) : value.slice(0, start) + key + value.slice(end);
    const caret = key === "⌫" ? Math.max(0, start - (start === end ? 1 : 0)) : start + key.length;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  }

  return (
    <div className={`keypad ${kind}`}>
      {keys.map((key) => (
        <button key={key} type="button" className={key === "undefined" ? "wide" : ""} onClick={() => insert(key)}>
          {key === "-" ? "−" : key}
        </button>
      ))}
    </div>
  );
}
