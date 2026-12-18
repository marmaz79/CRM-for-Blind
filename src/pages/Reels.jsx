import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Clapperboard,
  RefreshCw,
  Link2,
  Unlink,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Save,
  UserCircle2,
  Copy,
} from "lucide-react";
import useChunkedUpload from "@/hooks/useChunkedUpload";
import { UploadZone } from "@/components/reels/UploadZone";
import { ReelCard } from "@/components/reels/ReelCard";
import { ReelEditor } from "@/components/reels/ReelEditor";
import { ReelCalendar } from "@/components/reels/ReelCalendar";
import { PLATFORMS, REEL_STATUS } from "@/lib/reels";

const FILTERS = [["all", "Tutti"], ...Object.entries(REEL_STATUS).map(([k, v]) => [k, v.label])];
const META_DEVELOPERS_URL = "https://developers.facebook.com/apps/";

export default function Reels() {
  const [reels, setReels] = useState([]);
  const [profiles, setProfiles] = useState(null);
  const [authorProfiles, setAuthorProfiles] = useState([]);
  const [savingProfiles, setSavingProfiles] = useState(false);
  const [connectingMeta, setConnectingMeta] = useState(false);
  const [disconnectingMeta, setDisconnectingMeta] = useState(false);
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);
  const { upload, progress } = useChunkedUpload();

  const popupRef = useRef(null);
  const pollTimerRef = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const load = useCallback(() => api.get("/reels").then((r) => setReels(r.data)).catch(() => {}), []);

  const loadProfiles = useCallback(async (showToast = false) => {
    try {
      const r = await api.get("/social/profiles");
      setProfiles(r.data);
      if (Array.isArray(r.data?.author_profiles)) {
        setAuthorProfiles(r.data.author_profiles);
      }
      if (showToast) {
        toast.success(
          r.data?.connected
            ? `Meta API collegate: ${r.data.accounts?.length || 0} canali attivi (Facebook / Instagram).`
            : "Account Meta non ancora collegato."
        );
      }
      return r.data;
    } catch {
      const fallback = {
        provider: "meta",
        app_configured: false,
        configured: false,
        connected: false,
        accounts: [],
      };
      setProfiles(fallback);
      return fallback;
    }
  }, []);

  useEffect(() => {
    load();
    loadProfiles();
  }, [load, loadProfiles]);

  // Listen for same-origin postMessage from Meta OAuth popup callback
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
        stopPolling();
        popupRef.current = null;
        setConnectingMeta(false);
        toast.success("Facebook e Instagram collegati tramite API Meta!");
        loadProfiles();
      } else if (event.data?.type === "OAUTH_AUTH_ERROR") {
        stopPolling();
        popupRef.current = null;
        setConnectingMeta(false);
        toast.error(event.data?.error || "Collegamento Meta non riuscito.");
      }
    };
    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      stopPolling();
    };
  }, [loadProfiles, stopPolling]);

  const err = (e) => toast.error(e?.response ? formatApiError(e.response?.data?.detail) : e.message);

  const handleConnectMeta = async () => {
    setConnectingMeta(true);
    try {
      const r = await api.get("/auth/meta/url");
      const authUrl = r.data?.url;
      if (!authUrl) throw new Error("URL di autorizzazione Meta non disponibile.");

      const popup = window.open(authUrl, "meta_oauth_popup", "width=640,height=720");
      if (!popup) {
        setConnectingMeta(false);
        toast.error("Consenti i popup nel browser per collegare Facebook e Instagram.");
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnectingMeta(false);
        const status = await loadProfiles();
        if (status?.connected) {
          toast.success("Facebook e Instagram collegati!");
        }
      }, 500);
    } catch (e) {
      setConnectingMeta(false);
      err(e);
    }
  };

  const handleDisconnectMeta = async () => {
    setDisconnectingMeta(true);
    try {
      await api.post("/auth/meta/disconnect");
      toast.success("Collegamento Meta disconnesso.");
      await loadProfiles();
    } catch (e) {
      err(e);
    } finally {
      setDisconnectingMeta(false);
    }
  };

  const handleSelectMetaPage = async (pageId) => {
    try {
      await api.post("/social/meta/select-page", { page_id: pageId });
      await loadProfiles();
      toast.success("Pagina Facebook attiva aggiornata.");
    } catch (e) {
      err(e);
    }
  };

  const onFile = async (file) => {
    try {
      const reel = await upload(file);
      toast.success("Video caricato. Aggiungi didascalia e scegli Facebook / Instagram.");
      await load();
      setEditing(reel);
    } catch (e) { err(e); }
  };

  const save = async (payload) => {
    try {
      const r = await api.patch(`/reels/${editing.id}`, payload);
      setEditing(r.data);
      toast.success("Reel salvato.");
      load();
    } catch (e) { err(e); }
  };

  const publish = async (payload, now) => {
    try {
      const saved = await api.patch(`/reels/${editing.id}`, payload);
      const r = await api.post(`/reels/${saved.data.id}/publish?now=${now}`);
      toast.success(
        r.data.status === "in_coda"
          ? "Reel programmato su Facebook."
          : r.data.status === "pubblicato"
          ? "Reel pubblicato tramite API Meta!"
          : "Reel inviato a Instagram, in elaborazione."
      );
      setEditing(null);
      load();
    } catch (e) { err(e); }
  };

  const quickPublish = async (reel) => {
    setBusy(reel.id);
    try {
      const r = await api.post(`/reels/${reel.id}/publish?now=${!reel.scheduled_at}`);
      toast.success(
        r.data.status === "in_coda"
          ? "Reel programmato."
          : r.data.status === "in_elaborazione"
          ? "Reel in elaborazione su Instagram."
          : "Reel pubblicato su Facebook/Instagram."
      );
      load();
    } catch (e) { err(e); } finally { setBusy(null); }
  };

  const remove = async (reel) => {
    if (!confirm("Eliminare questo reel?")) return;
    try {
      await api.delete(`/reels/${reel.id}`);
      toast.success("Reel eliminato.");
      load();
    } catch (e) { err(e); }
  };

  const sync = async () => {
    try {
      await api.post("/reels/sync");
      await Promise.all([load(), loadProfiles()]);
      toast.success("Stati e profili aggiornati.");
    } catch (e) { err(e); }
  };

  const updateAuthorProfileField = (platform, field, value) => {
    setAuthorProfiles((prev) =>
      prev.map((item) => (item.platform === platform ? { ...item, [field]: value } : item))
    );
  };

  const saveAuthorProfiles = async (e) => {
    e.preventDefault();
    setSavingProfiles(true);
    try {
      const r = await api.put("/social/author-profiles", { profiles: authorProfiles });
      if (Array.isArray(r.data?.author_profiles)) {
        setAuthorProfiles(r.data.author_profiles);
      }
      toast.success("Profili Facebook e Instagram di Gian Luca Mazoni salvati.");
    } catch (e2) {
      err(e2);
    } finally {
      setSavingProfiles(false);
    }
  };

  const copyCallbackUrl = () => {
    const uri = `${window.location.origin}/auth/callback`;
    navigator.clipboard?.writeText(uri).then(() => {
      toast.success("URL di callback copiato negli appunti.");
    });
  };

  const filtered = useMemo(
    () => (filter === "all" ? reels : reels.filter((r) => r.status === filter)),
    [reels, filter]
  );
  const counts = useMemo(
    () => reels.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {}),
    [reels]
  );

  const callbackDisplayUrl = `${window.location.origin}/auth/callback`;

  return (
    <div data-testid="reels-page" className="space-y-6 w-full max-w-7xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">Social</p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50 mt-1 flex items-center gap-3">
            <Clapperboard className="text-amber-400" size={32} /> Facebook &amp; Instagram.
          </h1>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Integrazione diretta con le API ufficiali Meta Graph (v22.0) per pubblicare i Reel sui profili Facebook e Instagram di Gian Luca Mazoni.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            disabled={connectingMeta}
            onClick={handleConnectMeta}
            data-testid="connect-meta-btn"
            className="border-2 border-white bg-transparent text-white hover:bg-white/10 font-bold gap-2"
          >
            <Link2 size={16} />
            {connectingMeta
              ? "Connessione a Meta…"
              : profiles?.connected
              ? "Ricollega Meta (FB & IG)"
              : "Collega Facebook & Instagram"}
          </Button>
          {profiles?.connected && (
            <Button
              type="button"
              variant="outline"
              disabled={disconnectingMeta}
              onClick={handleDisconnectMeta}
              data-testid="disconnect-meta-btn"
              className="border-white bg-transparent text-white hover:bg-white/10 gap-2"
            >
              <Unlink size={16} /> Disconnetti
            </Button>
          )}
          <Button
            data-testid="reels-sync-btn"
            variant="outline"
            onClick={sync}
            className="border-white bg-transparent text-white hover:bg-white/10 gap-2"
          >
            <RefreshCw size={16} /> Aggiorna stati
          </Button>
        </div>
      </div>

      {/* Stato connessione diretta Meta Graph API (Facebook + Instagram) */}
      <section
        aria-label="Connessione diretta API Meta"
        data-testid="social-profiles"
        className="rounded-xl border-2 border-white bg-transparent p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            {profiles === null ? (
              <span className="text-sm text-slate-300">Verifica connessione API Meta…</span>
            ) : profiles.connected ? (
              <>
                <CheckCircle2 size={20} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-white">
                    API Meta collegate{profiles.facebook_page?.name ? ` · ${profiles.facebook_page.name}` : ""}
                  </p>
                  {profiles.error ? (
                    <p className="text-xs text-rose-300 flex items-center gap-1 mt-1">
                      <AlertTriangle size={13} /> {profiles.error}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-300 mt-0.5">
                      Pubblicazione diretta attiva via Facebook Graph API e Instagram Graph API (v22.0).
                    </p>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link2 size={20} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="text-sm space-y-1.5">
                  <p className="font-bold text-white">
                    Collega direttamente Facebook &amp; Instagram con Meta Graph API
                  </p>
                  <p className="text-xs text-slate-300">
                    {profiles.app_configured
                      ? "Le credenziali Meta sono configurate. Clicca 'Collega Facebook & Instagram' in alto per autorizzare la Pagina Facebook e l'account Instagram Business/Creator di Gian Luca Mazoni."
                      : "Per attivare la pubblicazione diretta senza intermediari, configura META_APP_ID e META_APP_SECRET in Settings > Secrets da Meta for Developers e aggiungi l'URL di callback qui sotto."}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <code className="text-[11px] font-mono text-white border border-white/50 rounded px-2 py-1 break-all">
                      {callbackDisplayUrl}
                    </code>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={copyCallbackUrl}
                      className="h-7 px-2.5 text-xs border-white bg-transparent text-white hover:bg-white/10 gap-1"
                    >
                      <Copy size={12} /> Copia callback
                    </Button>
                    <a
                      href={META_DEVELOPERS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-amber-300 hover:underline font-semibold ml-1"
                    >
                      Meta for Developers <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>

          {profiles?.connected && profiles.pages?.length > 1 && (
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="meta-page-select" className="text-xs text-slate-300 font-semibold">
                Pagina attiva:
              </label>
              <select
                id="meta-page-select"
                value={profiles.facebook_page?.id || ""}
                onChange={(e) => handleSelectMetaPage(e.target.value)}
                className="h-9 rounded-lg border border-white bg-slate-950 text-white text-xs px-2.5"
              >
                {profiles.pages.map((pg) => (
                  <option key={pg.id} value={pg.id}>
                    {pg.name}
                    {pg.instagram_username ? ` (@${pg.instagram_username})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {profiles?.connected && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-white/25">
            {profiles.accounts.map((a) => {
              const P = PLATFORMS.find((p) => p.id === a);
              const matchedName = Array.isArray(profiles.display_names)
                ? profiles.display_names.find((d) => d?.platform === a)?.displayName
                : null;
              return P ? (
                <span
                  key={a}
                  data-testid={`social-account-${a}`}
                  className="px-2.5 py-1 rounded-md border text-xs font-bold flex items-center gap-1.5"
                  style={{ borderColor: `${P.color}90`, background: `${P.color}1a` }}
                >
                  <P.icon size={12} style={{ color: P.color }} />
                  {P.label}
                  {matchedName ? <span className="opacity-85 font-normal">({matchedName})</span> : null}
                </span>
              ) : null;
            })}
          </div>
        )}
      </section>

      {/* Profili Facebook & Instagram di Gian Luca Mazoni */}
      <section
        aria-label="Profili Facebook e Instagram di Gian Luca Mazoni"
        data-testid="author-social-profiles"
        className="rounded-xl border-2 border-white bg-transparent p-5"
      >
        <form onSubmit={saveAuthorProfiles} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserCircle2 size={22} className="text-amber-400" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Facebook &amp; Instagram — Gian Luca Mazoni
                </h2>
                <p className="text-xs text-slate-300">
                  Canali ufficiali dell&apos;autore gestiti direttamente tramite API Meta.
                </p>
              </div>
            </div>
            <Button
              type="submit"
              disabled={savingProfiles}
              data-testid="save-author-profiles-btn"
              className="border-2 border-white bg-transparent text-white hover:bg-white/10 font-bold gap-2"
            >
              <Save size={15} /> {savingProfiles ? "Salvataggio…" : "Salva profili"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PLATFORMS.map((p) => {
              const entry = authorProfiles.find((a) => a.platform === p.id) || {
                platform: p.id,
                label: p.label,
                handle: "",
                url: "",
              };
              const linkedOnMeta = Boolean(profiles?.connected && profiles?.accounts?.includes(p.id));
              const Icon = p.icon;

              return (
                <div
                  key={p.id}
                  data-testid={`author-social-card-${p.id}`}
                  className="rounded-lg border border-white/80 bg-transparent p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-sm text-white">
                      <Icon size={17} style={{ color: p.color }} aria-hidden="true" />
                      <span>{p.label}</span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                        linkedOnMeta
                          ? "border-emerald-400 text-emerald-300"
                          : "border-white/50 text-slate-300"
                      }`}
                    >
                      {linkedOnMeta ? "Collegato via Meta API" : "Non collegato"}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <Input
                      aria-label={`Handle ${p.label} di Gian Luca Mazoni`}
                      placeholder={`Nome pagina / Handle ${p.label}`}
                      value={entry.handle || ""}
                      onChange={(e) => updateAuthorProfileField(p.id, "handle", e.target.value)}
                      className="h-9 bg-transparent border border-white/70 text-white placeholder:text-slate-400 text-xs"
                    />
                    <Input
                      aria-label={`URL ${p.label} di Gian Luca Mazoni`}
                      placeholder={`https://… (${p.label})`}
                      value={entry.url || ""}
                      onChange={(e) => updateAuthorProfileField(p.id, "url", e.target.value)}
                      className="h-9 bg-transparent border border-white/70 text-white placeholder:text-slate-400 text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    {entry.url ? (
                      <a
                        href={entry.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-amber-300 hover:underline font-semibold"
                      >
                        Apri profilo {p.label} <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-slate-400">Nessun link inserito</span>
                    )}
                    <span className="text-slate-400 font-mono text-[11px]">
                      {p.id === "facebook" ? "Graph API /video_reels" : "Instagram Graph /media"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </form>
      </section>

      <UploadZone onFile={onFile} progress={progress} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtra reel">
            {FILTERS.map(([k, l]) => (
              <button
                key={k}
                role="tab"
                aria-selected={filter === k}
                data-testid={`reel-filter-${k}`}
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold border-2 transition-colors ${
                  filter === k
                    ? "border-amber-500 bg-amber-500/10 text-amber-400"
                    : "border-white/70 bg-transparent text-white hover:border-white"
                }`}
              >
                {l}
                {k !== "all" && counts[k] ? (
                  <span className="ml-1.5 font-mono text-xs opacity-70">{counts[k]}</span>
                ) : null}
              </button>
            ))}
          </div>
          {filtered.length === 0 && (
            <p
              data-testid="reels-empty"
              className="text-slate-300 border-2 border-dashed border-white/60 rounded-xl p-8 text-center"
            >
              Nessun reel{filter !== "all" ? " in questo stato" : ""}. Carica il primo video qui sopra.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((r) => (
              <ReelCard
                key={r.id}
                reel={r}
                busy={busy === r.id}
                onEdit={setEditing}
                onDelete={remove}
                onPublish={quickPublish}
              />
            ))}
          </div>
        </div>
        <ReelCalendar reels={reels} />
      </div>

      <ReelEditor
        reel={editing}
        open={!!editing}
        onClose={() => setEditing(null)}
        onSave={save}
        onPublish={publish}
        connected={profiles?.connected ? profiles.accounts : null}
      />
    </div>
  );
}
