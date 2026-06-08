"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Bell, Clock, History, ThumbsUp, Users, PlaySquare, BarChart3, DollarSign, Settings } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/lib/utils";
const nav = [{ href:"/", icon:Home, label:"Home" },{ href:"/explore", icon:Compass, label:"Explore" },{ href:"/subscriptions", icon:Users, label:"Subscriptions", auth:true }];
const lib = [{ href:"/history", icon:History, label:"History", auth:true },{ href:"/watch-later", icon:Clock, label:"Watch Later", auth:true },{ href:"/vr-room", icon:PlaySquare, label:"VR Rooms" }];
const creator = [{ href:"/dashboard/content", icon:BarChart3, label:"Studio" },{ href:"/dashboard/analytics", icon:BarChart3, label:"Analytics" },{ href:"/dashboard/monetization", icon:DollarSign, label:"Monetization" }];
function Item({ href, icon:Icon, label, active }: { href:string; icon:React.ElementType; label:string; active:boolean }) {
  return <Link href={href}><div className={cn("flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all relative",active?"bg-vr-primary/20 text-vr-accent":"text-zinc-400 hover:text-zinc-100 hover:bg-surface-2")}>{active&&<div className="absolute left-0 top-0 bottom-0 w-0.5 bg-vr-accent rounded-r"/>}<Icon size={18} className={cn("flex-shrink-0",active?"text-vr-accent":"text-zinc-500")}/><span className="text-sm font-medium">{label}</span></div></Link>;
}
export function Sidebar() {
  const p = usePathname(); const { isAuthenticated, user } = useAuthStore();
  const active = (href: string) => href==="/" ? p==="/" : p.startsWith(href);
  return (
    <aside className="hidden lg:flex flex-col w-60 h-full border-r border-surface-2 bg-surface-0 pt-2 pb-6 overflow-y-auto flex-shrink-0">
      <nav className="flex-1 px-3 space-y-0.5">
        {nav.map(i => (i.auth&&!isAuthenticated?null:<Item key={i.href} {...i} active={active(i.href)} />))}
        {isAuthenticated && <><p className="px-3 py-1 text-xs font-display font-semibold text-zinc-600 uppercase tracking-widest mt-4 mb-1">Library</p>{lib.map(i=>(i.auth&&!isAuthenticated?null:<Item key={i.href} {...i} active={active(i.href)} />))}</>}
        {isAuthenticated && (user?.role==="creator"||user?.role==="admin") && <><p className="px-3 py-1 text-xs font-display font-semibold text-zinc-600 uppercase tracking-widest mt-4 mb-1">Creator</p>{creator.map(i=><Item key={i.href} {...i} active={active(i.href)} />)}</>}
      </nav>
      {isAuthenticated && <div className="px-3 mt-auto pt-4 border-t border-surface-2"><Item href="/profile/settings" icon={Settings} label="Settings" active={active("/profile/settings")} /></div>}
    </aside>
  );
}
