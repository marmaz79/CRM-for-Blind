import React, { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  KanbanSquare,
  GitBranch,
  CalendarClock,
  LogOut,
  Contrast,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, testid: "nav-dashboard" },
  { to: "/clienti", label: "Clienti", icon: Users, testid: "nav-customers" },
  { to: "/lead", label: "Lead Pipeline", icon: KanbanSquare, testid: "nav-leads" },
  { to: "/funnel", label: "Funnel Builder", icon: GitBranch, testid: "nav-funnel" },
  { to: "/prenotazioni", label: "Consulenze", icon: CalendarClock, testid: "nav-bookings" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const nav_ = useNavigate();
  const [open, setOpen] = useState(false);
  const [hc, setHc] = useState(false);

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
          <nav className="flex-1 px-3 py-5 space-y-1">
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
                <n.icon size={18} aria-hidden="true" />
                <span>{n.label}</span>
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
              data-testid="high-contrast-toggle"
              onClick={() => setHc((v) => !v)}
              className="w-full justify-start gap-2 border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100"
              aria-pressed={hc}
              aria-label="Attiva/disattiva modalità alto contrasto"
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

        <div className="flex-1 min-w-0">
          <header
            role="banner"
            className="lg:hidden sticky top-0 z-30 bg-slate-950/95 border-b border-slate-800 px-4 py-3 flex items-center justify-between backdrop-blur"
          >
            <button
              data-testid="open-sidebar-btn"
              onClick={() => setOpen(true)}
              className="p-2 text-slate-300"
              aria-label="Apri navigazione"
            >
              <Menu size={22} />
            </button>
            <p className="font-display font-bold text-lg">Nexus CRM</p>
            <span className="w-9" />
          </header>
          <main
            id="main"
            role="main"
            className="p-4 md:p-8 max-w-7xl mx-auto"
            aria-live="polite"
          >
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
