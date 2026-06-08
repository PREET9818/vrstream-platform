import { Suspense } from 'react';
import { Compass } from 'lucide-react';
import { HomeFeed } from '@/components/video/HomeFeed';
import { CategoryFilter } from '@/components/video/CategoryFilter';
export const metadata = { title: 'Explore VR | VRStream' };
export default function ExplorePage() {
  return (
    <div className="px-6 py-6 pb-24">
      <div className="flex items-center gap-3 mb-6"><div className="w-10 h-10 rounded-xl bg-vr-primary/20 flex items-center justify-center"><Compass size={20} className="text-vr-accent" /></div><div><h1 className="font-display text-2xl font-bold tracking-wider vr-badge">EXPLORE</h1><p className="text-zinc-500 text-sm mt-0.5">Discover immersive 360° VR experiences worldwide</p></div></div>
      <div className="mb-6"><Suspense><CategoryFilter /></Suspense></div>
      <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">{Array.from({length:8}).map((_,i)=><div key={i}><div className="aspect-video thumbnail-skeleton rounded-xl mb-3"/><div className="h-4 thumbnail-skeleton rounded w-3/4"/></div>)}</div>}>
        <HomeFeed />
      </Suspense>
    </div>
  );
}
