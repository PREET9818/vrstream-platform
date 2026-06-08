'use client';
// apps/web/components/vr/SpatialAudioManager.tsx
import { useEffect, useRef } from 'react';
import { usePlayerStore } from '@/store/player.store';

export function SpatialAudioManager({ video }: { video: HTMLVideoElement | null }) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const pannerRef = useRef<PannerNode | null>(null);
  const { volume, muted } = usePlayerStore();

  useEffect(() => {
    if (!video) return;
    try {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaElementSource(video);
      sourceRef.current = source;
      const panner = ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 1;
      panner.maxDistance = 10000;
      panner.rolloffFactor = 1;
      panner.coneInnerAngle = 360;
      panner.coneOuterAngle = 0;
      panner.coneOuterGain = 0;
      pannerRef.current = panner;
      source.connect(panner);
      panner.connect(ctx.destination);
    } catch { /* Web Audio may not be available */ }
    return () => {
      audioCtxRef.current?.close().catch(() => {});
    };
  }, [video]);

  useEffect(() => {
    if (!audioCtxRef.current) return;
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, [volume, muted]);

  return null;
}
