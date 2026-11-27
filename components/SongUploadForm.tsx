"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { addFavouriteSong } from "@/app/actions";
import { AudioLines, Music2, UploadCloud } from "lucide-react";

type Props = { experienceId: string; userId: string };
const MAX_BYTES = 50 * 1024 * 1024;
const allowedExtensions = new Set(["mp3", "m4a", "mp4", "wav", "ogg", "aac", "flac"]);

export default function SongUploadForm({ experienceId, userId }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [entrance, setEntrance] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!file) { setError("Choose an audio file first."); return; }
    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    if (!allowedExtensions.has(extension)) { setError("Choose an MP3, M4A, WAV, OGG, AAC or FLAC audio file."); return; }
    if (file.size > MAX_BYTES) { setError("Please choose an audio file smaller than 50 MB."); return; }
    if (!title.trim()) { setError("Add a song title."); return; }

    setBusy(true); setError(""); setSuccess("");
    let uploadedPath: string | null = null;
    try {
      const supabase = createClient();
      const path = `${userId}/${experienceId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("birthday-audio").upload(path, file, {
        cacheControl: "3600", upsert: false, contentType: file.type || "audio/mpeg"
      });
      if (uploadError) throw new Error(uploadError.message || "Storage upload failed.");
      uploadedPath = path;
      const formData = new FormData();
      formData.set("experienceId", experienceId);
      formData.set("title", title.trim());
      formData.set("artist", "");
      formData.set("sourceUrl", path);
      if (entrance) formData.set("isEntrance", "on");
      const result = await addFavouriteSong(formData);
      if (!result?.ok) throw new Error(result?.error || "The song details could not be saved.");

      setFile(null); setTitle(""); setEntrance(false);
      if (inputRef.current) inputRef.current.value = "";
      setSuccess("Song added to your soundtrack.");
      setBusy(false);
      router.refresh();
    } catch (caught) {
      if (uploadedPath) {
        const supabase = createClient();
        await supabase.storage.from("birthday-audio").remove([uploadedPath]).catch(() => undefined);
      }
      const message = caught instanceof Error ? caught.message : "Upload failed. Please try again.";
      setError(message.includes("NEXT_REDIRECT") ? "The upload was interrupted by a page redirect. Refresh the studio and try again; no success was reported." : message);
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="editor-form song-upload-form">
    <label className={`upload-dropzone ${file ? "has-audio-file" : ""}`} htmlFor="birthday-song-file">
      <UploadCloud size={22}/>
      <strong>{file ? "Audio selected" : "Choose a song from your device"}</strong>
      <span>MP3, M4A, WAV, OGG, AAC or FLAC · up to 50 MB</span>
      <input ref={inputRef} type="file" id="birthday-song-file" accept="audio/*,.mp3,.m4a,.mp4,.wav,.ogg,.aac,.flac" required onChange={event => { setFile(event.target.files?.[0] ?? null); setError(""); setSuccess(""); }}/>
      {file && <small className="selected-audio"><AudioLines size={13}/> {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</small>}
    </label>
    <div className="song-upload-fields">
      <label className="studio-field"><span>SONG TITLE</span><input value={title} onChange={event => setTitle(event.target.value)} required maxLength={120} placeholder="Give this track a name"/></label>
      <label className="check-line"><input type="checkbox" checked={entrance} onChange={event => setEntrance(event.target.checked)}/> Use as the entrance song</label>
      <button className="soft-button" type="submit" disabled={busy}><Music2 size={15}/>{busy ? " UPLOADING…" : " ADD TO SOUNDTRACK"}</button>
    </div>
    {error && <p className="clip-error song-upload-feedback" role="alert">{error}</p>}{success && <p className="upload-success song-upload-feedback" role="status">{success}</p>}
  </form>;
}
