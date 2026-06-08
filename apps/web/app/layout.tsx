import type { Metadata, Viewport } from 'next';
import { Orbitron, DM_Sans, JetBrains_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import { QueryProvider } from '@/components/shared/QueryProvider';
import { Toaster } from '@/components/ui/toaster';
import { AuthInitializer } from '@/components/shared/AuthInitializer';
import '@/styles/globals.css';

const orbitron = Orbitron({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800', '900'],
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'VRStream — Immersive VR Video Platform',
    template: '%s | VRStream',
  },
  description: "The world's first VR-native video streaming platform. Watch, create and share 360° VR content.",
};

export const viewport: Viewport = {
  themeColor: '#6B21A8',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${orbitron.variable} ${dmSans.variable} ${jetbrains.variable}`}
    >
      <body className="font-body bg-surface-0 text-zinc-100 antialiased min-h-screen">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <QueryProvider>
            <AuthInitializer />
            {children}
            <Toaster />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}