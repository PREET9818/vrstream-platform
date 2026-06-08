'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, Upload, Bell, User } from 'lucide-react';
import { cn } from '@/lib/utils';
const items = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/explore', icon: Compass, label: 'Explore' },
  { href: '/upload', icon: Upload, label: 'Upload' },
  { href: '/notifications', icon: Bell, label: 'Alerts' },
  { href: '/profile', icon: User, label: 'Profile' },
];
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-1/95 backdrop-blur-md border-t border-surface-2 flex pb-safe">
      {items.map(({ href, icon: Icon, label }) => {
        const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className="flex-1 flex flex-col items-center py-2.5 gap-0.5">
            <Icon size={22} className={active ? 'text-vr-accent' : 'text-zinc-500'} />
            <span className={cn('text-[10px] font-medium', active ? 'text-vr-accent' : 'text-zinc-500')}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
