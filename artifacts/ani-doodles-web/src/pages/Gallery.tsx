import React, { useState } from 'react';
import { useListGallery } from '@workspace/api-client-react';
import { StoryCard } from '@/components/StoryCard';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Loader2, Sparkles } from 'lucide-react';

export function Gallery() {
  const [page, setPage] = useState(1);
  const limit = 12;

  const { data, isLoading } = useListGallery({ page, limit });

  return (
    <div className="container mx-auto px-4 py-16 md:py-24">
      <div className="mb-16 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center justify-center mb-6">
          <Sparkles className="w-8 h-8 text-primary mr-3" />
          <h1 className="font-display text-6xl md:text-8xl">The Grand Gallery</h1>
          <Sparkles className="w-8 h-8 text-primary ml-3" />
        </div>
        <p className="text-xl md:text-2xl text-muted-foreground font-semibold leading-relaxed">
          Explore magical stories crafted from children's imaginations across the globe.
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-6">
          <Loader2 className="w-16 h-16 text-primary animate-spin" />
          <span className="font-display text-2xl text-muted-foreground animate-pulse">Dusting off the tomes...</span>
        </div>
      ) : data?.items.length === 0 ? (
        <div className="text-center py-32 bg-card rounded-[3rem] border border-border shadow-2xl max-w-2xl mx-auto">
          <Sparkles className="w-16 h-16 text-muted-foreground mx-auto mb-6 opacity-50" />
          <h3 className="font-display text-4xl mb-4">It's a little quiet here</h3>
          <p className="text-xl text-muted-foreground font-semibold">Be the first to create a magical story!</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {data?.items.map(story => (
              <StoryCard key={story.id} story={story} />
            ))}
          </div>

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-6 mt-20">
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-full w-16 h-16 border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all disabled:opacity-50"
              >
                <ChevronLeft className="w-8 h-8" />
              </Button>
              <div className="font-display text-3xl text-muted-foreground w-32 text-center">
                {page} / {data.totalPages}
              </div>
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                disabled={page === data.totalPages}
                className="rounded-full w-16 h-16 border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all disabled:opacity-50"
              >
                <ChevronRight className="w-8 h-8" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
