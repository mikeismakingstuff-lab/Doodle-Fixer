import React from 'react';
import { Link } from 'wouter';
import { useGetGalleryStats, useListFeaturedGallery } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Star, Wand2, Sparkles, BookOpen, ChevronRight } from 'lucide-react';
import { StoryCard } from '@/components/StoryCard';

export function Home() {
  const { data: stats } = useGetGalleryStats();
  const { data: featured } = useListFeaturedGallery();

  return (
    <div className="flex flex-col gap-32 pb-32">
      {/* Hero Section */}
      <section className="relative pt-40 pb-24 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-20 left-[10%] w-64 h-64 bg-primary/20 rounded-full blur-[100px]" />
          <div className="absolute top-40 right-[15%] w-96 h-96 bg-secondary/30 rounded-full blur-[120px]" />
        </div>
        
        <div className="container mx-auto px-4 relative z-10 text-center max-w-5xl">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-secondary text-primary font-bold text-sm mb-10 shadow-lg border border-primary/20">
            <Sparkles className="w-5 h-5" />
            <span>Where children's drawings become legends</span>
          </div>
          
          <h1 className="font-display text-6xl md:text-8xl lg:text-9xl mb-8 leading-[1.1] drop-shadow-2xl text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/60">
            Bring Their Imagination to Life
          </h1>
          
          <p className="text-xl md:text-3xl text-muted-foreground mb-12 max-w-3xl mx-auto font-semibold leading-relaxed">
            Upload your child's drawing and watch as our magical AI weaves it into a whimsical, fully-illustrated bedtime story.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Button asChild size="lg" className="w-full sm:w-auto font-display text-3xl h-20 px-12 rounded-full shadow-[0_0_50px_rgba(252,163,17,0.3)] hover:shadow-[0_0_80px_rgba(252,163,17,0.5)] transition-shadow">
              <Link href="/subscribe">Start the Magic</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto font-bold text-xl h-20 px-10 rounded-full border-2 hover:bg-secondary/50">
              <Link href="/gallery">Read Stories</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Stats */}
      {stats && (
        <section className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-card/40 backdrop-blur-md border border-border/60 rounded-[3rem] p-10 text-center shadow-xl">
              <BookOpen className="w-12 h-12 text-primary mx-auto mb-6" />
              <div className="font-display text-6xl mb-3">{stats.totalStories.toLocaleString()}</div>
              <div className="text-muted-foreground font-bold text-lg">Stories Created</div>
            </div>
            <div className="bg-card/40 backdrop-blur-md border border-border/60 rounded-[3rem] p-10 text-center shadow-xl">
              <Star className="w-12 h-12 text-primary mx-auto mb-6" />
              <div className="font-display text-6xl mb-3">{stats.totalSubscribers.toLocaleString()}</div>
              <div className="text-muted-foreground font-bold text-lg">Happy Parents</div>
            </div>
            <div className="bg-card/40 backdrop-blur-md border border-border/60 rounded-[3rem] p-10 text-center shadow-xl">
              <Wand2 className="w-12 h-12 text-primary mx-auto mb-6" />
              <div className="font-display text-6xl mb-3">{stats.storiesThisWeek.toLocaleString()}</div>
              <div className="text-muted-foreground font-bold text-lg">New This Week</div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Stories */}
      {featured && featured.length > 0 && (
        <section className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-12">
            <h2 className="font-display text-5xl md:text-6xl text-center sm:text-left">Editor's Picks</h2>
            <Button asChild variant="ghost" className="font-bold text-lg h-12 px-6 rounded-full hidden sm:inline-flex">
              <Link href="/gallery" className="flex items-center gap-2">View Gallery <ChevronRight className="w-5 h-5" /></Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featured.slice(0, 3).map(story => (
              <StoryCard key={story.id} story={story} />
            ))}
          </div>
          <Button asChild variant="outline" className="w-full mt-10 font-bold h-16 text-xl rounded-2xl sm:hidden">
            <Link href="/gallery">View All Stories</Link>
          </Button>
        </section>
      )}
    </div>
  );
}
