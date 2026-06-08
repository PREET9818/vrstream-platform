'use client';
import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Eye, Clock, MoreVertical, BookmarkPlus, Share2, Flag } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatNumber, formatTimeAgo, formatDuration } from '@/lib/utils';
import type { VideoWithChannel } from '@vrstream/types';
interface Props { video: VideoWithChannel; layout?: 'grid' | 'list'; showChannel?: boolean; priority?: boolean; }
export function VideoCard({ video, layout = 'grid', showChannel = true, priority = false }: Props) {
  const [hovering, setHovering] = useState(false);
  const [previewErr, setPreviewErr] = useState(false);
  const previewRef = useRef<HTMLVideoElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const topQ = video.availableQualities?.[video.availableQualities.length - 1];
  const qColors: Record<string,string> = { '12K': 'text-vr-neon border-vr-neon/30 bg-vr-neon/10', '8K': 'text-purple-300 border-purple-500/30 bg-purple-500/10', '6K': 'text-blue-300 border-blue-500/30 bg-blue-500/10', '4K': 'text-zinc-300 border-zinc-500/30 bg-zinc-500/10' };
  const onEnter = useCallback(() => { timer.current = setTimeout(() => { setHovering(true); previewRef.current?.play().catch(() => setPreviewErr(true)); }, 600); }, []);
  const onLeave = useCallback(() => { clearTimeout(timer.current); setHovering(false); if (previewRef.current) { previewRef.current.pause(); previewRef.current.currentTime = 0; } }, []);
  if (layout === 'list') return (
    <Link href={`/watch/${video.id}`}>
      <motion.div className="vr-card flex gap-3 p-3 group" whileHover={{ x: 3 }}>
        <div className="relative w-44 aspect-video rounded-lg overflow-hidden bg-surface-2 flex-shrink-0">
          {video.thumbnailUrl && <Image src={video.thumbnailUrl} alt={video.title} fill className="object-cover" />}
          {video.durationSeconds && <span className="absolute bottom-1 right-1 px-1 py-0.5 bg-black/80 text-white text-xs font-mono rounded">{formatDuration(video.durationSeconds)}</span>}
        </div>
        <div className="flex-1 min-w-0 py-1">
          <h3 className="text-sm font-semibold line-clamp-2 group-hover:text-vr-accent transition-colors">{video.title}</h3>
          {showChannel && <p className="text-xs text-zinc-500 mt-1">{video.channel?.name}</p>}
          <div className="flex items-center gap-2 mt-2 text-xs text-zinc-600"><Eye size={11} />{formatNumber(Number(video.viewCount))} · {formatTimeAgo(video.publishedAt ?? video.createdAt)}</div>
        </div>
      </motion.div>
    </Link>
  );
  return (
    <motion.div className="group cursor-pointer" initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.3 }} onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <Link href={`/watch/${video.id}`}>
        <div className="relative aspect-video rounded-xl overflow-hidden bg-surface-2 mb-3">
          {video.thumbnailUrl ? <Image src={video.thumbnailUrl} alt={video.title} fill sizes="(max-width:640px) 100vw,(max-width:1024px) 50vw,33vw" className={`object-cover transition-all duration-500 ${hovering ? 'scale-105 opacity-0' : 'opacity-100'}`} priority={priority} /> : <div className="absolute inset-0 thumbnail-skeleton" />}
          {video.previewUrl && !previewErr && <video ref={previewRef} src={video.previewUrl} muted playsInline loop onError={() => setPreviewErr(true)} className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${hovering ? 'opacity-100' : 'opacity-0'}`} />}
          <div className="absolute top-2 left-2 flex gap-1"><span className="px-1.5 py-0.5 rounded text-xs font-display font-bold text-vr-neon border border-vr-neon/40 bg-black/70">360°</span><span className="px-1.5 py-0.5 rounded text-xs font-display font-bold text-vr-accent border border-vr-accent/40 bg-black/70">VR</span></div>
          {topQ && <span className={`absolute top-2 right-2 px-1.5 py-0.5 rounded text-xs font-mono font-bold border ${qColors[topQ] ?? qColors['4K']}`}>{topQ}</span>}
          {video.durationSeconds && <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-xs font-mono">{formatDuration(video.durationSeconds)}</span>}
        </div>
      </Link>
      <div className="flex gap-3">
        {showChannel && video.channel?.avatarUrl && <Link href={`/channel/${video.channel.id}`} className="flex-shrink-0"><div className="w-9 h-9 rounded-full overflow-hidden bg-surface-2 ring-1 ring-white/10 hover:ring-vr-accent/50 transition-all"><Image src={video.channel.avatarUrl} alt={video.channel.name} width={36} height={36} className="object-cover" /></div></Link>}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1">
            <Link href={`/watch/${video.id}`}><h3 className="text-sm font-medium line-clamp-2 leading-snug group-hover:text-vr-accent transition-colors">{video.title}</h3></Link>
            <DropdownMenu><DropdownMenuTrigger asChild><button className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-surface-2 transition-all flex-shrink-0"><MoreVertical size={14} className="text-zinc-400" /></button></DropdownMenuTrigger><DropdownMenuContent align="end" className="bg-surface-1 border-surface-2"><DropdownMenuItem className="cursor-pointer text-sm"><BookmarkPlus size={13} className="mr-2" />Watch Later</DropdownMenuItem><DropdownMenuItem className="cursor-pointer text-sm"><Share2 size={13} className="mr-2" />Share</DropdownMenuItem><DropdownMenuItem className="cursor-pointer text-sm text-red-400"><Flag size={13} className="mr-2" />Report</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
          </div>
          {showChannel && video.channel && <Link href={`/channel/${video.channel.id}`}><p className="text-xs text-zinc-500 hover:text-zinc-300 mt-0.5 transition-colors">{video.channel.name}{video.channel.isVerified && <span className="ml-1 text-vr-accent">✓</span>}</p></Link>}
          <div className="flex items-center gap-1.5 mt-1 text-xs text-zinc-600"><Eye size={11} />{formatNumber(Number(video.viewCount))} · {formatTimeAgo(video.publishedAt ?? video.createdAt)}</div>
        </div>
      </div>
    </motion.div>
  );
}
