"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Upload, Bell, LogOut, Settings, X, Headset } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { generateAvatarFallback } from "@/lib/utils";
export function Navbar() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [q, setQ] = useState(""), [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const onSearch = (e: React.FormEvent) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); };
  return (
    <header className="sticky top-0 z-50 h-16 flex items-center justify-between px-4 bg-surface-0/95 backdrop-blur-md border-b border-surface-2">
      <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-vr-primary flex items-center justify-center animate-glow"><Headset size={18} className="text-white" /></div>
        <span className="font-display font-bold text-lg tracking-wider hidden sm:block"><span className="text-vr-accent">VR</span><span className="text-white">Stream</span></span>
      </Link>
      <form onSubmit={onSearch} className="flex-1 max-w-2xl mx-4">
        <div className={`relative flex items-center rounded-full border transition-all ${focused?"border-vr-accent bg-surface-1 shadow-vr-glow-sm":"border-surface-2 bg-surface-1"}`}>
          <Search size={16} className={`absolute left-4 ${focused?"text-vr-accent":"text-zinc-500"}`} />
          <input ref={inputRef} value={q} onChange={e=>setQ(e.target.value)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} placeholder="Search VR experiences…" className="w-full bg-transparent pl-10 pr-10 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none" />
          {q && <button type="button" className="absolute right-3 p-1 rounded-full hover:bg-surface-2" onClick={()=>{setQ("");inputRef.current?.focus();}}><X size={14} className="text-zinc-400" /></button>}
        </div>
      </form>
      <div className="flex items-center gap-2 flex-shrink-0">
        {isAuthenticated ? (
          <>
            <Link href="/upload"><button className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg bg-vr-primary hover:bg-vr-secondary transition-colors text-sm font-medium text-white"><Upload size={15} /><span className="hidden md:block">Upload</span></button></Link>
            <Link href="/notifications"><button className="relative p-2 rounded-lg hover:bg-surface-2 transition-colors"><Bell size={20} className="text-zinc-300" /><span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-vr-accent" /></button></Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-full ring-2 ring-transparent hover:ring-vr-accent/50 transition-all">
                  <Avatar className="w-9 h-9"><AvatarImage src={user?.avatarUrl ?? undefined} /><AvatarFallback className="bg-vr-primary text-white text-sm font-bold">{generateAvatarFallback(user?.displayName ?? user?.username ?? "U")}</AvatarFallback></Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-surface-1 border-surface-2">
                <div className="px-3 py-2 border-b border-surface-2"><p className="text-sm font-semibold">{user?.displayName ?? user?.username}</p><p className="text-xs text-zinc-500">@{user?.username}</p></div>
                <DropdownMenuItem asChild><Link href={`/profile/${user?.id}`} className="flex items-center gap-2 cursor-pointer"><Settings size={14} /> Profile</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/profile/settings" className="flex items-center gap-2 cursor-pointer"><Settings size={14} /> Settings</Link></DropdownMenuItem>
                <DropdownMenuSeparator className="bg-surface-2" />
                <DropdownMenuItem className="flex items-center gap-2 text-red-400 cursor-pointer" onClick={()=>{logout();router.push("/auth/login");}}><LogOut size={14} /> Sign Out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/auth/login"><button className="px-4 py-2 text-sm text-zinc-300 hover:text-white transition-colors">Sign In</button></Link>
            <Link href="/auth/register"><button className="px-4 py-2 rounded-lg bg-vr-primary hover:bg-vr-secondary transition-colors text-sm font-medium text-white">Get Started</button></Link>
          </div>
        )}
      </div>
    </header>
  );
}
