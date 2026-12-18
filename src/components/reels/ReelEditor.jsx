import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Send, CalendarClock, Save } from "lucide-react";
import { PLATFORMS } from "@/lib/reels";

const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const ReelEditor = ({ reel, open, onClose, onSave, onPublish, connected }) => {
  const [form, setForm] = useState({ title: "", caption: "", platforms: [], when: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (reel) setForm({ title: reel.title || "", caption: reel.caption || "", platforms: reel.platforms || [], when: toLocalInput(reel.scheduled_at) });
  }, [reel]);

  const toggle = (id) => setForm((f) => ({ ...f, platforms: f.platforms.includes(id) ? f.platforms.filter((p) => p !== id) : [...f.platforms, id] }));
  const payload = () => ({ title: form.title, caption: form.caption, platforms: form.platforms, scheduled_at: form.when ? new Date(form.when).toISOString() : "" });

  const act = async (fn) => { setSaving(true); try { await fn(); } finally { setSaving(false); } };
  const locked = reel && ["in_coda", "pubblicato"].includes(reel.status);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-slate-900 border-2 border-slate-700 text-slate-100 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Modifica Reel</DialogTitle>
          <DialogDescription className="text-slate-400 text-sm">Scrivi la didascalia, scegli i profili social e programma la pubblicazione.</DialogDescription>
        </DialogHeader>
        <div className="grid md:grid-cols-[180px_1fr] gap-5">
          <div className="rounded-lg bg-black overflow-hidden aspect-[9/16] hidden md:block">
            {reel && <video src={reel.media_url} controls preload="metadata" className="w-full h-full object-contain" />}
          </div>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-300">Titolo</Label>
              <Input data-testid="reel-form-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <div className="flex justify-between"><Label className="text-slate-300">Didascalia</Label><span className="text-xs text-slate-500 font-mono">{form.caption.length}/2200</span></div>
              <Textarea data-testid="reel-form-caption" rows={4} maxLength={2200} value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} placeholder="Testo del post, hashtag, menzioni…" className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <Label className="text-slate-300">Profili social</Label>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Seleziona profili social">
                {PLATFORMS.map((p) => {
                  const on = form.platforms.includes(p.id);
                  const linked = !connected || connected.includes(p.id);
                  return (
                    <button key={p.id} type="button" data-testid={`reel-platform-${p.id}`} aria-pressed={on} onClick={() => toggle(p.id)} title={linked ? p.label : `${p.label} — non collegato via API Meta`}
                      className={`px-3 py-1.5 rounded-lg border-2 text-xs font-bold flex items-center gap-1.5 transition-colors ${on ? "bg-slate-800" : "bg-slate-950 border-slate-800 hover:border-slate-600"} ${linked ? "" : "opacity-60"}`}
                      style={on ? { borderColor: p.color } : undefined}>
                      <p.icon size={13} style={{ color: p.color }} /> {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <Label className="text-slate-300 flex items-center gap-1"><CalendarClock size={13} /> Programma per</Label>
              <Input data-testid="reel-form-when" type="datetime-local" value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100 font-mono" />
              <p className="text-xs text-slate-500 mt-1">Lascia vuoto per pubblicare subito.</p>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" data-testid="reel-form-save" disabled={saving} onClick={() => act(() => onSave(payload()))} className="border-slate-700 bg-slate-950 text-slate-200 gap-1"><Save size={14} /> Salva</Button>
          {!locked && (
            <Button data-testid="reel-form-publish" disabled={saving || !form.platforms.length} onClick={() => act(() => onPublish(payload(), !form.when))} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1">
              <Send size={14} /> {form.when ? "Salva e programma" : "Salva e pubblica ora"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
