import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

export const KEYBOARD_SHORTCUTS_MAP = {
  d: { path: "/dashboard", label: "Dashboard", desc: "Panoramica commerciale e metriche generali" },
  c: { path: "/clienti", label: "Clienti", desc: "Anagrafica contatti e aziende CRM" },
  l: { path: "/lead", label: "Lead Pipeline", desc: "Bacheca Kanban trattative ed opportunità" },
  e: { path: "/email-marketing", label: "Email Marketing", desc: "Sequenze newsletter e automazioni" },
  f: { path: "/funnel", label: "Funnel Builder", desc: "Percorsi di conversione e landing page" },
  p: { path: "/pagamenti", label: "Pagamenti", desc: "Transazioni, checkout e fatture" },
  b: { path: "/prenotazioni", label: "Consulenze", desc: "Calendario prenotazioni call e appuntamenti" },
  r: { path: "/reel", label: "Reel & Social", desc: "Script video verticali e contenuti social" },
  s: { path: "/scorciatoie", label: "Guida Scorciatoie", desc: "Sezione esplicativa di tutte le scorciatoie" },
  h: { path: "/", label: "Home", desc: "Pagina pubblica di presentazione" },
};

export const GLOBAL_ACTIONS = [
  { key: "?", alt: "Shift + /", label: "Guida Rapida Scorciatoie", desc: "Apre la finestra modale interattiva delle scorciatoie" },
  { key: "Alt + c", alt: "c", label: "Modalità Alto Contrasto", desc: "Attiva o disattiva il tema visivo ad altissimo contrasto (WCAG AAA)" },
  { key: "Alt + 1", alt: "Alt + 1", label: "Salta al Contenuto", desc: "Porta immediatamente il focus sulla parte centrale della pagina (#main)" },
  { key: "Esc", alt: "Escape", label: "Chiudi Finestre", desc: "Chiude menu laterale mobile, finestre modali o dialoghi attivi" },
  { key: "Tab", alt: "Shift + Tab", label: "Navigazione Sequenziale", desc: "Sposta il focus sul controllo successivo o precedente" },
];

function isTypingTarget(el) {
  if (!el) return false;
  const tag = (el.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (el.isContentEditable) return true;
  return false;
}

export default function useKeyboardShortcuts({
  enabled = true,
  onHelp,
  onToggleContrast,
  onLeaderChange,
} = {}) {
  const navigate = useNavigate();
  const leaderRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;

    const onKey = (e) => {
      // Ignore if user is currently typing in an input field
      if (isTypingTarget(e.target)) {
        if (e.key === "Escape") {
          e.target.blur();
        }
        return;
      }

      // Alt + C: Toggle high contrast mode
      if (e.altKey && (e.key === "c" || e.key === "C")) {
        e.preventDefault();
        onToggleContrast?.();
        return;
      }

      // Alt + 1: Skip directly to main content landmark
      if (e.altKey && e.key === "1") {
        e.preventDefault();
        const main = document.getElementById("main");
        if (main) {
          main.focus();
          main.scrollIntoView({ behavior: "smooth" });
        }
        return;
      }

      // If user holds Ctrl or Meta (Command), let browser handle it
      if (e.metaKey || e.ctrlKey) return;

      // ? or Shift + /: Open shortcuts help
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        onHelp?.();
        return;
      }

      // 'g' leader key initiation (Gmail style)
      if (!leaderRef.current && (e.key === "g" || e.key === "G")) {
        leaderRef.current = true;
        onLeaderChange?.(true);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          leaderRef.current = false;
          onLeaderChange?.(false);
        }, 1500);
        return;
      }

      // When leader key is active, match second key
      if (leaderRef.current) {
        const key = e.key.toLowerCase();
        const shortcut = KEYBOARD_SHORTCUTS_MAP[key];

        if (shortcut) {
          e.preventDefault();
          navigate(shortcut.path);
        }

        leaderRef.current = false;
        onLeaderChange?.(false);
        clearTimeout(timerRef.current);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timerRef.current);
    };
  }, [enabled, navigate, onHelp, onToggleContrast, onLeaderChange]);
}
