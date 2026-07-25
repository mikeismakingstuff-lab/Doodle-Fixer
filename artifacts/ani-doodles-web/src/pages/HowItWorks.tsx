import React from 'react';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';

export function HowItWorks() {
  const steps = [
    {
      emoji: '✏️',
      color: 'border-primary bg-primary/10 shadow-[0_0_30px_rgba(252,163,17,0.15)]',
      number: '1',
      title: 'Draw ANY Character!',
      desc: 'Grab a crayon, a marker, or even your finger on the screen! Draw a dragon, a robot bunny, a grumpy cloud — the weirder and more creative, the BETTER. There are no wrong answers here!',
    },
    {
      emoji: '✨',
      color: 'border-purple-400 bg-purple-400/10 shadow-[0_0_30px_rgba(167,139,250,0.2)]',
      number: '2',
      title: 'Watch the Magic!',
      desc: 'WHOOSH! Our enchanted AI looks super carefully at your drawing and whips up a six-scene adventure — with pictures! It might even ask you a fun question first to make the story perfect just for you.',
    },
    {
      emoji: '📖',
      color: 'border-pink-400 bg-pink-400/10 shadow-[0_0_30px_rgba(244,114,182,0.2)]',
      number: '3',
      title: 'Read, Listen, and Share!',
      desc: 'Your story plays out scene by scene with narration! Ask a grown-up to help you share your masterpiece so kids everywhere can read your amazing adventure.',
    },
  ];

  return (
    <div className="container mx-auto px-4 py-20 max-w-5xl">

      <div className="text-center mb-20">
        <div className="text-6xl mb-6">🪄</div>
        <h1 className="font-display text-6xl md:text-8xl mb-6">How the Magic Works!</h1>
        <p className="text-xl md:text-2xl text-muted-foreground font-bold max-w-2xl mx-auto">
          Three super simple steps to turn YOUR drawing into a storybook adventure!
        </p>
      </div>

      <div className="space-y-20">
        {steps.map(({ emoji, color, number, title, desc }, i) => (
          <div
            key={number}
            className={`flex flex-col ${i % 2 === 1 ? 'md:flex-row-reverse' : 'md:flex-row'} items-center gap-12 group`}
          >
            <div className={`w-36 h-36 md:w-52 md:h-52 rounded-[3rem] border-4 ${color} flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3`}>
              <span className="text-7xl md:text-8xl">{emoji}</span>
            </div>
            <div className={`text-center ${i % 2 === 1 ? 'md:text-right' : 'md:text-left'}`}>
              <div className="font-display text-primary text-2xl mb-2 tracking-wider">Step {number}</div>
              <h2 className="font-display text-5xl mb-5">{title}</h2>
              <p className="text-xl text-muted-foreground font-semibold leading-relaxed max-w-xl">
                {desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* What can you draw? */}
      <div className="mt-20 bg-card/40 border border-border/60 rounded-[3rem] p-10 md:p-14">
        <h2 className="font-display text-4xl md:text-5xl text-center mb-8">What Can You Draw?</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {[
            { emoji: '🐉', label: 'Dragons' },
            { emoji: '🤖', label: 'Robots' },
            { emoji: '🦄', label: 'Unicorns' },
            { emoji: '🧙', label: 'Wizards' },
            { emoji: '🐙', label: 'Monsters' },
            { emoji: '🚀', label: 'Space Ships' },
            { emoji: '🦊', label: 'Animals' },
            { emoji: '🌈', label: 'Anything!' },
          ].map(({ emoji, label }) => (
            <div key={label} className="bg-background/50 border border-border/50 rounded-2xl p-5 flex flex-col items-center gap-2 hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-default">
              <span className="text-4xl">{emoji}</span>
              <span className="font-bold text-muted-foreground text-sm">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="mt-16 text-center bg-card border border-border p-10 md:p-14 rounded-[3rem] shadow-2xl">
        <div className="text-5xl mb-4">🎨</div>
        <h2 className="font-display text-4xl md:text-5xl mb-4">Ready to Start Drawing?</h2>
        <p className="text-xl text-muted-foreground font-bold mb-8">
          Download the app and start making your story right now!
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            asChild
            size="lg"
            className="w-full sm:w-auto font-display text-2xl h-16 px-10 rounded-full shadow-[0_0_40px_rgba(252,163,17,0.3)]"
          >
            <Link href="/download">Get the App!</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="w-full sm:w-auto font-bold text-lg h-16 px-8 rounded-full border-2"
          >
            <Link href="/gallery">See Story Examples</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
