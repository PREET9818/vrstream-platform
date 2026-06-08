'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Users, Play } from 'lucide-react';
import { api } from '@/lib/api';
import type { VRRoom } from '@vrstream/types';

export function FeaturedRoom() {
  const { data: rooms } = useQuery({
    queryKey: ['vr-rooms', 'public'],
    queryFn: async () => {
      const res = await api.get<{ rooms: VRRoom[] }>('/feed/vr-rooms?limit=1');
      return res.data?.rooms ?? [];
    },
  });

  const room = rooms?.[0];
  if (!room) return null;

  return (
    <div className="mx-6 mt-6 p-5 rounded-2xl vr-glow-border bg-surface-1 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-vr-primary/20 flex items-center justify-center animate-glow flex-shrink-0">
          <Users size={22} className="text-vr-accent" />
        </div>
        <div>
          <p className="text-xs font-display text-vr-accent tracking-widest uppercase mb-0.5">Live VR Room</p>
          <p className="font-semibold text-zinc-100">{room.name ?? 'Community Watch Party'}</p>
          <p className="text-xs text-zinc-500 mt-0.5">
            {room.currentParticipants}/{room.maxParticipants} viewers in {room.environment}
          </p>
        </div>
      </div>
      <Link href={`/vr-room/${room.id}`}>
        <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-vr-primary hover:bg-vr-secondary text-white text-sm font-semibold transition-all shadow-vr-glow-sm flex-shrink-0">
          <Play size={15} className="fill-white" />
          Join Room
        </button>
      </Link>
    </div>
  );
}
