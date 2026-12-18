import { Instagram, Facebook, FileVideo, Clock, Loader2, CheckCircle2, XCircle } from "lucide-react";

export const PLATFORMS = [
  { id: "facebook", label: "Facebook", icon: Facebook, color: "#1877F2" },
  { id: "instagram", label: "Instagram", icon: Instagram, color: "#E1306C" },
];

export const REEL_STATUS = {
  bozza: { label: "Bozza", color: "#94A3B8", icon: FileVideo },
  in_coda: { label: "In coda", color: "#F59E0B", icon: Clock },
  in_elaborazione: { label: "In elaborazione", color: "#38BDF8", icon: Loader2 },
  pubblicato: { label: "Pubblicato", color: "#10B981", icon: CheckCircle2 },
  fallito: { label: "Fallito", color: "#F43F5E", icon: XCircle },
};

export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" }) : "—");
