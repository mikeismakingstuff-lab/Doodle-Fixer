import React from 'react';
import { Button } from '@/components/ui/button';
import { Smartphone, Download as DownloadIcon, Sparkles } from 'lucide-react';

export function Download() {
  return (
    <div className="container mx-auto px-4 py-24 max-w-7xl">
      <div className="flex flex-col lg:flex-row items-center gap-20">
        <div className="flex-1 text-center lg:text-left">
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-secondary/80 text-primary font-bold mb-8 shadow-sm border border-border">
            <Smartphone className="w-5 h-5" />
            <span className="text-lg">Available on iOS & Android</span>
          </div>
          
          <h1 className="font-display text-6xl md:text-8xl mb-8 leading-[1.1]">The Magic Fits in Your Pocket</h1>
          
          <p className="text-2xl text-muted-foreground font-semibold mb-12 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
            The Ani-Doodles mobile app is your magical camera. Snap a photo of a drawing, answer a quick question, and read the generated story right on your device.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-6">
            <Button size="lg" className="h-20 px-10 rounded-[1.5rem] w-full sm:w-auto bg-white hover:bg-white/90 text-black flex items-center gap-4 transition-transform hover:-translate-y-1 shadow-[0_10px_30px_rgba(255,255,255,0.2)]">
              <DownloadIcon className="w-8 h-8" />
              <div className="text-left leading-none">
                <div className="text-[12px] uppercase font-bold text-black/70 mb-1">Download on the</div>
                <div className="text-2xl font-bold">App Store</div>
              </div>
            </Button>
            <Button size="lg" className="h-20 px-10 rounded-[1.5rem] w-full sm:w-auto bg-white hover:bg-white/90 text-black flex items-center gap-4 transition-transform hover:-translate-y-1 shadow-[0_10px_30px_rgba(255,255,255,0.2)]">
              <DownloadIcon className="w-8 h-8" />
              <div className="text-left leading-none">
                <div className="text-[12px] uppercase font-bold text-black/70 mb-1">Get it on</div>
                <div className="text-2xl font-bold">Google Play</div>
              </div>
            </Button>
          </div>
          
          <ul className="mt-16 space-y-4 text-left max-w-lg mx-auto lg:mx-0 bg-card/50 p-8 rounded-[2rem] border border-border">
            <li className="flex items-center gap-4 text-xl font-semibold text-foreground">
              <div className="bg-primary/20 p-2 rounded-full"><Sparkles className="w-6 h-6 text-primary" /></div>
              Camera tool optimized for kid's drawings
            </li>
            <li className="flex items-center gap-4 text-xl font-semibold text-foreground">
              <div className="bg-primary/20 p-2 rounded-full"><Sparkles className="w-6 h-6 text-primary" /></div>
              Guided AI prompts for better stories
            </li>
            <li className="flex items-center gap-4 text-xl font-semibold text-foreground">
              <div className="bg-primary/20 p-2 rounded-full"><Sparkles className="w-6 h-6 text-primary" /></div>
              Offline bedtime reading mode
            </li>
          </ul>
        </div>
        
        <div className="flex-1 relative w-full max-w-md mx-auto mt-10 lg:mt-0">
          {/* Mockup visual */}
          <div className="relative aspect-[9/19] bg-card border-[12px] border-secondary rounded-[3.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden ring-4 ring-border">
            {/* Notch */}
            <div className="absolute top-0 inset-x-0 h-8 bg-secondary rounded-b-[1.5rem] w-1/2 mx-auto z-20 flex justify-center items-center gap-2 pt-1">
              <div className="w-2 h-2 rounded-full bg-black/50" />
              <div className="w-12 h-2 rounded-full bg-black/50" />
            </div>

            <div className="absolute inset-0 bg-background flex flex-col p-8 pt-16 relative z-10">
               <div className="flex justify-center items-center gap-2 mb-10">
                 <Sparkles className="w-8 h-8 text-primary" />
                 <span className="font-display text-2xl tracking-widest text-foreground">ANI-DOODLES</span>
               </div>
               <div className="bg-secondary/30 rounded-3xl aspect-square mb-8 flex flex-col items-center justify-center border-4 border-dashed border-primary/30 text-primary hover:bg-secondary/50 transition-colors cursor-pointer">
                 <Smartphone className="w-16 h-16 mb-4" />
                 <span className="font-bold text-xl">Tap to Scan Drawing</span>
               </div>
               <div className="space-y-5 flex-1">
                 <div className="h-5 bg-secondary/50 rounded-full w-3/4 animate-pulse" />
                 <div className="h-5 bg-secondary/50 rounded-full w-1/2 animate-pulse delay-75" />
                 <div className="h-5 bg-secondary/50 rounded-full w-5/6 animate-pulse delay-150" />
               </div>
               <div className="mt-auto h-16 bg-primary rounded-2xl flex items-center justify-center font-display text-2xl text-primary-foreground shadow-lg">
                 Generate Tale
               </div>
            </div>

            {/* Screen Glare */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none z-20" />
          </div>
          
          {/* Decorative glow elements */}
          <div className="absolute top-20 -right-20 w-64 h-64 bg-primary/20 rounded-full blur-[80px] -z-10" />
          <div className="absolute bottom-20 -left-20 w-64 h-64 bg-secondary/40 rounded-full blur-[80px] -z-10" />
        </div>
      </div>
    </div>
  );
}
