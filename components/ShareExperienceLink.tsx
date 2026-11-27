"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";

export default function ShareExperienceLink({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const path = `/birthday/${slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };
  return <div className="share-experience-link"><code>{path}</code><button type="button" onClick={copy}>{copied ? <Check size={13}/> : <Copy size={13}/>} {copied ? "COPIED" : "COPY LOCKED RECIPIENT LINK"}</button><a href={`/birthday/${slug}`} target="_blank" rel="noreferrer"><ExternalLink size={13}/> OPEN LIVE PAGE</a><small className="block basis-full text-xs opacity-70">This is the recipient link: it opens the password screen. Share the password separately. Do not share your creator preview URL or any URL containing ?preview=1.</small></div>;
}
