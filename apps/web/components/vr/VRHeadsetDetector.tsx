'use client';
// apps/web/components/vr/VRHeadsetDetector.tsx
import { motion, AnimatePresence } from 'framer-motion';
import { Headset, Monitor } from 'lucide-react';

const SUPPORTED = [
  { name: 'Meta Quest 2/3/Pro', icon: '🥽' },
  { name: 'Apple Vision Pro', icon: '🍎' },
  { name: 'PlayStation VR2', icon: '🎮' },
  { name: 'HTC Vive / Index', icon: '🔵' },
];

interface Props {
  isVRSupported: boolean | null;
  onEnterVR: () => void;
}

export function VRHeadsetDetector({ isVRSupported, onEnterVR }: Props) {
  if (isVRSupported === null || isVRSupported === true) return null;

  return (
    <div className="absolute top-4 left-4 right-4 pointer-events-none">
      <motion.div
        className="vr-hud rounded-xl p-3 flex items-center gap-3"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Monitor size={18} className="text-zinc-400 flex-shrink-0" />
        <div className="flex-1">
          <p className="text-xs font-semibold text-zinc-300">Desktop Preview Mode</p>
          <p className="text-xs text-zinc-500">Drag to look around. Connect a VR headset for full immersion.</p>
        </div>
      </motion.div>
    </div>
  );
}
