import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Global keyboard navigation shortcuts (Gmail-style leader-key).
 * Press `g` then `d/l/c/f/p/b` to navigate. `?` opens the help toast.
 * Skipped while typing inside inputs/textareas/contenteditable.
 */
const MAP = {
  d: "/dashboard",
  l: "/lead",
  c: "/clienti",
  f: "/funnel",
  p: "/pagamenti",
  b: "/prenotazioni",
  r: "/reel",
};

function isTypingTarget(el) {
  if (!el) return false;
  const tag = (el.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (el.isContentEditable) return true;
  return false;
}

export default function useKeyboardShortcuts({ enabled = true, onHelp } = {}) {
  const navigate = useNavigate();
  const leaderRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e) => {
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        onHelp?.();
        return;
      }
      if (e.key === "g" || e.key === "G") {
        leaderRef.current = true;
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => (leaderRef.current = false), 1200);
        return;
      }
      if (leaderRef.current) {
        const dest = MAP[e.key.toLowerCase()];
        if (dest) {
          e.preventDefault();
          navigate(dest);
        }
        leaderRef.current = false;
        clearTimeout(timerRef.current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timerRef.current);
    };
  }, [enabled, navigate, onHelp]);
}
