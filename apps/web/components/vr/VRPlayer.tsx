"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import Hls from "hls.js";
import { usePlayerStore } from "@/store/player.store";
import { VRControls } from "./VRControls";
import { VREnvironmentSelector } from "./VREnvironmentSelector";
import { VRHeadsetDetector } from "./VRHeadsetDetector";
import { SpatialAudioManager } from "./SpatialAudioManager";
import type { VideoStreamInfo } from "@vrstream/types";
interface Props { videoId: string; streamInfo: VideoStreamInfo; onProgress?: (s: number) => void; onComplete?: () => void; }
export function VRPlayer({ videoId, streamInfo, onProgress, onComplete }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const xrRef = useRef<XRSession | null>(null);
  const [vrSupported, setVrSupported] = useState<boolean | null>(null);
  const [showEnv, setShowEnv] = useState(false);
  const { playbackState, volume, muted, quality, environment, setPlaybackState, setCurrentTime, setDuration, setBuffered, setVRMode, setHeadsetType, setError } = usePlayerStore();

  useEffect(() => {
    if (!mountRef.current) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.xr.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
    cameraRef.current = camera;
    const video = document.createElement("video");
    video.crossOrigin = "anonymous"; video.loop = false; video.playsInline = true; video.muted = muted; video.volume = volume;
    videoRef.current = video;
    const geo = new THREE.SphereGeometry(500, 60, 40);
    geo.scale(-1, 1, 1);
    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const sphere = new THREE.Mesh(geo, mat);
    const scene = new THREE.Scene();
    scene.add(sphere);
    let rotX = 0, rotY = 0, down = false, lastX = 0, lastY = 0;
    const onDown = (e: PointerEvent) => { down = true; lastX = e.clientX; lastY = e.clientY; };
    const onUp = () => { down = false; };
    const onMove = (e: PointerEvent) => { if (!down) return; rotY -= (e.clientX - lastX) * 0.003; rotX -= (e.clientY - lastY) * 0.003; rotX = Math.max(-Math.PI/2, Math.min(Math.PI/2, rotX)); camera.rotation.set(rotX, rotY, 0, "YXZ"); lastX = e.clientX; lastY = e.clientY; };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.setAnimationLoop(() => { if (!renderer.xr.isPresenting) renderer.render(scene, camera); });
    renderer.xr.addEventListener("sessionstart", () => { setVRMode(true); const ua = navigator.userAgent.toLowerCase(); setHeadsetType(ua.includes("quest") ? "quest3" : "browser"); });
    renderer.xr.addEventListener("sessionend", () => { setVRMode(false); xrRef.current = null; });
    video.addEventListener("loadedmetadata", () => setDuration(video.duration));
    video.addEventListener("timeupdate", () => setCurrentTime(video.currentTime));
    video.addEventListener("progress", () => { if (video.buffered.length > 0) setBuffered(video.buffered.end(video.buffered.length - 1)); });
    video.addEventListener("playing", () => setPlaybackState("playing"));
    video.addEventListener("pause", () => setPlaybackState("paused"));
    video.addEventListener("waiting", () => setPlaybackState("buffering"));
    video.addEventListener("ended", () => { setPlaybackState("paused"); onComplete?.(); });
    video.addEventListener("error", () => setError("Video playback error. Please try again."));
    const ro = new ResizeObserver(() => { if (!mountRef.current) return; const w = mountRef.current.clientWidth, h = mountRef.current.clientHeight; renderer.setSize(w, h); camera.aspect = w/h; camera.updateProjectionMatrix(); });
    if (mountRef.current) ro.observe(mountRef.current);
    return () => { renderer.domElement.removeEventListener("pointerdown", onDown); renderer.domElement.removeEventListener("pointerup", onUp); renderer.domElement.removeEventListener("pointermove", onMove); renderer.setAnimationLoop(null); ro.disconnect(); geo.dispose(); mat.dispose(); tex.dispose(); renderer.dispose(); if (mountRef.current?.contains(renderer.domElement)) mountRef.current.removeChild(renderer.domElement); };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamInfo.hlsManifestUrl) return;
    const url = `${streamInfo.hlsManifestUrl}?token=${streamInfo.signedToken}`;
    if (Hls.isSupported()) {
      const hls = new Hls({ maxBufferLength: 60, maxMaxBufferLength: 120, startLevel: -1, capLevelToPlayerSize: false });
      hls.loadSource(url); hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => { setPlaybackState("loading"); video.play().catch(() => setPlaybackState("paused")); });
      hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { if (d.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad(); else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError(); else setError("Streaming error. Please check your connection."); } });
      hlsRef.current = hls;
      return () => { hls.destroy(); hlsRef.current = null; };
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) { video.src = url; video.play().catch(() => setPlaybackState("paused")); }
  }, [streamInfo.hlsManifestUrl, streamInfo.signedToken]);

  useEffect(() => { const v = videoRef.current; if (v) { v.volume = volume; v.muted = muted; } }, [volume, muted]);
  useEffect(() => { const hls = hlsRef.current; if (!hls) return; hls.currentLevel = quality === "auto" ? -1 : ({ "4K":0,"6K":1,"8K":2,"12K":3 } as Record<string,number>)[quality] ?? -1; }, [quality]);
  useEffect(() => { if (!videoRef.current) return; const iv = setInterval(() => { if ((videoRef.current?.currentTime ?? 0) > 0) onProgress?.(Math.floor(videoRef.current!.currentTime)); }, 10000); return () => clearInterval(iv); }, [onProgress]);
  useEffect(() => { if (!navigator.xr) { setVrSupported(false); return; } navigator.xr.isSessionSupported("immersive-vr").then(setVrSupported).catch(() => setVrSupported(false)); }, []);

  const enterVR = useCallback(async () => { const r = rendererRef.current; if (!r) return; try { const s = await navigator.xr!.requestSession("immersive-vr", { requiredFeatures: ["local-floor"], optionalFeatures: ["hand-tracking","eye-tracking"] }); await r.xr.setSession(s); xrRef.current = s; } catch { setError("Failed to enter VR. Ensure headset is connected."); } }, []);
  const exitVR = useCallback(async () => { if (xrRef.current) await xrRef.current.end(); }, []);
  const togglePlay = useCallback(() => { const v = videoRef.current; if (!v) return; v.paused ? v.play() : v.pause(); }, []);
  const seek = useCallback((s: number) => { const v = videoRef.current; if (!v) return; v.currentTime = Math.max(0, Math.min(s, v.duration)); }, []);

  return (
    <div className="relative w-full bg-black" style={{ aspectRatio: "16/9" }}>
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" style={{ touchAction: "none" }} />
      <VRControls onTogglePlay={togglePlay} onSeek={seek} onEnterVR={enterVR} onExitVR={exitVR} onToggleEnvSelector={() => setShowEnv(p => !p)} isVRSupported={vrSupported} streamInfo={streamInfo} />
      {showEnv && <VREnvironmentSelector onClose={() => setShowEnv(false)} />}
      <SpatialAudioManager video={videoRef.current} />
      <VRHeadsetDetector isVRSupported={vrSupported} onEnterVR={enterVR} />
      {(playbackState === "loading" || playbackState === "buffering") && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 pointer-events-none">
          <div className="flex flex-col items-center gap-3"><div className="w-12 h-12 border-2 border-vr-accent border-t-transparent rounded-full animate-spin" /><p className="text-sm text-zinc-400 font-mono">{playbackState === "buffering" ? "Buffering VR content…" : "Loading…"}</p></div>
        </div>
      )}
      {playbackState === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="vr-hud p-6 max-w-sm text-center space-y-4"><div className="text-4xl">⚠️</div><h3 className="font-display text-lg text-vr-accent">Playback Error</h3><p className="text-sm text-zinc-400">{usePlayerStore.getState().errorMessage}</p><button className="vr-button w-full" onClick={() => { usePlayerStore.getState().setError(null); window.location.reload(); }}>Retry</button></div>
        </div>
      )}
    </div>
  );
}
