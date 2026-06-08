'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
const CATEGORIES = ['All', 'Travel', 'Adventure', 'Nature', 'Education', 'Entertainment', 'Gaming', 'Sports', 'Arts', 'Science', 'Technology', 'Meditation'];
export function CategoryFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const active = searchParams.get('category') ?? 'All';
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {CATEGORIES.map((cat) => (
        <button key={cat}
          onClick={() => router.push(cat === 'All' ? '/' : `/?category=${cat}`)}
          className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
            active === cat || (cat === 'All' && !searchParams.get('category'))
              ? 'bg-vr-primary text-white shadow-vr-glow-sm'
              : 'bg-surface-1 border border-surface-2 text-zinc-400 hover:text-zinc-200 hover:border-surface-3'
          }`}>
          {cat}
        </button>
      ))}
    </div>
  );
}
