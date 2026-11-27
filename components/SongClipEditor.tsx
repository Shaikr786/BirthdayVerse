"use client";
import { useRef, useState, useEffect } from "react";
import { AudioLines, Pause, Play, Save, Scissors } from "lucide-react";
import { saveSongClip } from "@/app/actions";

type Props={experienceId:string;songId:string;sourceUrl:string;title:string;initialStart:number;initialEnd:number};
export default function SongClipEditor({experienceId,songId,sourceUrl,title,initialStart,initialEnd}:Props){
 const audioRef=useRef<HTMLAudioElement>(null);
 const [duration,setDuration]=useState(Math.max(initialEnd,30));
 const [start,setStart]=useState(initialStart);
 const [end,setEnd]=useState(initialEnd);
 const [playing,setPlaying]=useState(false);
 const [editing,setEditing]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{const a=audioRef.current;if(!a)return;const loaded=()=>{const d=Number.isFinite(a.duration)?a.duration:30;setDuration(d);setEnd(v=>Math.min(Math.max(v,Math.min(15,d)),d));setStart(v=>Math.min(v,Math.max(0,d-1)));};const failed=()=>setError("This audio file could not be previewed.");a.addEventListener("loadedmetadata",loaded);a.addEventListener("error",failed);return()=>{a.removeEventListener("loadedmetadata",loaded);a.removeEventListener("error",failed);};},[sourceUrl]);
 const toggle=async()=>{const a=audioRef.current;if(!a)return;setError("");if(playing){a.pause();setPlaying(false);return;}try{if(a.currentTime<start||a.currentTime>=end)a.currentTime=start;await a.play();setPlaying(true);}catch{setError("Could not preview this audio file.");}};
 const time=()=>{const a=audioRef.current;if(a&&a.currentTime>=end){a.pause();a.currentTime=start;setPlaying(false);}};
 const clampStart=(v:number)=>setStart(Math.max(0,Math.min(v,end-1)));
 const clampEnd=(v:number)=>setEnd(Math.min(duration,Math.max(v,start+1)));
 const left=`${duration?start/duration*100:0}%`,right=`${duration?end/duration*100:100}%`;
 return <div className="clip-editor">
  <audio
   ref={audioRef}
   src={sourceUrl}
   preload="metadata"
   onTimeUpdate={time}
   onPlay={event => {
    const activeAudio = event.currentTarget;
    document.querySelectorAll("audio").forEach(otherAudio => {
     if (otherAudio !== activeAudio) otherAudio.pause();
    });
    setPlaying(true);
   }}
   onPause={()=>setPlaying(false)}
  />
  <div className="clip-editor-title"><span className="clip-icon"><AudioLines size={16}/></span><div><strong>{title}</strong><small>{editing?"Drag either handle to choose the excerpt":"Selected music excerpt"}</small></div><button type="button" className="clip-play" onClick={toggle}>{playing?<Pause size={14}/>:<Play size={14}/>}</button><button type="button" className="clip-edit-toggle" onClick={()=>setEditing(v=>!v)}>{editing?"CLOSE":"CHANGE"}</button></div>
  {editing&&<><div className="clip-one-line"><div className="clip-track"><span style={{left,width:`calc(${right} - ${left})`}}/></div><input aria-label="Excerpt start" type="range" min="0" max={Math.max(1,duration-1)} step=".1" value={start} onChange={e=>clampStart(Number(e.target.value))}/><input aria-label="Excerpt end" type="range" min="1" max={Math.max(1,duration)} step=".1" value={end} onChange={e=>clampEnd(Number(e.target.value))}/></div>
  <div className="clip-one-line-meta"><span>IN <b>{start.toFixed(1)}s</b></span><span>OUT <b>{end.toFixed(1)}s</b></span><span>{(end-start).toFixed(1)}s selected</span></div>
  <form action={saveSongClip} className="clip-actions"><input type="hidden" name="experienceId" value={experienceId}/><input type="hidden" name="songId" value={songId}/><input type="hidden" name="clipStart" value={start}/><input type="hidden" name="clipEnd" value={end}/><span><Scissors size={13}/> Choose one continuous excerpt</span><button className="soft-button"><Save size={13}/> SAVE</button></form></>}
  {error&&<p className="clip-error">{error}</p>}
 </div>;
}
