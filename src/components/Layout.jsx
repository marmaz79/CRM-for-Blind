import React, { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  LayoutDashboard, Users, KanbanSquare, GitBranch, CreditCard,
  CalendarClock, LogOut, Contrast, Menu, X, Keyboard, Clapperboard,
  Mail,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import useKeyboardShortcuts from "@/hooks/useKeyboardShortcuts";
import KeyboardShortcutsModal from "@/components/KeyboardShortcutsModal";

const nav = [
  { to: "/dashboard",        label: "Dashboard",       icon: LayoutDashboard, key: "d", testid: "nav-dashboard" },
  { to: "/clienti",          label: "Clienti",         icon: Users,           key: "c", testid: "nav-customers" },
  { to: "/lead",             label: "Lead Pipeline",   icon: KanbanSquare,    key: "l", testid: "nav-leads" },
  { to: "/email-marketing",  label: "Email Marketing", icon: Mail,            key: "e", testid: "nav-email-marketing" },
  { to: "/funnel",           label: "Funnel Builder",  icon: GitBranch,       key: "f", testid: "nav-funnel" },
  { to: "/pagamenti",        label: "Pagamenti",       icon: CreditCard,      key: "p", testid: "nav-payments" },
  { to: "/prenotazioni",     label: "Consulenze",      icon: CalendarClock,   key: "b", testid: "nav-bookings" },
  { to: "/reel",             label: "Reel & Social",   icon: Clapperboard,    key: "r", testid: "nav-reels" },
  { to: "/scorciatoie",      label: "Guida Scorciatoie", icon: Keyboard,       key: "s", testid: "nav-shortcuts" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const nav_ = useNavigate();
  const [open, setOpen] = useState(false);
  const [hc, setHc] = useState(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [leaderActive, setLeaderActive] = useState(false);

  useKeyboardShortcuts({
    onHelp: () => setIsShortcutsModalOpen(true),
    onToggleContrast: () => setHc((v) => !v),
    onLeaderChange: setLeaderActive,
  });

  useEffect(() => {
    document.documentElement.classList.toggle("high-contrast", hc);
  }, [hc]);

  const handleLogout = async () => {
    await logout();
    nav_("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 grain">
      <div className="relative z-10 flex min-h-screen">
        <aside
          role="navigation"
          aria-label="Navigazione principale"
          className={`${
            open ? "translate-x-0" : "-translate-x-full"
          } lg:translate-x-0 fixed lg:sticky top-0 left-0 z-40 h-screen w-72 bg-slate-900/95 border-r-2 border-slate-800 backdrop-blur transition-transform duration-200 flex flex-col`}
        >
          <div className="px-6 py-7 border-b border-slate-800 flex items-center justify-between">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.25em] text-amber-500">
                Nexus
              </p>
              <h1 className="font-display text-2xl font-extrabold text-slate-50">
                CRM.
              </h1>
            </div>
            <button
              data-testid="close-sidebar-btn"
              className="lg:hidden text-slate-400 hover:text-slate-100 p-2"
              onClick={() => setOpen(false)}
              aria-label="Chiudi navigazione"
            >
              <X size={20} />
            </button>
          </div>
          <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Sezioni">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                data-testid={n.testid}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-sm transition-colors border-l-4 ${
                    isActive
                      ? "bg-slate-800/80 border-amber-500 text-amber-400"
                      : "border-transparent text-slate-300 hover:bg-slate-800/50 hover:text-slate-100"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <n.icon size={18} aria-hidden="true" />
                    <span className="flex-1">{n.label}</span>
                    <kbd
                      aria-hidden="true"
                      className="font-mono text-[10px] text-slate-500 border border-slate-700 rounded px-1.5 py-0.5"
                    >
                      g {n.key}
                    </kbd>
                    {isActive && <span className="sr-only">(pagina corrente)</span>}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="p-4 border-t border-slate-800 space-y-3">
            <div className="text-xs text-slate-400">
              <p className="uppercase tracking-widest">Account</p>
              <p
                data-testid="current-user-email"
                className="text-slate-100 font-semibold truncate"
              >
                {user?.email}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              data-testid="shortcuts-btn"
              onClick={() => setIsShortcutsModalOpen(true)}
              className="w-full justify-start gap-2 border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100"
              aria-label="Mostra guida rapida scorciatoie tastiera"
            >
              <Keyboard size={16} /> Scorciatoie tastiera
            </Button>
            <Button
              variant="outline"
              size="sm"
              data-testid="high-contrast-toggle"
              onClick={() => setHc((v) => !v)}
              className="w-full justify-start gap-2 border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100"
              aria-pressed={hc}
              aria-label="Attiva o disattiva modalità alto contrasto"
            >
              <Contrast size={16} />
              {hc ? "Alto contrasto ON" : "Alto contrasto"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              data-testid="logout-btn"
              onClick={handleLogout}
              className="w-full justify-start gap-2 border-slate-700 bg-slate-900 hover:bg-rose-950/50 hover:text-rose-300 text-slate-100"
            >
              <LogOut size={16} /> Esci
            </Button>
          </div>
        </aside>

        {/* Mobile backdrop overlay */}
        {open && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-35 lg:hidden transition-opacity"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
        )}

        <div className="flex-1 min-w-0 layout-content-wrapper flex flex-col items-center">
          <header
            role="banner"
            className="lg:hidden fixed top-0 left-0 right-0 z-30 h-14 bg-slate-950/95 border-b border-slate-800 px-4 flex items-center justify-between backdrop-blur shadow-md"
          >
            <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
              <button
                data-testid="open-sidebar-btn"
                onClick={() => setOpen(true)}
                className="p-2 text-slate-300 hover:text-white transition-colors"
                aria-label="Apri navigazione"
              >
                <Menu size={22} />
              </button>
              <p className="font-display font-bold text-lg text-white">Nexus CRM</p>
              <span className="w-9" />
            </div>
          </header>
          <main
            id="main"
            role="main"
            className="pt-20 lg:pt-8 p-4 md:p-8 max-w-7xl w-full mx-auto"
            aria-live="polite"
          >
            <Outlet />
          </main>
        </div>
      </div>

      {/* Floating Leader Key Indicator */}
      {leaderActive && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed bottom-6 right-6 z-50 bg-slate-900 border-2 border-amber-500 text-amber-300 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in zoom-in-95"
        >
          <kbd className="px-2 py-0.5 rounded bg-slate-950 border border-amber-500 font-mono text-amber-400">g</kbd>
          <span>Modalità "Vai a": premi una lettera (d, c, l, e, f, p, b, r, s, h)</span>
        </div>
      )}

      {/* Shortcuts Quick Modal */}
      <KeyboardShortcutsModal
        open={isShortcutsModalOpen}
        onOpenChange={setIsShortcutsModalOpen}
      />
    </div>
  );
}
