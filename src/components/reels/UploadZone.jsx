import React, { useRef, useState } from "react";
import { UploadCloud, Loader2 } from "lucide-react";

export const UploadZone = ({ onFile, progress }) => {
  const inputRef = useRef(null);
  const [over, setOver] = useState(false);
  const busy = progress !== null;

  const pick = (files) => {
    const f = files?.[0];
    if (f) onFile(f);
  };

  return (
    <div
      data-testid="reel-upload-zone"
      role="button"
      tabIndex={0}
      aria-label="Carica un video reel"
      onClick={() => !busy && inputRef.current?.click()}
      onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !busy) { e.preventDefault(); inputRef.current?.click(); } }}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) pick(e.dataTransfer.files); }}
      className={`surface rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${over ? "border-amber-400 bg-amber-500/10" : "border-slate-700 bg-slate-900/60 hover:border-amber-500/60"}`}
    >
      <input ref={inputRef} data-testid="reel-file-input" type="file" accept="video/mp4,video/quicktime,video/webm,video/x-m4v" className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
      <div className="mx-auto w-14 h-14 rounded-full border-2 border-amber-500/50 bg-amber-500/10 flex items-center justify-center">
        {busy ? <Loader2 size={24} className="text-amber-400 animate-spin" /> : <UploadCloud size={24} className="text-amber-400" />}
      </div>
      <p className="font-display text-lg font-bold text-slate-50 mt-4">
        {busy ? `Caricamento… ${progress}%` : "Trascina qui il tuo Reel o clicca per scegliere"}
      </p>
      <p className="text-slate-400 text-sm mt-1">MP4, MOV o WEBM · fino a 300 MB · formato verticale 9:16 consigliato</p>
      {busy && (
        <div className="mt-4 h-2 rounded-full bg-slate-800 overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div data-testid="reel-upload-progress" className="h-full bg-amber-500 transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
};
