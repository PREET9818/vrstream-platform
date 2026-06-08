'use client';
// apps/web/app/auth/login/page.tsx
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Headset, Mail, Lock } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { setTokens } from '@/lib/api';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import type { AuthResponse } from '@vrstream/types';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const res = await api.post<AuthResponse>('/auth/login', data, { skipAuth: true });
      if (!res.success || !res.data) {
        toast({ title: 'Error', description: res.error?.message ?? 'Login failed', variant: 'destructive' });
        return;
      }
      setTokens(res.data.tokens);
      login(res.data.user, res.data.tokens);
      router.push('/');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-vr-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-vr-neon/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        className="relative w-full max-w-md"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
      >
        {/* Card */}
        <div className="vr-glow-border rounded-2xl p-8 bg-surface-1">
          {/* Logo */}
          <div className="flex items-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-vr-primary flex items-center justify-center animate-glow">
              <Headset size={20} className="text-white" />
            </div>
            <span className="font-display font-bold text-2xl tracking-wider">
              <span className="text-vr-accent">VR</span>
              <span className="text-white">Stream</span>
            </span>
          </div>

          <h1 className="text-2xl font-bold text-zinc-100 mb-1">Welcome back</h1>
          <p className="text-zinc-500 text-sm mb-8">Sign in to your VRStream account</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-300">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  {...register('email')}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl bg-surface-2 border text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors ${
                    errors.email ? 'border-red-500' : 'border-surface-3 focus:border-vr-accent'
                  }`}
                />
              </div>
              {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-zinc-300">Password</label>
                <Link href="/auth/forgot-password" className="text-xs text-vr-accent hover:text-vr-accent/80 transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-10 py-3 rounded-xl bg-surface-2 border text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors ${
                    errors.password ? 'border-red-500' : 'border-surface-3 focus:border-vr-accent'
                  }`}
                />
                <button
                  type="button"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                  onClick={() => setShowPassword((p) => !p)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-vr-primary hover:bg-vr-secondary text-white font-semibold text-sm transition-all shadow-vr-glow-sm hover:shadow-vr-glow disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in…
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          {/* OAuth */}
          <div className="mt-6">
            <div className="relative flex items-center gap-3 text-zinc-600">
              <div className="flex-1 border-t border-surface-2" />
              <span className="text-xs">or continue with</span>
              <div className="flex-1 border-t border-surface-2" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <OAuthButton provider="google" label="Google" icon="G" />
              <OAuthButton provider="meta" label="Meta" icon="M" />
            </div>
          </div>

          <p className="text-center text-sm text-zinc-500 mt-8">
            Don&apos;t have an account?{' '}
            <Link href="/auth/register" className="text-vr-accent hover:text-vr-accent/80 font-medium transition-colors">
              Sign up free
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function OAuthButton({ provider, label, icon }: { provider: string; label: string; icon: string }) {
  const handleOAuth = () => {
    window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/auth/oauth/${provider}`;
  };
  return (
    <button
      onClick={handleOAuth}
      className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-surface-3 bg-surface-2 hover:bg-surface-3 text-sm text-zinc-300 font-medium transition-colors"
    >
      <span className="font-bold text-base">{icon}</span>
      {label}
    </button>
  );
}
