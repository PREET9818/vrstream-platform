'use client';
// apps/web/components/vr/VREnvironmentSelector.tsx
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { usePlayerStore } from '@/store/player.store';
import type { VREnvironmentId } from '@vrstream/types';

const ENVIRONMENTS: Array<{
  id: VREnvironmentId;
  name: string;
  emoji: string;
  desc: string;
  gradient: string;
}> = [
  { id: 'void', name: 'Void', emoji: '⚫', desc: 'Pure immersion, nothing but the video', gradient: 'from-zinc-900 to-black' },
  { id: 'luxury-cinema', name: 'VR Cinema', emoji: '🎬', desc: 'Grand theater with velvet seats', gradient: 'from-purple-950 to-zinc-900' },
  { id: 'space-station', name: 'Space Station', emoji: '🚀', desc: 'Zero-gravity overlooking Earth', gradient: 'from-blue-950 to-black' },
  { id: 'zen-garden', name: 'Zen Garden', emoji: '🎋', desc: 'Peaceful Japanese garden at dusk', gradient: 'from-green-950 to-zinc-900' },
  { id: 'arctic', name: 'Arctic Aurora', emoji: '🌌', desc: 'Northern lights over frozen tundra', gradient: 'from-cyan-950 to-blue-950' },
];

export function VREnvironmentSelector({ onClose }: { onClose: () => void }) {
  const { environment, setEnvironment } = usePlayerStore();

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm z-30"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="vr-hud rounded-2xl p-6 w-full max-w-md mx-4"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-bold text-vr-accent tracking-wider">VR ENVIRONMENT</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
            <X size={16} className="text-zinc-400" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {ENVIRONMENTS.map((env) => (
            <button
              key={env.id}
              onClick={() => { setEnvironment(env.id); onClose(); }}
              className={`flex items-center gap-4 p-3.5 rounded-xl border text-left transition-all ${
                environment === env.id
                  ? 'border-vr-accent bg-vr-primary/20 shadow-vr-glow-sm'
                  : 'border-white/10 hover:border-white/20 hover:bg-white/5'
              }`}
            >
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${env.gradient} flex items-center justify-center text-xl flex-shrink-0 border border-white/10`}>
                {env.emoji}
              </div>
              <div>
                <p className={`text-sm font-semibold ${environment === env.id ? 'text-vr-accent' : 'text-zinc-200'}`}>
                  {env.name}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">{env.desc}</p>
              </div>
              {environment === env.id && (
                <div className="ml-auto w-2 h-2 rounded-full bg-vr-accent flex-shrink-0" />
              )}
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
