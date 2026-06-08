'use client';
// apps/web/components/vr/VRRoomInvite.tsx
import { useState } from 'react';
import { Users, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useToast } from '@/components/ui/use-toast';

export function VRRoomInvite({ videoId, videoTitle }: { videoId: string; videoTitle: string }) {
  const { isAuthenticated } = useAuthStore();
  const { toast } = useToast();
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  const createRoom = async () => {
    if (!isAuthenticated) { toast({ title: 'Sign in to create a VR room' }); return; }
    setIsCreating(true);
    try {
      const res = await api.post<{ id: string }>('/vr-rooms', {
        videoId, name: `Watching: ${videoTitle.slice(0, 40)}`, isPublic: true, maxParticipants: 20,
      });
      if (res.success && res.data) router.push(`/vr-room/${res.data.id}`);
    } catch { toast({ title: 'Failed to create room', variant: 'destructive' }); }
    finally { setIsCreating(false); }
  };

  return (
    <div className="flex items-center justify-between p-4 bg-surface-1 rounded-xl border border-surface-2">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-vr-primary/20 flex items-center justify-center">
          <Users size={18} className="text-vr-accent" />
        </div>
        <div>
          <p className="text-sm font-semibold text-zinc-200">Watch Together in VR</p>
          <p className="text-xs text-zinc-500">Create a shared room for up to 20 people</p>
        </div>
      </div>
      <button onClick={createRoom} disabled={isCreating}
        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-vr-primary hover:bg-vr-secondary text-white text-sm font-medium transition-colors disabled:opacity-50">
        <Plus size={15} />
        {isCreating ? 'Creating…' : 'Create Room'}
      </button>
    </div>
  );
}
