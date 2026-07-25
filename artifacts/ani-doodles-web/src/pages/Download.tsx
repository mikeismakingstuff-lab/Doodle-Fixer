import React from 'react';
import { Button } from '@/components/ui/button';
import { Smartphone, Download as DownloadIcon, Sparkles } from 'lucide-react';

export function Download() {
  return (
    <div className="container mx-auto px-4 py-20 max-w-7xl">

      <div className="text-center mb-16">
        <div className="text-6xl mb-4">📱</div>
        <h1 className="font-display text-6xl md:text-8xl mb-6">Get the App!</h1>
        <p className="text-xl md:text-2xl text-muted-foreground font-bold max-w-2xl mx-auto leading-relaxed">
          Draw on paper, snap a photo, and — BOOM — your drawing stars in its very own story!
          Download the free app to start creating!
        </p>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-16">

        {/* Left: perks + download buttons */}
        <div className="flex-1 text-center lg:text-left">
          <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-secondary/80 text-primary font-bold mb-10 border border-border shadow-sm">
            <Smartphone className="w-5 h-5" />
            <span>Free on iOS & Android!</span>
          </div>

          <ul className="space-y-5 mb-12 max-w-md mx-auto lg:mx-0 bg-card/50 p-8 rounded-[2rem] border border-border text-left">
            {[
              { emoji: '📸', text: 'Snap your drawing and watch magic happen!' },
              { emoji: '🎨', text: 'Draw right on-screen with your finger!' },
              { emoji: '🔊', text: 'Hear your story read aloud!' },
              { emoji: '🌙', text: 'Offline bedtime reading — no WiFi needed!' },
            ].map(({ emoji, text }) => (
              <li key={text} className="flex items-center gap-4 text-lg font-semibold">
                <span className="text-2xl">{emoji}</span>
                <span>{text}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <Button
              size="lg"
              className="h-18 px-8 rounded-2xl w-full sm:w-auto bg-white hover:bg-white/90 text-black flex items-center gap-4 transition-transform hover:-translate-y-1 shadow-[0_10px_30px_rgba(255,255,255,0.15)]"
            >
              <DownloadIcon className="w-7 h-7" />
              <div className="text-left leading-none">
                <div className="text-[11px] uppercase font-bold text-black/70 mb-1">Download on the</div>
                <div className="text-xl font-bold">App Store</div>
              </div>
            </Button>
            <Button
              size="lg"
              className="h-18 px-8 rounded-2xl w-full sm:w-auto bg-white hover:bg-white/90 text-black flex items-center gap-4 transition-transform hover:-translate-y-1 shadow-[0_10px_30px_rgba(255,255,255,0.15)]"
            >
              <DownloadIcon className="w-7 h-7" />
              <div className="text-left leading-none">
                <div className="text-[11px] uppercase font-bold text-black/70 mb-1">Get it on</div>
                <div className="text-xl font-bold">Google Play</div>
              </div>
            </Button>
          </div>
        </div>

        {/* Right: phone mockup */}
        <div className="flex-1 relative w-full max-w-xs mx-auto">
          <div className="relative aspect-[9/19] bg-card border-[10px] border-secondary rounded-[3rem] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden ring-4 ring-border">
            {/* Notch */}
            <div className="absolute top-0 inset-x-0 flex justify-center z-20">
              <div className="w-1/2 h-7 bg-secondary rounded-b-2xl flex justify-center items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-black/40" />
                <div className="w-10 h-1.5 rounded-full bg-black/40" />
              </div>
            </div>

            <div className="absolute inset-0 bg-background flex flex-col p-6 pt-12 z-10">
              <div className="flex justify-center items-center gap-2 mb-8">
                <Sparkles className="w-6 h-6 text-primary" />
                <span className="font-display text-xl tracking-widest">ANI-DOODLES</span>
              </div>
              <div className="bg-secondary/30 rounded-3xl aspect-square mb-6 flex flex-col items-center justify-center border-4 border-dashed border-primary/30">
                <span className="text-5xl mb-3">🖍️</span>
                <span className="font-bold text-base text-primary text-center px-2">Tap to Scan Drawing</span>
              </div>
              <div className="space-y-3 flex-1">
                <div className="h-4 bg-secondary/50 rounded-full w-3/4 animate-pulse" />
                <div className="h-4 bg-secondary/50 rounded-full w-1/2 animate-pulse" style={{ animationDelay: '150ms' }} />
                <div className="h-4 bg-secondary/50 rounded-full w-5/6 animate-pulse" style={{ animationDelay: '300ms' }} />
              </div>
              <div className="mt-4 h-14 bg-primary rounded-2xl flex items-center justify-center font-display text-xl text-primary-foreground shadow-lg">
                ✨ Make My Story!
              </div>
            </div>

            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none z-20" />
          </div>

          {/* Glow */}
          <div className="absolute top-16 -right-16 w-56 h-56 bg-primary/20 rounded-full blur-[70px] -z-10" />
          <div className="absolute bottom-16 -left-16 w-56 h-56 bg-secondary/40 rounded-full blur-[70px] -z-10" />
        </div>
      </div>
    </div>
  );
}
