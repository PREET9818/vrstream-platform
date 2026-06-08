import { Suspense } from 'react';
import { HomeFeed } from '@/components/video/HomeFeed';
import { TrendingCarousel } from '@/components/video/TrendingCarousel';
import { FeaturedRoom } from '@/components/vr/FeaturedRoom';
import { CategoryFilter } from '@/components/video/CategoryFilter';
export const metadata = { title: 'VRStream — Immersive VR Video' };
export default function HomePage() {
  return (
    <main className="flex-1 min-h-screen pb-24">
      <Suspense fallback={<div className="h-20 mx-6 mt-6 thumbnail-skeleton rounded-2xl" />}>
        <FeaturedRoom />
      </Suspense>
      <section className="px-6 mt-8">
        <h2 className="font-display text-lg font-bold tracking-wider mb-4">🔥 <span className="vr-badge">TRENDING</span></h2>
        <Suspense fallback={<div className="flex gap-4 overflow-hidden">{Array.from({length:4}).map((_,i) => <div key={i} className="flex-shrink-0 w-72 aspect-video thumbnail-skeleton rounded-xl" />)}</div>}>
          <TrendingCarousel />
        </Suspense>
      </section>
      <section className="px-6 mt-8"><CategoryFilter /></section>
      <section className="px-6 mt-6">
        <h2 className="font-display text-lg font-bold tracking-wider mb-4">FOR YOU</h2>
        <Suspense fallback={<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">{Array.from({length:8}).map((_,i) => <div key={i} className="space-y-3"><div className="aspect-video thumbnail-skeleton rounded-xl" /><div className="h-4 thumbnail-skeleton rounded" /></div>)}</div>}>
          <HomeFeed />
        </Suspense>
      </section>
    </main>
  );
}
