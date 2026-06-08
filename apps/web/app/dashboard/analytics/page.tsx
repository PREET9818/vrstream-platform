"use client";
import { BarChart3, Eye, Clock, Users, TrendingUp } from 'lucide-react';
export default function AnalyticsPage() {
  const stats = [{ label:'Total Views', value:'2.4M', icon:Eye, change:'+12%', c:'text-blue-400' },{ label:'Watch Hours', value:'18.7K', icon:Clock, change:'+8%', c:'text-green-400' },{ label:'Subscribers', value:'48.2K', icon:Users, change:'+340', c:'text-vr-accent' },{ label:'Revenue', value:'$1,240', icon:TrendingUp, change:'+24%', c:'text-yellow-400' }];
  return (
    <div className="px-6 py-8 pb-24 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-8"><BarChart3 size={24} className="text-vr-accent"/><h1 className="font-display text-2xl font-bold tracking-wider">Analytics</h1></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">{stats.map(({label,value,icon:Icon,change,c})=><div key={label} className="vr-card p-5"><div className="flex items-center justify-between mb-3"><span className="text-xs text-zinc-500">{label}</span><Icon size={16} className={c}/></div><p className="text-2xl font-bold">{value}</p><p className="text-xs text-green-400 mt-1">{change} this month</p></div>)}</div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="vr-card p-6"><h2 className="font-semibold text-zinc-200 mb-4">Views Over Time</h2><div className="h-48 flex items-end gap-2">{[40,65,45,80,60,90,75,85,70,95,88,100].map((h,i)=><div key={i} className="flex-1 rounded-t bg-gradient-to-t from-vr-primary to-vr-accent opacity-70 hover:opacity-100 transition-opacity" style={{height:`${h}%`}}/>)}</div><div className="flex justify-between mt-2 text-xs text-zinc-600">{['J','F','M','A','M','J','J','A','S','O','N','D'].map(m=><span key={m}>{m}</span>)}</div></div>
        <div className="vr-card p-6"><h2 className="font-semibold text-zinc-200 mb-4">Top Videos</h2><div className="space-y-3">{[{t:'360° Everest Summit',v:'842K',p:100},{t:'Deep Ocean VR',v:'631K',p:75},{t:'Tokyo Night Walk',v:'428K',p:51},{t:'Northern Lights 8K',v:'312K',p:37},{t:'Space Station',v:'198K',p:24}].map((v,i)=><div key={i}><div className="flex justify-between text-xs mb-1"><span className="text-zinc-300 truncate mr-4">{v.t}</span><span className="text-zinc-500">{v.v}</span></div><div className="h-1.5 bg-surface-2 rounded-full"><div className="h-full rounded-full bg-gradient-to-r from-vr-primary to-vr-accent" style={{width:`${v.p}%`}}/></div></div>)}</div></div>
      </div>
    </div>
  );
}
