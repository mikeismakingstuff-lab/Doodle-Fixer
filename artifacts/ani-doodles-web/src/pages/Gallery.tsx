import React, { useState } from 'react';
import { useListGallery } from '@workspace/api-client-react';
import { StoryCard } from '@/components/StoryCard';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

export function Gallery() {
  const [page, setPage] = useState(1);
  const limit = 12;
  const { data, isLoading } = useListGallery({ page, limit });

  return (
    <div className="container mx-auto px-4 py-16 md:py-20">

      <div className="mb-14 text-center max-w-3xl mx-auto">
        <div className="text-6xl mb-4">📚</div>
        <h1 className="font-display text-6xl md:text-8xl mb-4">Story Vault!</h1>
        <p className="text-xl md:text-2xl text-muted-foreground font-bold leading-relaxed">
          Check out the incredible stories other kids created — your next favourite adventure is right here!
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-5">
          <Loader2 className="w-14 h-14 text-primary animate-spin" />
          <span className="font-display text-2xl text-muted-foreground animate-pulse">
            Opening the Story Vault...
          </span>
        </div>
      ) : data?.items.length === 0 ? (
        <div className="text-center py-32 bg-card rounded-[3rem] border border-border shadow-2xl max-w-2xl mx-auto">
          <div className="text-6xl mb-6">🌱</div>
          <h3 className="font-display text-4xl mb-4">No stories yet!</h3>
          <p className="text-xl text-muted-foreground font-bold">
            Be the FIRST hero to add a story here!
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {data?.items.map(story => (
              <StoryCard key={story.id} story={story} />
            ))}
          </div>

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-5 mt-16">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-full w-14 h-14 border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all disabled:opacity-40"
              >
                <ChevronLeft className="w-7 h-7" />
              </Button>
              <div className="font-display text-2xl text-muted-foreground w-28 text-center">
                {page} / {data.totalPages}
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                disabled={page === data.totalPages}
                className="rounded-full w-14 h-14 border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all disabled:opacity-40"
              >
                <ChevronRight className="w-7 h-7" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
