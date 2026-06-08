'use client';
// apps/web/app/auth/register/page.tsx
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Headset, Mail, Lock, User, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';

const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'At least 3 characters')
    .max(32, 'At most 32 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, underscores'),
  email: z.string().email('Enter a valid email'),
  displayName: z.string().min(1, 'Required').max(64).optional(),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Must include uppercase')
    .regex(/[a-z]/, 'Must include lowercase')
    .regex(/\d/, 'Must include a number'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type RegisterForm = z.infer<typeof registerSchema>;

const passwordRules = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'One number', test: (p: string) => /\d/.test(p) },
];

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const password = watch('password', '');

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      const res = await api.post('/auth/register', {
        username: data.username,
        email: data.email,
        password: data.password,
        displayName: data.displayName,
      }, { skipAuth: true });

      if (!res.success) {
        toast({ title: 'Registration failed', description: res.error?.message, variant: 'destructive' });
        return;
      }
      setSuccess(true);
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
        <motion.div
          className="max-w-md w-full text-center vr-glow-border rounded-2xl p-10 bg-surface-1"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <div className="w-20 h-20 mx-auto rounded-full bg-vr-primary/20 flex items-center justify-center mb-6 animate-glow">
            <CheckCircle2 size={40} className="text-vr-accent" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-100 mb-2">Almost there!</h2>
          <p className="text-zinc-400 text-sm mb-6">
            We&apos;ve sent a verification link to your email. Click it to activate your account
            and enter the VRStream universe.
          </p>
          <Link href="/auth/login">
            <button className="w-full py-3 rounded-xl bg-vr-primary hover:bg-vr-secondary text-white font-semibold text-sm transition-colors shadow-vr-glow-sm">
              Back to Sign In
            </button>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-vr-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/3 w-64 h-64 bg-vr-neon/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        className="relative w-full max-w-md"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="vr-glow-border rounded-2xl p-8 bg-surface-1">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-vr-primary flex items-center justify-center animate-glow">
              <Headset size={20} className="text-white" />
            </div>
            <span className="font-display font-bold text-2xl tracking-wider">
              <span className="text-vr-accent">VR</span><span className="text-white">Stream</span>
            </span>
          </div>

          <h1 className="text-2xl font-bold text-zinc-100 mb-1">Create account</h1>
          <p className="text-zinc-500 text-sm mb-8">Join the world&apos;s first VR-native video platform</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Display name */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-300">Display Name</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  {...register('displayName')}
                  placeholder="Your name"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-surface-2 border border-surface-3 focus:border-vr-accent text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-300">Username</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">@</span>
                <input
                  {...register('username')}
                  placeholder="coolname123"
                  className={`w-full pl-8 pr-4 py-3 rounded-xl bg-surface-2 border text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors ${
                    errors.username ? 'border-red-500' : 'border-surface-3 focus:border-vr-accent'
                  }`}
                />
              </div>
              {errors.username && <p className="text-xs text-red-400">{errors.username.message}</p>}
            </div>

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
              <label className="text-sm font-medium text-zinc-300">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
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
              {/* Password strength */}
              {password && (
                <div className="grid grid-cols-2 gap-1 mt-2">
                  {passwordRules.map((rule) => (
                    <div key={rule.label} className={`flex items-center gap-1.5 text-xs transition-colors ${rule.test(password) ? 'text-green-400' : 'text-zinc-600'}`}>
                      <CheckCircle2 size={11} className={rule.test(password) ? 'text-green-400' : 'text-zinc-700'} />
                      {rule.label}
                    </div>
                  ))}
                </div>
              )}
              {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
            </div>

            {/* Confirm password */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-300">Confirm Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  {...register('confirmPassword')}
                  type="password"
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl bg-surface-2 border text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors ${
                    errors.confirmPassword ? 'border-red-500' : 'border-surface-3 focus:border-vr-accent'
                  }`}
                />
              </div>
              {errors.confirmPassword && <p className="text-xs text-red-400">{errors.confirmPassword.message}</p>}
            </div>

            <p className="text-xs text-zinc-600">
              By creating an account you agree to our{' '}
              <Link href="/terms" className="text-vr-accent hover:underline">Terms of Service</Link>{' '}
              and{' '}
              <Link href="/privacy" className="text-vr-accent hover:underline">Privacy Policy</Link>.
            </p>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-vr-primary hover:bg-vr-secondary text-white font-semibold text-sm transition-all shadow-vr-glow-sm hover:shadow-vr-glow disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account…
                </span>
              ) : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-zinc-500 mt-6">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-vr-accent hover:text-vr-accent/80 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
