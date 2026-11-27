"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addLetter } from "@/app/actions";
import { Plus } from "lucide-react";

export default function LetterCreateForm({ experienceId }: { experienceId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const result = await addLetter(new FormData(event.currentTarget));
      if (!result?.ok) throw new Error(result?.error || "The letter could not be saved.");
      formRef.current?.reset();
      setSuccess("Your letter has been saved to the recipient's surprise.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The letter could not be saved. Please try again.");
    } finally { setBusy(false); }
  }
  return <form ref={formRef} onSubmit={submit} className="editor-form">
    <input type="hidden" name="experienceId" value={experienceId}/>
    <label className="studio-field"><span>LETTER TITLE</span><input name="title" required maxLength={120} placeholder="Open when you need a smile"/></label>
    <label className="studio-field"><span>YOUR LETTER</span><textarea name="body" required rows={6} maxLength={10000} placeholder="Write something they’ll want to read again…"/></label>
    <label className="studio-field"><span>REVEAL ON (OPTIONAL)</span><input name="revealAt" type="date"/></label>
    <button className="soft-button" type="submit" disabled={busy}><Plus size={15}/>{busy ? " SAVING LETTER…" : " SAVE LETTER"}</button>
    {error && <p className="clip-error" role="alert">{error}</p>}
    {success && <p className="upload-success" role="status">{success}</p>}
  </form>;
}
