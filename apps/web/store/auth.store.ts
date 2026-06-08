import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User, AuthTokens } from '@vrstream/types';
interface AuthState { user: User|null; tokens: AuthTokens|null; isLoading: boolean; isAuthenticated: boolean; setUser:(u:User|null)=>void; setTokens:(t:AuthTokens|null)=>void; setLoading:(l:boolean)=>void; login:(u:User,t:AuthTokens)=>void; logout:()=>void; updateUser:(p:Partial<User>)=>void; }
export const useAuthStore = create<AuthState>()(persist((set,get) => ({
  user: null, tokens: null, isLoading: true, isAuthenticated: false,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setTokens: (tokens) => set({ tokens }),
  setLoading: (isLoading) => set({ isLoading }),
  login: (user, tokens) => set({ user, tokens, isAuthenticated: true, isLoading: false }),
  logout: () => set({ user: null, tokens: null, isAuthenticated: false, isLoading: false }),
  updateUser: (partial) => { const u=get().user; if (u) set({ user: { ...u, ...partial } }); },
}), { name: 'vrstream-auth', storage: createJSONStorage(()=>localStorage), partialize: (s) => ({ user: s.user, tokens: s.tokens }) }));
