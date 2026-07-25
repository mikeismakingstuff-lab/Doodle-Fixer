import React from 'react';
import { Link } from 'wouter';
import { GalleryItem } from '@workspace/api-client-react';
import { format } from 'date-fns';
import { Sparkles, Image as ImageIcon } from 'lucide-react';

export function StoryCard({ story }: { story: GalleryItem }) {
  return (
    <Link href={`/story/${story.id}`} className="group block h-full">
      <div className="bg-card rounded-[2rem] border border-border overflow-hidden transition-all duration-300 hover:border-primary/50 hover:shadow-[0_12px_40px_rgba(0,0,0,0.4)] hover:-translate-y-2 h-full flex flex-col relative">
        {story.isFeatured && (
          <div className="absolute top-4 right-4 z-10 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
            <Sparkles className="w-3 h-3" /> Editor's Pick
          </div>
        )}
        <div className="aspect-[4/3] bg-muted relative overflow-hidden">
          {story.thumbnailUrl ? (
            <img 
              src={story.thumbnailUrl} 
              alt={story.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-secondary/20 text-muted-foreground gap-3">
              <ImageIcon className="w-12 h-12 opacity-50" />
              <span className="font-semibold text-sm">No Cover</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent opacity-80" />
        </div>
        <div className="p-6 md:p-8 flex-1 flex flex-col">
          <div className="text-primary text-sm font-bold mb-3 tracking-wide uppercase">Starring: {story.characterName}</div>
          <h3 className="font-display text-3xl mb-4 line-clamp-2 leading-tight group-hover:text-primary transition-colors">{story.title}</h3>
          <div className="mt-auto pt-6 border-t border-border/50 flex items-center justify-between text-sm text-muted-foreground font-bold">
            <span className="truncate pr-4">By {story.authorName}</span>
            <span className="shrink-0">{format(new Date(story.createdAt), 'MMM d, yyyy')}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
