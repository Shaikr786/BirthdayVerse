"use client";
import { deleteMediaAsset } from "@/app/actions";
import { Trash2 } from "lucide-react";
export default function MediaDeleteForm({experienceId,mediaId}:{experienceId:string;mediaId:string}) {
  return <form action={deleteMediaAsset} onSubmit={event=>{if(!window.confirm("Delete this photo or video from the memory album?"))event.preventDefault();}}><input type="hidden" name="experienceId" value={experienceId}/><input type="hidden" name="mediaId" value={mediaId}/><button className="media-delete" type="submit"><Trash2 size={13}/> DELETE</button></form>;
}
