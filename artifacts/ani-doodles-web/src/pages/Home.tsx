import React from 'react';
import { Link } from 'wouter';
import { useGetGalleryStats, useListFeaturedGallery } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Wand2, Sparkles, BookOpen, Zap } from 'lucide-react';
import { StoryCard } from '@/components/StoryCard';
import { useParentGate } from '@/context/ParentGateContext';

export function Home() {
  const { data: stats } = useGetGalleryStats();
  const { data: featured } = useListFeaturedGallery();
  const { open: openGate } = useParentGate();

  return (
    <div className="flex flex-col gap-24 pb-32">

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-16 overflow-hidden text-center">
        {/* Glow blobs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-16 left-[8%]  w-56 h-56 bg-primary/25  rounded-full blur-[90px]" />
          <div className="absolute top-32 right-[12%] w-80 h-80 bg-secondary/35 rounded-full blur-[110px]" />
          <div className="absolute bottom-0 left-[40%] w-64 h-32 bg-primary/15 rounded-full blur-[80px]" />
        </div>

        <div className="container mx-auto px-4 relative z-10 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-primary font-bold text-sm mb-8 border border-primary/20 shadow-lg">
            <Sparkles className="w-4 h-4" />
            <span>Your drawing becomes the hero!</span>
          </div>

          <h1 className="font-display text-6xl md:text-8xl lg:text-9xl mb-6 leading-tight drop-shadow-2xl">
            Your Doodle<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-yellow-300 to-primary">
              Gets a Story!
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-muted-foreground font-bold mb-10 max-w-2xl mx-auto leading-relaxed">
            Draw ANYTHING — a dragon, a potato superhero, a flying cat —
            and watch the magic turn it into your very own storybook adventure!
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto font-display text-2xl h-16 px-10 rounded-full shadow-[0_0_40px_rgba(252,163,17,0.35)] hover:shadow-[0_0_70px_rgba(252,163,17,0.55)] transition-shadow"
            >
              <Link href="/gallery">See ALL the Stories!</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full sm:w-auto font-bold text-lg h-16 px-8 rounded-full border-2 hover:bg-secondary/50"
            >
              <Link href="/how-it-works">How does it work?</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Fun stats ────────────────────────────────────────────────── */}
      {stats && (
        <section className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-card/40 backdrop-blur-md border border-border/60 rounded-[2.5rem] p-8 text-center shadow-xl">
              <BookOpen className="w-10 h-10 text-primary mx-auto mb-4" />
              <div className="font-display text-6xl mb-2">{stats.totalStories.toLocaleString()}</div>
              <div className="text-muted-foreground font-bold">Magical Stories!</div>
            </div>
            <div className="bg-card/40 backdrop-blur-md border border-border/60 rounded-[2.5rem] p-8 text-center shadow-xl">
              <Sparkles className="w-10 h-10 text-primary mx-auto mb-4" />
              <div className="font-display text-6xl mb-2">{stats.totalSubscribers.toLocaleString()}</div>
              <div className="text-muted-foreground font-bold">Star Creators</div>
            </div>
            <div className="bg-card/40 backdrop-blur-md border border-border/60 rounded-[2.5rem] p-8 text-center shadow-xl">
              <Zap className="w-10 h-10 text-primary mx-auto mb-4" />
              <div className="font-display text-6xl mb-2">{stats.storiesThisWeek.toLocaleString()}</div>
              <div className="text-muted-foreground font-bold">New Adventures This Week</div>
            </div>
          </div>
        </section>
      )}

      {/* ── How it works mini teaser ─────────────────────────────────── */}
      <section className="container mx-auto px-4">
        <div className="bg-card/30 border border-border/50 rounded-[3rem] p-10 md:p-14 text-center">
          <h2 className="font-display text-5xl md:text-6xl mb-10">Three Magic Steps!</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: '✏️', step: '1', title: 'Draw Anything!', desc: 'Grab a crayon and draw the wildest character your imagination can dream up.' },
              { icon: '✨', step: '2', title: 'The Magic Happens!', desc: 'Whoosh! Our AI turns your doodle into a six-scene illustrated adventure.' },
              { icon: '📖', step: '3', title: 'Read It Aloud!', desc: 'Listen to your story, look at the pictures, and share it with everyone!' },
            ].map(({ icon, step, title, desc }) => (
              <div key={step} className="flex flex-col items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center text-4xl shadow-lg">
                  {icon}
                </div>
                <div className="font-display text-primary text-xl tracking-wider">Step {step}</div>
                <h3 className="font-display text-3xl">{title}</h3>
                <p className="text-muted-foreground font-semibold leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="mt-10 font-bold text-lg h-14 px-10 rounded-full border-2"
          >
            <Link href="/how-it-works">Tell Me More!</Link>
          </Button>
        </div>
      </section>

      {/* ── Featured stories ─────────────────────────────────────────── */}
      {featured && featured.length > 0 && (
        <section className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10">
            <h2 className="font-display text-5xl md:text-6xl text-center sm:text-left">
              Amazing Stories!
            </h2>
            <Button
              asChild
              variant="ghost"
              className="font-bold text-base h-10 px-5 rounded-full hidden sm:inline-flex"
            >
              <Link href="/gallery">See them all &rarr;</Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.slice(0, 3).map(story => (
              <StoryCard key={story.id} story={story} />
            ))}
          </div>
          <Button
            asChild
            variant="outline"
            className="w-full mt-8 font-bold h-14 text-lg rounded-2xl sm:hidden"
          >
            <Link href="/gallery">See All Stories</Link>
          </Button>
        </section>
      )}

      {/* ── Sharing CTA ──────────────────────────────────────────────── */}
      <section className="container mx-auto px-4">
        <div className="relative rounded-[3rem] overflow-hidden bg-gradient-to-br from-primary/30 via-card to-secondary/30 border border-primary/30 p-12 md:p-16 text-center shadow-2xl">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-8 left-[20%] w-48 h-48 bg-primary/20 rounded-full blur-[60px]" />
            <div className="absolute bottom-4 right-[15%] w-40 h-40 bg-secondary/30 rounded-full blur-[50px]" />
          </div>
          <div className="relative z-10">
            <div className="text-5xl mb-4">🌟</div>
            <h2 className="font-display text-5xl md:text-6xl mb-4">Want to Share YOUR Story?</h2>
            <p className="text-xl text-muted-foreground font-bold mb-8 max-w-xl mx-auto">
              Ask a grown-up to help you share your adventures with kids all over the world!
            </p>
            <Button
              size="lg"
              className="font-display text-2xl h-16 px-10 rounded-full shadow-[0_0_40px_rgba(252,163,17,0.3)] hover:shadow-[0_0_60px_rgba(252,163,17,0.5)] transition-shadow"
              onClick={() => openGate('subscribe')}
              data-testid="btn-share-story"
            >
              Ask a Grown-up to Share!
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
