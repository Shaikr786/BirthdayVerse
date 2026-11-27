"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { addMediaAsset } from "@/app/actions";
import { ImagePlus, UploadCloud, Film } from "lucide-react";

export default function MemoryMediaUpload({ experienceId, userId }: { experienceId: string; userId: string }) {
  const router=useRouter();
  const inputRef=useRef<HTMLInputElement>(null);
  const [file,setFile]=useState<File|null>(null);
  const [caption,setCaption]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!file) return setError("Choose a photo or video first.");
    const isVideo=file.type.startsWith("video/");
    const isImage=file.type.startsWith("image/");
    if(!isVideo&&!isImage) return setError("Choose an image or video file.");
    if(file.size>(isVideo?100:15)*1024*1024) return setError(isVideo?"Video must be under 100 MB.":"Photo must be under 15 MB.");
    setBusy(true); setError(""); setSuccess("");
    let uploadedPath:string|null=null;
    try {
      const supabase=createClient();
      const ext=file.name.split(".").pop()?.toLowerCase()|| (isVideo?"mp4":"jpg");
      const path=`${userId}/${experienceId}/${crypto.randomUUID()}.${ext}`;
      const {error:uploadError}=await supabase.storage.from("birthday-media").upload(path,file,{upsert:false,contentType:file.type,cacheControl:"3600"});
      if(uploadError) throw uploadError;
      uploadedPath=path;
      const data=new FormData();
      data.set("experienceId",experienceId); data.set("storageKey",path);
      data.set("type",isVideo?"VIDEO":"IMAGE"); data.set("caption",caption);
      const result=await addMediaAsset(data);
      if(!result?.ok) throw new Error(result?.error||"The media file uploaded, but its album entry could not be saved.");
      setFile(null); setCaption("");
      if(inputRef.current) inputRef.current.value="";
      setSuccess("Memory added to the gallery.");
      setBusy(false);
      router.refresh();
    } catch(err) {
      if(uploadedPath){const supabase=createClient(); await supabase.storage.from("birthday-media").remove([uploadedPath]).catch(()=>undefined);}
      setError(err instanceof Error?err.message:"Upload failed. Check your Storage bucket and try again.");
      setBusy(false);
    }
  }
  return <form className="editor-form memory-media-upload" onSubmit={submit}>
    <div className="upload-dropzone"><UploadCloud size={24}/><strong>Add a real memory</strong><span>Photos up to 15 MB · Videos up to 100 MB</span>
      <input ref={inputRef} type="file" accept="image/*,video/*" onChange={e=>setFile(e.target.files?.[0]??null)} required/>
      {file&&<small className="selected-audio">{file.type.startsWith("video/")?<Film size={13}/>:<ImagePlus size={13}/>} {file.name}</small>}
    </div>
    <label className="studio-field"><span>CAPTION OR LITTLE STORY</span><textarea rows={2} maxLength={500} value={caption} onChange={e=>setCaption(e.target.value)} placeholder="What makes this memory special?"/></label>
    <button className="soft-button" disabled={busy}><ImagePlus size={15}/>{busy?" UPLOADING…":" ADD TO MEMORY ALBUM"}</button>
    {error&&<p className="clip-error" role="alert">{error}</p>}{success&&<p className="upload-success" role="status">{success}</p>}
  </form>;
}
