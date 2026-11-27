"use client";

import { useState } from "react";
import { submitRecipientFeedback } from "@/app/actions";

export default function RecipientFeedback({ experienceId, recipientName }: { experienceId: string; recipientName: string }) {
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    const data = new FormData();
    data.set("experienceId", experienceId);
    data.set("rating", String(rating));
    data.set("message", message);
    try {
      const result = await submitRecipientFeedback(data);
      if (result.ok) {
        setStatus("Your little note has reached the creator. Thank you for being part of this universe. ♡");
        setMessage("");
      } else {
        setStatus(result.error || "Something went wrong. Please try again.");
      }
    } catch {
      setStatus("Your note could not be sent right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="recipient-feedback" onSubmit={submit}>
    <p className="journey-eyebrow">A LITTLE NOTE BACK</p>
    <h3>Did this little world make you smile?</h3>
    <p>Leave a note for the person who made it for you, {recipientName}.</p>
    <div className="feedback-stars" role="group" aria-label="Rate this birthday experience">
      {[1,2,3,4,5].map(value => <button type="button" key={value} aria-label={`${value} star${value===1?"":"s"}`} aria-pressed={rating===value} onClick={()=>setRating(value)}>{value<=rating?"★":"☆"}</button>)}
    </div>
    <textarea value={message} onChange={event=>setMessage(event.target.value)} maxLength={1200} minLength={3} required placeholder="Write a little message about your experience…" />
    <button className="journey-primary" type="submit" disabled={busy}>{busy?"SENDING YOUR NOTE…":"SEND A LITTLE NOTE ♡"}</button>
    {status && <p className="feedback-status" role="status">{status}</p>}
  </form>;
}
