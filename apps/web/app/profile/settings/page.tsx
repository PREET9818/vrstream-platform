'use client';
import { useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import { Settings, User, Shield, Bell, Headset } from 'lucide-react';
const ENVS = ['void','luxury-cinema','space-station','zen-garden','arctic'];
export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const save = async () => {
    setSaving(true);
    const res = await api.patch(`/users/${user?.id}/profile`, { displayName, bio });
    if (res.success) { updateUser({ displayName, bio }); toast({ title: 'Profile updated' }); }
    else toast({ title: 'Error saving', variant: 'destructive' });
    setSaving(false);
  };
  const tabs = [{ id: 'profile', label: 'Profile', icon: User }, { id: 'vr', label: 'VR', icon: Headset }, { id: 'notifications', label: 'Alerts', icon: Bell }, { id: 'security', label: 'Security', icon: Shield }];
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 pb-24">
      <div className="flex items-center gap-3 mb-8"><Settings size={24} className="text-vr-accent" /><h1 className="font-display text-2xl font-bold tracking-wider">Settings</h1></div>
      <div className="flex gap-6">
        <aside className="w-44 flex-shrink-0">
          <nav className="space-y-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all ${activeTab === id ? 'bg-vr-primary/20 text-vr-accent' : 'text-zinc-400 hover:bg-surface-2 hover:text-zinc-200'}`}>
                <Icon size={16} />{label}
              </button>
            ))}
          </nav>
        </aside>
        <div className="flex-1">
          {activeTab === 'profile' && (
            <div className="vr-card p-6 space-y-4">
              <h2 className="font-semibold text-zinc-200">Profile</h2>
              <div><label className="block text-sm text-zinc-400 mb-1.5">Display Name</label><input value={displayName} onChange={e => setDisplayName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-surface-2 border border-surface-3 focus:border-vr-accent text-sm text-zinc-200 focus:outline-none" /></div>
              <div><label className="block text-sm text-zinc-400 mb-1.5">Bio</label><textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} className="w-full px-4 py-2.5 rounded-xl bg-surface-2 border border-surface-3 focus:border-vr-accent text-sm text-zinc-200 focus:outline-none resize-none" /></div>
              <div><label className="block text-sm text-zinc-400 mb-1.5">Email</label><input value={user?.email ?? ''} disabled className="w-full px-4 py-2.5 rounded-xl bg-surface-2 border border-surface-3 text-sm text-zinc-500 cursor-not-allowed" /></div>
              <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-vr-primary hover:bg-vr-secondary text-white text-sm font-medium transition-colors disabled:opacity-50">{saving ? 'Saving…' : 'Save Changes'}</button>
            </div>
          )}
          {activeTab === 'vr' && (
            <div className="vr-card p-6 space-y-4">
              <h2 className="font-semibold text-zinc-200">VR Preferences</h2>
              <div><label className="block text-sm text-zinc-400 mb-1.5">Default Environment</label><select defaultValue={user?.preferredEnvironment ?? 'void'} className="w-full px-4 py-2.5 rounded-xl bg-surface-2 border border-surface-3 text-sm text-zinc-200 focus:outline-none">{ENVS.map(e => <option key={e} value={e}>{e}</option>)}</select></div>
              <div className="space-y-3">{[['Enable Hand Tracking','hand_tracking'],['Enable Eye Tracking','eye_tracking'],['Spatial Subtitles','spatial_subs']].map(([label, key]) => (
                <label key={key} className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-zinc-300">{label}</span>
                  <div className="relative"><input type="checkbox" defaultChecked className="sr-only peer" /><div className="w-11 h-6 bg-surface-3 peer-checked:bg-vr-primary rounded-full transition-colors" /><div className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow" /></div>
                </label>
              ))}</div>
            </div>
          )}
          {activeTab === 'notifications' && (
            <div className="vr-card p-6 space-y-4">
              <h2 className="font-semibold text-zinc-200">Notification Preferences</h2>
              {[['New videos from subscriptions','notify_videos'],['Comments on your content','notify_comments'],['VR room invites','notify_vr'],['New subscribers','notify_subs'],['Revenue payouts','notify_payouts']].map(([label, key]) => (
                <label key={key} className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-zinc-300">{label}</span>
                  <div className="relative"><input type="checkbox" defaultChecked className="sr-only peer" /><div className="w-11 h-6 bg-surface-3 peer-checked:bg-vr-primary rounded-full transition-colors" /><div className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow" /></div>
                </label>
              ))}
            </div>
          )}
          {activeTab === 'security' && (
            <div className="vr-card p-6 space-y-3">
              <h2 className="font-semibold text-zinc-200">Security</h2>
              <button className="w-full py-3 rounded-xl border border-surface-3 text-sm text-zinc-300 hover:bg-surface-2 transition-colors text-left px-4">Change Password</button>
              <button className="w-full py-3 rounded-xl border border-surface-3 text-sm text-zinc-300 hover:bg-surface-2 transition-colors text-left px-4">Manage Active Sessions</button>
              <button className="w-full py-3 rounded-xl border border-red-500/30 text-sm text-red-400 hover:bg-red-500/10 transition-colors text-left px-4">Delete Account</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
