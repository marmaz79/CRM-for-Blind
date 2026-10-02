import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pencil, Trash2, Send, CalendarClock, AlertTriangle, ExternalLink } from "lucide-react";
import { PLATFORMS, REEL_STATUS, fmtDate } from "@/lib/reels";

export const ReelCard = ({ reel, onEdit, onDelete, onPublish, busy }) => {
  const st = REEL_STATUS[reel.status] || REEL_STATUS.bozza;
  const Icon = st.icon;
  const canPublish = ["bozza", "fallito"].includes(reel.status);
  const links = (reel.post_ids || []).filter((p) => p.postUrl);

  return (
    <article data-testid={`reel-${reel.id}`} className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 overflow-hidden flex flex-col card-lift" style={{ borderTopColor: st.color, borderTopWidth: 4 }}>
      <div className="relative bg-black aspect-[9/12] max-h-72">
        <video src={reel.media_url} controls preload="metadata" className="w-full h-full object-contain" data-testid={`reel-video-${reel.id}`} />
      </div>
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display font-bold text-slate-50 leading-tight line-clamp-2" data-testid={`reel-title-${reel.id}`}>{reel.title || "Senza titolo"}</h3>
          <Badge data-testid={`reel-status-${reel.id}`} className="border-2 font-bold uppercase tracking-wider text-[10px] gap-1 shrink-0" style={{ borderColor: st.color, color: st.color, background: `${st.color}18` }}>
            <Icon size={11} className={reel.status === "in_elaborazione" ? "animate-spin" : ""} /> {st.label}
          </Badge>
        </div>
        {reel.caption && <p className="text-slate-300 text-sm line-clamp-2">{reel.caption}</p>}
        <div className="flex items-center gap-1.5 flex-wrap">
          {reel.platforms?.length ? reel.platforms.map((p) => {
            const P = PLATFORMS.find((x) => x.id === p);
            return P ? <span key={p} title={P.label} className="w-7 h-7 rounded-md border flex items-center justify-center" style={{ borderColor: `${P.color}80`, background: `${P.color}1a` }}><P.icon size={13} style={{ color: P.color }} aria-label={P.label} /></span> : null;
          }) : <span className="text-xs text-slate-500">Nessun profilo selezionato</span>}
        </div>
        <p className="text-xs text-slate-400 flex items-center gap-1.5 font-mono">
          <CalendarClock size={12} />
          {reel.status === "pubblicato" ? `Pubblicato ${fmtDate(reel.published_at)}` : reel.scheduled_at ? `Programmato ${fmtDate(reel.scheduled_at)}` : "Non programmato"}
        </p>
        {reel.error && <p data-testid={`reel-error-${reel.id}`} className="text-xs text-rose-300 flex items-start gap-1.5"><AlertTriangle size={12} className="mt-0.5 shrink-0" /> {reel.error}</p>}
        {links.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {links.map((l) => <a key={l.id || l.postUrl} href={l.postUrl} target="_blank" rel="noreferrer" className="text-xs text-sky-300 underline flex items-center gap-1"><ExternalLink size={11} /> {l.platform}</a>)}
          </div>
        )}
        <div className="mt-auto pt-2 flex flex-wrap gap-2">
          {canPublish && (
            <Button size="sm" data-testid={`reel-publish-${reel.id}`} disabled={busy} onClick={() => onPublish(reel)} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1">
              <Send size={13} /> {reel.scheduled_at ? "Programma" : "Pubblica ora"}
            </Button>
          )}
          <Button size="sm" variant="outline" data-testid={`reel-edit-${reel.id}`} onClick={() => onEdit(reel)} className="border-slate-700 bg-slate-950 text-slate-200 gap-1"><Pencil size={13} /> Modifica</Button>
          <Button size="sm" variant="outline" data-testid={`reel-delete-${reel.id}`} onClick={() => onDelete(reel)} className="border-rose-900 bg-slate-950 text-rose-300" aria-label="Elimina reel"><Trash2 size={13} /></Button>
        </div>
      </div>
    </article>
  );
};
