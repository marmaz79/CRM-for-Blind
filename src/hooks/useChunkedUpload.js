import { useState } from "react";
import { api } from "@/lib/api";

const CHUNK = 4 * 1024 * 1024;
const MAX = 300 * 1024 * 1024;

export default function useChunkedUpload() {
  const [progress, setProgress] = useState(null);

  const upload = async (file) => {
    if (!file.type.startsWith("video/")) throw new Error("Seleziona un file video (MP4, MOV, WEBM).");
    if (file.size > MAX) throw new Error("Il video supera i 300 MB.");
    setProgress(0);
    try {
      const total = Math.ceil(file.size / CHUNK);
      const init = await api.post("/reels/upload/init", { filename: file.name, size: file.size });
      const upload_id = init.data.upload_id;
      for (let i = 0; i < total; i++) {
        const fd = new FormData();
        fd.append("upload_id", upload_id);
        fd.append("index", String(i));
        fd.append("chunk", file.slice(i * CHUNK, (i + 1) * CHUNK), `${i}.part`);
        await api.post("/reels/upload/chunk", fd, { headers: { "Content-Type": "multipart/form-data" } });
        setProgress(Math.round(((i + 1) / total) * 85));
      }
      setProgress(90);
      const done = await api.post("/reels/upload/complete", { upload_id, filename: file.name, total_chunks: total });
      setProgress(100);
      return done.data;
    } finally {
      setTimeout(() => setProgress(null), 800);
    }
  };

  return { upload, progress };
}
