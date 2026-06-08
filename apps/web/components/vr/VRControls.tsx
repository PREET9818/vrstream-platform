"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Volume2, VolumeX, SkipBack, SkipForward, Subtitles, Globe, Headset } from "lucide-react";
import { usePlayerStore } from "@/store/player.store";
import type { VideoStreamInfo } from "@vrstream/types";
interface Props { onTogglePlay:()=>void; onSeek:(s:number)=>void; onEnterVR:()=>void; onExitVR:()=>void; onToggleEnvSelector:()=>void; isVRSupported:boolean|null; streamInfo:VideoStreamInfo; }
export function VRControls({ onTogglePlay, onSeek, onEnterVR, onExitVR, onToggleEnvSelector, isVRSupported, streamInfo }: Props) {
  const { playbackState, currentTime, duration, buffered, volume, muted, quality, isVRMode, showControls, setVolume, toggleMute, setQuality, setShowControls } = usePlayerStore();
  const [showQ, setShowQ] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const isPlaying = playbackState === "playing";
  const fmt = (s: number) => { const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=Math.floor(s%60); return h>0?`${h}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`:`${m}:${String(sec).padStart(2,"0")}`; };
  const pct = duration > 0 ? (currentTime/duration)*100 : 0;
  const bufPct = duration > 0 ? (buffered/duration)*100 : 0;
  useEffect(() => {
    const show = () => { setShowControls(true); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { if (isPlaying) setShowControls(false); }, 3000); };
    document.addEventListener("mousemove", show); document.addEventListener("touchstart", show); show();
    return () => { document.removeEventListener("mousemove", show); document.removeEventListener("touchstart", show); if (timer.current) clearTimeout(timer.current); };
  }, [isPlaying, setShowControls]);
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); onSeek((e.clientX-r.left)/r.width*duration); };
  return (
    <AnimatePresence>
      {showControls && (
        <motion.div className="absolute inset-0 flex flex-col justify-end pointer-events-none" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:0.2}}>
          <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black/90 to-transparent" />
          <div className="relative pointer-events-auto px-4 pb-4 space-y-2">
            <div className="group relative h-1 bg-white/20 rounded-full cursor-pointer hover:h-2 transition-all" onClick={handleSeek}>
              <div className="absolute inset-y-0 left-0 bg-white/30 rounded-full" style={{width:`${bufPct}%`}} />
              <div className="absolute inset-y-0 left-0 rounded-full" style={{width:`${pct}%`,background:"linear-gradient(90deg,#6B21A8,#A78BFA)"}}>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-vr-accent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button className="p-2 rounded-lg hover:bg-white/10 transition-colors" onClick={()=>onSeek(currentTime-10)}><SkipBack size={18} className="text-white" /></button>
                <button className="w-10 h-10 flex items-center justify-center rounded-full bg-vr-primary hover:bg-vr-secondary transition-colors shadow-vr-glow-sm" onClick={onTogglePlay}>{isPlaying ? <Pause size={18} className="text-white fill-white" /> : <Play size={18} className="text-white fill-white ml-0.5" />}</button>
                <button className="p-2 rounded-lg hover:bg-white/10 transition-colors" onClick={()=>onSeek(currentTime+10)}><SkipForward size={18} className="text-white" /></button>
                <div className="flex items-center gap-1 group/vol">
                  <button className="p-2 rounded-lg hover:bg-white/10 transition-colors" onClick={toggleMute}>{muted||volume===0 ? <VolumeX size={18} className="text-white" /> : <Volume2 size={18} className="text-white" />}</button>
                  <input type="range" min={0} max={1} step={0.05} value={muted?0:volume} onChange={e=>setVolume(Number(e.target.value))} className="w-0 group-hover/vol:w-20 transition-all h-1 accent-vr-accent overflow-hidden" />
                </div>
                <span className="text-white/80 text-sm font-mono tabular-nums">{fmt(currentTime)} / {fmt(duration)}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button className="px-2 py-1 text-xs font-mono text-vr-accent border border-vr-accent/30 rounded hover:bg-vr-accent/10 transition-colors" onClick={()=>setShowQ(p=>!p)}>{quality==="auto"?"AUTO":quality}</button>
                  {showQ && <div className="absolute bottom-full right-0 mb-2 vr-hud p-2 rounded-lg min-w-24 space-y-1">{(["auto",...streamInfo.availableQualities] as const).map(q=><button key={q} className={`block w-full text-left px-3 py-1.5 text-xs rounded hover:bg-white/10 font-mono ${quality===q?"text-vr-accent":"text-white"}`} onClick={()=>{setQuality(q as never);setShowQ(false);}}>{q==="auto"?"Auto":q}</button>)}</div>}
                </div>
                <button className="p-2 rounded-lg hover:bg-white/10 transition-colors" onClick={onToggleEnvSelector}><Globe size={18} className="text-white" /></button>
                {isVRSupported !== false && <button className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-semibold uppercase tracking-wider transition-all ${isVRMode?"bg-vr-accent text-black":"bg-vr-primary text-white hover:bg-vr-secondary shadow-vr-glow-sm"}`} onClick={isVRMode?onExitVR:onEnterVR}><Headset size={14} />{isVRMode?"Exit VR":"Enter VR"}</button>}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
