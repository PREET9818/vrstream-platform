'use client';
// apps/web/app/vr-room/roomId/page.tsx
import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Send, Mic, MicOff, LogOut, Crown } from 'lucide-react';
import { VRPlayer } from '@/components/vr/VRPlayer';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import { generateAvatarFallback, formatTimeAgo } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';
import type { VRRoom, VideoStreamInfo, VRRoomMessage } from '@vrstream/types';

interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  message: string;
  timestamp: number;
}

export default function VRRoomPage() {
  const params = useParams();
  const roomId = params.roomId as string;
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { toast } = useToast();

  const wsRef = useRef<WebSocket | null>(null);
  const [participants, setParticipants] = useState<Array<{ userId: string; username: string; avatarUrl?: string }>>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isMuted, setIsMuted] = useState(true);
  const [streamInfo, setStreamInfo] = useState<VideoStreamInfo | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const { data: room, isLoading } = useQuery({
    queryKey: ['vr-room', roomId],
    queryFn: async () => {
      const res = await api.get<VRRoom>(`/vr-rooms/${roomId}`);
      return res.data;
    },
  });

  // Connect WebSocket
  useEffect(() => {
    if (!room || !user) return;

    const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:3007'}/vr-rooms/${roomId}/ws?userId=${user.id}&username=${encodeURIComponent(user.displayName ?? user.username)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      toast({ title: '🥽 Joined VR Room', description: `You joined "${room.name ?? 'VR Watch Party'}"` });
    };

    ws.onmessage = (event) => {
      try {
        const msg: VRRoomMessage = JSON.parse(event.data);
        handleMessage(msg);
      } catch { /* ignore parse errors */ }
    };

    ws.onclose = () => {
      toast({ title: 'Disconnected from VR room' });
    };

    ws.onerror = () => {
      toast({ title: 'Connection error', description: 'Lost connection to VR room', variant: 'destructive' });
    };

    // Load stream info for the video
    api.get<VideoStreamInfo>(`/videos/${room.videoId}/stream`).then((res) => {
      if (res.success && res.data) setStreamInfo(res.data);
    });

    return () => {
      ws.close();
    };
  }, [room, user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleMessage = (msg: VRRoomMessage) => {
    switch (msg.type) {
      case 'ROOM_STATE': {
        const payload = msg.payload as { participants: Array<{ userId: string; username: string; avatarUrl?: string }> };
        setParticipants(payload.participants ?? []);
        break;
      }
      case 'USER_JOINED': {
        const p = msg.payload as { userId: string; username: string; avatarUrl?: string };
        setParticipants((prev) => [...prev.filter((x) => x.userId !== p.userId), p]);
        break;
      }
      case 'USER_LEFT': {
        const p = msg.payload as { userId: string };
        setParticipants((prev) => prev.filter((x) => x.userId !== p.userId));
        break;
      }
      case 'CHAT': {
        const p = msg.payload as { userId: string; username: string; message: string; time: number };
        setChatMessages((prev) => [...prev.slice(-99), { id: crypto.randomUUID(), userId: p.userId, username: p.username, message: p.message, timestamp: p.time }]);
        break;
      }
      case 'KICKED': {
        toast({ title: 'You were removed from the room', variant: 'destructive' });
        router.push('/');
        break;
      }
    }
  };

  const sendChat = () => {
    if (!chatInput.trim() || !wsRef.current) return;
    wsRef.current.send(JSON.stringify({ type: 'CHAT', payload: chatInput.trim(), timestamp: Date.now() }));
    setChatInput('');
  };

  const leaveRoom = async () => {
    wsRef.current?.close();
    await api.post(`/vr-rooms/${roomId}/leave`);
    router.push('/');
  };

  if (isLoading || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-2 border-vr-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-zinc-400 text-sm">Joining VR room…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-0 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-2 bg-surface-1">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-vr-primary/20 flex items-center justify-center">
            <Users size={16} className="text-vr-accent" />
          </div>
          <div>
            <p className="font-semibold text-sm text-zinc-100">{room.name ?? 'VR Watch Party'}</p>
            <p className="text-xs text-zinc-500">{participants.length} viewers · {room.environment}</p>
          </div>
        </div>
        <button onClick={leaveRoom} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm transition-colors">
          <LogOut size={14} />
          Leave
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* VR Player */}
        <div className="flex-1 flex flex-col">
          {streamInfo ? (
            <VRPlayer videoId={room.videoId} streamInfo={streamInfo} />
          ) : (
            <div className="flex-1 flex items-center justify-center bg-black">
              <div className="text-center">
                <div className="w-12 h-12 border-2 border-vr-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-zinc-500 text-sm">Loading VR content…</p>
              </div>
            </div>
          )}
        </div>

        {/* Right sidebar: participants + chat */}
        <div className="w-72 flex-shrink-0 flex flex-col border-l border-surface-2 bg-surface-1">
          {/* Participants */}
          <div className="p-3 border-b border-surface-2">
            <p className="text-xs font-display font-semibold text-zinc-500 uppercase tracking-widest mb-2">
              Viewers ({participants.length})
            </p>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {participants.map((p) => (
                <div key={p.userId} className="flex items-center gap-2">
                  <Avatar className="w-6 h-6">
                    <AvatarImage src={p.avatarUrl} />
                    <AvatarFallback className="bg-vr-primary/30 text-vr-accent text-xs">
                      {generateAvatarFallback(p.username)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs text-zinc-300 truncate">{p.username}</span>
                  {p.userId === room.hostId && (
                    <Crown size={11} className="text-vr-accent flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Chat */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <p className="px-3 pt-3 pb-1 text-xs font-display font-semibold text-zinc-500 uppercase tracking-widest">
              Spatial Chat
            </p>
            <div className="flex-1 overflow-y-auto px-3 space-y-2 py-2">
              <AnimatePresence initial={false}>
                {chatMessages.map((msg) => (
                  <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="group">
                    <span className="text-xs font-semibold text-vr-accent">{msg.username} </span>
                    <span className="text-xs text-zinc-300">{msg.message}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              <div ref={chatEndRef} />
            </div>

            {/* Chat input */}
            <div className="p-3 border-t border-surface-2">
              <div className="flex items-center gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') sendChat(); }}
                  placeholder="Say something…"
                  maxLength={200}
                  className="flex-1 bg-surface-2 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-vr-accent/50 border border-surface-3"
                />
                <button onClick={sendChat} className="p-2 rounded-lg bg-vr-primary hover:bg-vr-secondary text-white transition-colors">
                  <Send size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
