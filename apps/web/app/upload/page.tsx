'use client';
// apps/web/app/upload/page.tsx
import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Upload, CloudUpload, CheckCircle2, AlertTriangle,
  Headset, Film, Tag, Globe, Lock, Eye
} from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import { formatBytes } from '@/lib/utils';
import type { UploadInitiateRequest, VRType, VideoCategory, VideoVisibility } from '@vrstream/types';

const uploadSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().max(5000).optional(),
  vrType: z.enum(['equirectangular_mono', 'equirectangular_stereo', 'cubemap', 'vr180']),
  category: z.string().optional(),
  tags: z.string().optional(),
  visibility: z.enum(['public', 'unlisted', 'private']).default('public'),
});
type UploadForm = z.infer<typeof uploadSchema>;

type UploadStep = 'select' | 'details' | 'uploading' | 'done' | 'error';

const VR_TYPES: Array<{ value: VRType; label: string; desc: string }> = [
  { value: 'equirectangular_mono', label: 'Equirectangular 360°', desc: 'Standard 360° mono (2:1 ratio)' },
  { value: 'equirectangular_stereo', label: 'Stereo 360°', desc: '3D stereoscopic 360°' },
  { value: 'cubemap', label: 'Cubemap', desc: '6-face cube projection' },
  { value: 'vr180', label: 'VR180', desc: '180° front-facing stereo' },
];

const CATEGORIES: VideoCategory[] = [
  'Travel', 'Adventure', 'Nature', 'Education', 'Entertainment',
  'Gaming', 'Sports', 'Arts', 'Science', 'Technology', 'Meditation', 'Social',
];

const CHUNK_SIZE = 100 * 1024 * 1024; // 100MB

export default function UploadPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [step, setStep] = useState<UploadStep>('select');
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [transcodingProgress, setTranscodingProgress] = useState(0);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, control, formState: { errors } } = useForm<UploadForm>({
    resolver: zodResolver(uploadSchema),
    defaultValues: { vrType: 'equirectangular_mono', visibility: 'public' },
  });

  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.type.startsWith('video/')) {
      setFile(dropped);
      setStep('details');
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      setStep('details');
    }
  };

  const uploadChunks = async (
    file: File,
    presignedUrls: string[],
    onProgress: (pct: number) => void
  ): Promise<Array<{ ETag: string; PartNumber: number }>> => {
    const parts: Array<{ ETag: string; PartNumber: number }> = [];
    const totalChunks = presignedUrls.length;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const chunk = file.slice(start, end);

      const res = await fetch(presignedUrls[i], {
        method: 'PUT',
        body: chunk,
        headers: { 'Content-Type': file.type },
      });

      if (!res.ok) throw new Error(`Chunk ${i + 1} upload failed`);
      const etag = res.headers.get('ETag') ?? '';
      parts.push({ ETag: etag.replace(/"/g, ''), PartNumber: i + 1 });
      onProgress(Math.round(((i + 1) / totalChunks) * 100));
    }
    return parts;
  };

  const onSubmit = async (formData: UploadForm) => {
    if (!file || !isAuthenticated) return;
    setStep('uploading');
    setUploadProgress(0);

    try {
      const tags = formData.tags
        ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];

      const initiateRes = await api.post<{
        uploadId: string;
        videoId: string;
        presignedUrls: string[];
        totalChunks: number;
      }>('/upload/initiate', {
        filename: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        title: formData.title,
        description: formData.description,
        vrType: formData.vrType,
        category: formData.category,
        tags,
        visibility: formData.visibility,
      } satisfies UploadInitiateRequest);

      if (!initiateRes.success || !initiateRes.data) {
        throw new Error(initiateRes.error?.message ?? 'Failed to initiate upload');
      }

      const { uploadId: uid, presignedUrls } = initiateRes.data;
      setUploadId(uid);

      // Upload chunks
      const parts = await uploadChunks(file, presignedUrls, setUploadProgress);

      // Complete
      const completeRes = await api.post<{ videoId: string }>(`/upload/${uid}/complete`, { parts });
      if (!completeRes.success || !completeRes.data) {
        throw new Error(completeRes.error?.message ?? 'Failed to complete upload');
      }

      setVideoId(completeRes.data.videoId);

      // Poll transcoding progress
      const pollInterval = setInterval(async () => {
        const statusRes = await api.get<{ status: string; transcodingProgress: number }>(`/upload/${uid}/status`);
        if (statusRes.success && statusRes.data) {
          setTranscodingProgress(statusRes.data.transcodingProgress);
          if (statusRes.data.status === 'done') {
            clearInterval(pollInterval);
            setStep('done');
          } else if (statusRes.data.status === 'failed') {
            clearInterval(pollInterval);
            throw new Error('Transcoding failed. Please try again.');
          }
        }
      }, 5000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
      setStep('error');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Headset size={48} className="mx-auto text-zinc-600" />
          <p className="text-zinc-400">Sign in to upload VR content</p>
          <button onClick={() => router.push('/auth/login')} className="vr-button">
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-0 max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold">
          <span className="vr-badge">UPLOAD</span> VR Content
        </h1>
        <p className="text-zinc-500 mt-2 text-sm">
          Only 360° VR video is accepted. Minimum resolution: 4K (3840×2160)
        </p>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: File select */}
        {step === 'select' && (
          <motion.div
            key="select"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
          >
            <div
              className={`relative border-2 border-dashed rounded-2xl p-16 text-center transition-all cursor-pointer ${
                isDragging
                  ? 'border-vr-accent bg-vr-primary/10'
                  : 'border-surface-3 hover:border-vr-accent/50 hover:bg-surface-1'
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/quicktime,video/x-matroska,video/webm"
                className="hidden"
                onChange={handleFileSelect}
              />
              <motion.div
                animate={isDragging ? { scale: 1.1 } : { scale: 1 }}
                className="flex flex-col items-center gap-4"
              >
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center transition-colors ${isDragging ? 'bg-vr-primary' : 'bg-surface-2'}`}>
                  <CloudUpload size={36} className={isDragging ? 'text-white' : 'text-zinc-500'} />
                </div>
                <div>
                  <p className="text-xl font-semibold text-zinc-200">
                    {isDragging ? 'Drop your VR video here' : 'Drag & drop your 360° VR video'}
                  </p>
                  <p className="text-zinc-500 text-sm mt-1">
                    MP4, MOV, MKV · Up to 500GB · Min 4K resolution
                  </p>
                </div>
                <span className="px-6 py-2.5 rounded-xl bg-vr-primary text-white text-sm font-medium hover:bg-vr-secondary transition-colors">
                  Browse Files
                </span>
              </motion.div>

              {/* VR requirements info */}
              <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3 text-left">
                {VR_TYPES.map((t) => (
                  <div key={t.value} className="bg-surface-1 rounded-xl p-3 border border-surface-2">
                    <p className="text-xs font-semibold text-vr-accent">{t.label}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">{t.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 2: Details form */}
        {step === 'details' && file && (
          <motion.div
            key="details"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
          >
            {/* File info */}
            <div className="flex items-center gap-3 p-4 bg-surface-1 rounded-xl border border-surface-2 mb-6">
              <Film size={20} className="text-vr-accent flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-200 truncate">{file.name}</p>
                <p className="text-xs text-zinc-500">{formatBytes(file.size)}</p>
              </div>
              <button
                onClick={() => { setFile(null); setStep('select'); }}
                className="text-xs text-red-400 hover:text-red-300 transition-colors"
              >
                Change
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Title */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">Title *</label>
                <input
                  {...register('title')}
                  placeholder="Give your VR experience a compelling title"
                  className={`w-full px-4 py-3 rounded-xl bg-surface-1 border text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors ${
                    errors.title ? 'border-red-500' : 'border-surface-2 focus:border-vr-accent'
                  }`}
                />
                {errors.title && <p className="text-xs text-red-400">{errors.title.message}</p>}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">Description</label>
                <textarea
                  {...register('description')}
                  rows={4}
                  placeholder="Describe your VR experience, location, camera used, etc."
                  className="w-full px-4 py-3 rounded-xl bg-surface-1 border border-surface-2 focus:border-vr-accent text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors resize-none"
                />
              </div>

              {/* VR Type */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">VR Format *</label>
                <Controller
                  name="vrType"
                  control={control}
                  render={({ field }) => (
                    <div className="grid grid-cols-2 gap-2">
                      {VR_TYPES.map((t) => (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => field.onChange(t.value)}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            field.value === t.value
                              ? 'border-vr-accent bg-vr-primary/10 text-vr-accent'
                              : 'border-surface-2 bg-surface-1 text-zinc-400 hover:border-surface-3'
                          }`}
                        >
                          <p className="text-sm font-medium">{t.label}</p>
                          <p className="text-xs opacity-70 mt-0.5">{t.desc}</p>
                        </button>
                      ))}
                    </div>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Category */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Category</label>
                  <select
                    {...register('category')}
                    className="w-full px-4 py-3 rounded-xl bg-surface-1 border border-surface-2 focus:border-vr-accent text-sm text-zinc-100 focus:outline-none transition-colors"
                  >
                    <option value="">Select category</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Visibility */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Visibility</label>
                  <select
                    {...register('visibility')}
                    className="w-full px-4 py-3 rounded-xl bg-surface-1 border border-surface-2 focus:border-vr-accent text-sm text-zinc-100 focus:outline-none transition-colors"
                  >
                    <option value="public">🌐 Public</option>
                    <option value="unlisted">🔗 Unlisted</option>
                    <option value="private">🔒 Private</option>
                  </select>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">
                  Tags <span className="text-zinc-600 font-normal">(comma-separated)</span>
                </label>
                <div className="relative">
                  <Tag size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    {...register('tags')}
                    placeholder="travel, 360, nature, adventure"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-surface-1 border border-surface-2 focus:border-vr-accent text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 rounded-xl bg-vr-primary hover:bg-vr-secondary text-white font-semibold text-sm transition-all shadow-vr-glow-sm hover:shadow-vr-glow flex items-center justify-center gap-2"
              >
                <Upload size={18} />
                Upload VR Video
              </button>
            </form>
          </motion.div>
        )}

        {/* Step 3: Uploading */}
        {step === 'uploading' && (
          <motion.div
            key="uploading"
            className="text-center space-y-8 py-16"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="relative w-32 h-32 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-surface-2" />
              <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64" cy="64" r="60"
                  fill="none"
                  stroke="url(#uploadGrad)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${(uploadProgress / 100) * 376} 376`}
                />
                <defs>
                  <linearGradient id="uploadGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6B21A8" />
                    <stop offset="100%" stopColor="#A78BFA" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-display text-2xl font-bold text-vr-accent">
                  {uploadProgress}%
                </span>
              </div>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-zinc-100">
                {uploadProgress < 100 ? 'Uploading your VR video…' : 'Processing…'}
              </h2>
              <p className="text-zinc-500 text-sm mt-2">
                {uploadProgress < 100
                  ? 'Do not close this tab while uploading'
                  : `Transcoding to VR-optimized formats… ${transcodingProgress}%`
                }
              </p>
            </div>

            {uploadProgress === 100 && (
              <div className="w-full max-w-xs mx-auto bg-surface-1 rounded-full h-2">
                <div
                  className="h-2 rounded-full bg-vr-accent transition-all duration-500"
                  style={{ width: `${transcodingProgress}%` }}
                />
              </div>
            )}
          </motion.div>
        )}

        {/* Step 4: Done */}
        {step === 'done' && (
          <motion.div
            key="done"
            className="text-center space-y-6 py-16"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
          >
            <div className="w-24 h-24 mx-auto rounded-full bg-green-500/10 flex items-center justify-center animate-glow">
              <CheckCircle2 size={48} className="text-green-400" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-zinc-100">Video Published!</h2>
              <p className="text-zinc-500 text-sm mt-2">
                Your VR experience is live and ready for the world to explore.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => router.push(`/watch/${videoId}`)}
                className="vr-button"
              >
                View Video
              </button>
              <button
                onClick={() => { setFile(null); setStep('select'); setUploadProgress(0); setTranscodingProgress(0); }}
                className="px-5 py-2.5 rounded-xl border border-surface-3 text-zinc-300 hover:bg-surface-1 text-sm transition-colors"
              >
                Upload Another
              </button>
            </div>
          </motion.div>
        )}

        {/* Error */}
        {step === 'error' && (
          <motion.div
            key="error"
            className="text-center space-y-6 py-16"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="w-24 h-24 mx-auto rounded-full bg-red-500/10 flex items-center justify-center">
              <AlertTriangle size={48} className="text-red-400" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-zinc-100">Upload Failed</h2>
              <p className="text-red-400 text-sm mt-2">{errorMsg}</p>
            </div>
            <button
              onClick={() => { setStep('details'); setErrorMsg(''); }}
              className="vr-button"
            >
              Try Again
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
