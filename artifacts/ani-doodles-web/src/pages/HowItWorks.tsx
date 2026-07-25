import React from 'react';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { PenTool, Wand2, BookOpen } from 'lucide-react';

export function HowItWorks() {
  return (
    <div className="container mx-auto px-4 py-24 max-w-5xl">
      <div className="text-center mb-24">
        <h1 className="font-display text-6xl md:text-8xl mb-8">How the Magic Happens</h1>
        <p className="text-2xl md:text-3xl text-muted-foreground font-semibold max-w-3xl mx-auto">Three simple steps to transform a doodle into a masterpiece.</p>
      </div>

      <div className="space-y-32">
        {/* Step 1 */}
        <div className="flex flex-col md:flex-row items-center gap-16 group">
          <div className="w-40 h-40 md:w-56 md:h-56 rounded-[3rem] bg-card border-4 border-border flex items-center justify-center shrink-0 shadow-2xl transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-3">
            <PenTool className="w-20 h-20 text-primary" />
          </div>
          <div className="text-center md:text-left">
            <div className="font-display text-primary text-3xl mb-3 tracking-wider">Step 1</div>
            <h2 className="font-display text-5xl mb-6">Draw a Character</h2>
            <p className="text-xl text-muted-foreground font-semibold leading-relaxed">
              Have your child draw their favorite imaginative character—a superhero potato, a dancing dog, or a friendly alien. Snap a picture of it using our mobile app.
            </p>
          </div>
        </div>

        {/* Step 2 */}
        <div className="flex flex-col md:flex-row-reverse items-center gap-16 group text-center md:text-right">
          <div className="w-40 h-40 md:w-56 md:h-56 rounded-[3rem] bg-primary/20 border-4 border-primary flex items-center justify-center shrink-0 shadow-[0_0_40px_rgba(252,163,17,0.2)] transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3">
            <Wand2 className="w-20 h-20 text-primary" />
          </div>
          <div>
            <div className="font-display text-primary text-3xl mb-3 tracking-wider">Step 2</div>
            <h2 className="font-display text-5xl mb-6">AI Weaves the Tale</h2>
            <p className="text-xl text-muted-foreground font-semibold leading-relaxed">
              Our enchanting AI analyzes the drawing, asks a fun clarification question, and generates a personalized bedtime story complete with custom-illustrated scenes.
            </p>
          </div>
        </div>

        {/* Step 3 */}
        <div className="flex flex-col md:flex-row items-center gap-16 group">
          <div className="w-40 h-40 md:w-56 md:h-56 rounded-[3rem] bg-card border-4 border-border flex items-center justify-center shrink-0 shadow-2xl transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-3">
            <BookOpen className="w-20 h-20 text-primary" />
          </div>
          <div className="text-center md:text-left">
            <div className="font-display text-primary text-3xl mb-3 tracking-wider">Step 3</div>
            <h2 className="font-display text-5xl mb-6">Read and Share</h2>
            <p className="text-xl text-muted-foreground font-semibold leading-relaxed">
              Enjoy the story together before bed. With a subscription, you can publish their legendary tales to our public gallery for the world to see!
            </p>
          </div>
        </div>
      </div>

      <div className="mt-32 text-center bg-card border border-border p-12 md:p-20 rounded-[4rem] shadow-2xl">
        <h2 className="font-display text-5xl mb-6">Ready to create?</h2>
        <p className="text-2xl text-muted-foreground font-semibold mb-10">Download the app or subscribe to start generating stories.</p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          <Button asChild size="lg" className="w-full sm:w-auto font-display text-3xl h-20 px-12 rounded-full shadow-[0_0_40px_rgba(252,163,17,0.3)]">
            <Link href="/download">Get the App</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full sm:w-auto font-bold text-xl h-20 px-10 rounded-full border-2">
            <Link href="/subscribe">Subscribe</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
