import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Clapperboard, RefreshCw, Link2, AlertTriangle, CheckCircle2 } from "lucide-react";
import useChunkedUpload from "@/hooks/useChunkedUpload";
import { UploadZone } from "@/components/reels/UploadZone";
import { ReelCard } from "@/components/reels/ReelCard";
import { ReelEditor } from "@/components/reels/ReelEditor";
import { ReelCalendar } from "@/components/reels/ReelCalendar";
import { PLATFORMS, REEL_STATUS } from "@/lib/reels";

const FILTERS = [["all", "Tutti"], ...Object.entries(REEL_STATUS).map(([k, v]) => [k, v.label])];

export default function Reels() {
  const [reels, setReels] = useState([]);
  const [profiles, setProfiles] = useState(null);
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);
  const { upload, progress } = useChunkedUpload();

  const load = () => api.get("/reels").then((r) => setReels(r.data)).catch(() => {});
  const loadProfiles = () => api.get("/social/profiles").then((r) => setProfiles(r.data)).catch(() => setProfiles({ configured: false, accounts: [] }));
  useEffect(() => { load(); loadProfiles(); }, []);

  const err = (e) => toast.error(e?.response ? formatApiError(e.response?.data?.detail) : e.message);

  const onFile = async (file) => {
    try {
      const reel = await upload(file);
      toast.success("Video caricato. Aggiungi didascalia e profili.");
      await load();
      setEditing(reel);
    } catch (e) { err(e); }
  };

  const save = async (payload) => {
    try {
      const r = await api.patch(`/reels/${editing.id}`, payload);
      setEditing(r.data); toast.success("Reel salvato."); load();
    } catch (e) { err(e); }
  };

  const publish = async (payload, now) => {
    try {
      const saved = await api.patch(`/reels/${editing.id}`, payload);
      const r = await api.post(`/reels/${saved.data.id}/publish?now=${now}`);
      toast.success(r.data.status === "in_coda" ? "Reel programmato su Ayrshare." : r.data.status === "pubblicato" ? "Reel pubblicato!" : "Reel inviato, in elaborazione.");
      setEditing(null); load();
    } catch (e) { err(e); }
  };

  const quickPublish = async (reel) => {
    setBusy(reel.id);
    try {
      const r = await api.post(`/reels/${reel.id}/publish?now=${!reel.scheduled_at}`);
      toast.success(r.data.status === "in_coda" ? "Reel programmato." : "Reel inviato ai social.");
      load();
    } catch (e) { err(e); } finally { setBusy(null); }
  };

  const remove = async (reel) => {
    if (!confirm("Eliminare questo reel?")) return;
    try { await api.delete(`/reels/${reel.id}`); toast.success("Reel eliminato."); load(); } catch (e) { err(e); }
  };

  const sync = async () => {
    try { await api.post("/reels/sync"); await load(); toast.success("Stati aggiornati."); } catch (e) { err(e); }
  };

  const filtered = useMemo(() => (filter === "all" ? reels : reels.filter((r) => r.status === filter)), [reels, filter]);
  const counts = useMemo(() => reels.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {}), [reels]);

  return (
    <div data-testid="reels-page" className="space-y-6 w-full max-w-7xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">Social</p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50 mt-1 flex items-center gap-3"><Clapperboard className="text-amber-400" size={32} /> Reel & Social.</h1>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">Carica i tuoi Reel, scrivi la didascalia una volta sola e pubblicali o programmali su tutti i profili collegati.</p>
        </div>
        <Button data-testid="reels-sync-btn" variant="outline" onClick={sync} className="border-slate-700 bg-slate-900 text-slate-100 gap-2"><RefreshCw size={16} /> Aggiorna stati</Button>
      </div>

      <section aria-label="Profili collegati" data-testid="social-profiles" className={`rounded-xl border-2 p-4 flex flex-wrap items-center gap-3 ${profiles?.configured ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
        {profiles === null ? <span className="text-sm text-slate-400">Verifica profili…</span> : profiles.configured ? (
          <>
            <CheckCircle2 size={18} className="text-emerald-400" />
            <span className="text-sm font-semibold">Ayrshare collegato{profiles.title ? ` · ${profiles.title}` : ""}</span>
            {profiles.error && <span className="text-xs text-rose-300 flex items-center gap-1"><AlertTriangle size={12} /> {profiles.error}</span>}
            <div className="flex flex-wrap gap-2 ml-auto">
              {profiles.accounts.length === 0 && !profiles.error && <span className="text-xs text-slate-400">Nessun profilo social collegato: aggiungili dalla dashboard Ayrshare.</span>}
              {profiles.accounts.map((a) => { const P = PLATFORMS.find((p) => p.id === a); return P ? <span key={a} data-testid={`social-account-${a}`} className="px-2.5 py-1 rounded-md border text-xs font-bold flex items-center gap-1.5" style={{ borderColor: `${P.color}80`, background: `${P.color}1a` }}><P.icon size={12} style={{ color: P.color }} /> {P.label}</span> : <span key={a} className="px-2.5 py-1 rounded-md border border-slate-700 text-xs">{a}</span>; })}
            </div>
          </>
        ) : (
          <>
            <Link2 size={18} className="text-amber-400" />
            <div className="text-sm">
              <p className="font-semibold">Collega i tuoi social con Ayrshare</p>
              <p className="text-slate-400 text-xs mt-0.5">Aggiungi la chiave <code className="font-mono">AYRSHARE_API_KEY</code> nelle impostazioni del backend (da <span className="font-mono">app.ayrshare.com</span>) e collega Instagram, Facebook e TikTok. Puoi già caricare e preparare i Reel.</p>
            </div>
          </>
        )}
      </section>

      <UploadZone onFile={onFile} progress={progress} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtra reel">
            {FILTERS.map(([k, l]) => (
              <button key={k} role="tab" aria-selected={filter === k} data-testid={`reel-filter-${k}`} onClick={() => setFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold border-2 transition-colors ${filter === k ? "border-amber-500 bg-amber-500/10 text-amber-400" : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"}`}>
                {l}{k !== "all" && counts[k] ? <span className="ml-1.5 font-mono text-xs opacity-70">{counts[k]}</span> : null}
              </button>
            ))}
          </div>
          {filtered.length === 0 && <p data-testid="reels-empty" className="text-slate-400 border-2 border-dashed border-slate-800 rounded-xl p-8 text-center">Nessun reel{filter !== "all" ? " in questo stato" : ""}. Carica il primo video qui sopra.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((r) => <ReelCard key={r.id} reel={r} busy={busy === r.id} onEdit={setEditing} onDelete={remove} onPublish={quickPublish} />)}
          </div>
        </div>
        <ReelCalendar reels={reels} />
      </div>

      <ReelEditor reel={editing} open={!!editing} onClose={() => setEditing(null)} onSave={save} onPublish={publish} connected={profiles?.configured ? profiles.accounts : null} />
    </div>
  );
}
