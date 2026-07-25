import React, { useState } from 'react';
import { useParams, Link } from 'wouter';
import { useGetGalleryStory } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Loader2, PlayCircle, SkipBack } from 'lucide-react';

export function StoryDetail() {
  const { id } = useParams();
  const { data: story, isLoading, error } = useGetGalleryStory(Number(id));
  const [currentScene, setCurrentScene] = useState(0);

  if (isLoading) return (
    <div className="flex flex-col justify-center items-center py-40 gap-6">
      <Loader2 className="w-20 h-20 text-primary animate-spin" />
      <span className="font-display text-3xl text-muted-foreground animate-pulse">Opening the book...</span>
    </div>
  );
  
  if (error || !story) return (
    <div className="text-center py-40">
      <h2 className="font-display text-5xl mb-4">Story not found!</h2>
      <Button asChild variant="outline" className="font-bold rounded-full h-12 px-8"><Link href="/gallery">Back to Gallery</Link></Button>
    </div>
  );

  const totalScenes = story.scenes.length;

  return (
    <div className="container mx-auto px-4 py-12 md:py-16 max-w-6xl">
      <Link href="/gallery" className="inline-flex items-center gap-2 text-primary font-bold text-lg hover:underline mb-12">
        <SkipBack className="w-5 h-5" /> Back to Gallery
      </Link>

      <div className="text-center mb-16">
        <h1 className="font-display text-6xl md:text-8xl mb-6 leading-tight drop-shadow-lg">{story.title}</h1>
        <div className="text-xl md:text-2xl text-muted-foreground font-bold flex flex-col sm:flex-row items-center justify-center gap-4">
          <span className="bg-secondary/50 px-6 py-2 rounded-full border border-border">Starring: <span className="text-foreground">{story.characterName}</span></span>
          <span className="hidden sm:inline">&bull;</span>
          <span className="bg-secondary/50 px-6 py-2 rounded-full border border-border">By <span className="text-foreground">{story.authorName}</span></span>
        </div>
      </div>

      <div className="relative bg-black rounded-[3rem] overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.6)] group ring-1 ring-border">
        <div className="aspect-[4/3] md:aspect-video relative flex flex-col">
          {/* Image */}
          <div className="absolute inset-0 overflow-hidden bg-zinc-900">
            {story.sceneImages[currentScene] ? (
              <img 
                src={story.sceneImages[currentScene]} 
                alt={`Scene ${currentScene + 1}`}
                className="w-full h-full object-contain animate-in fade-in duration-1000 ease-out"
                key={currentScene} // Force re-render for animation
              />
            ) : (
              <div className="w-full h-full bg-secondary/20 flex flex-col items-center justify-center gap-4">
                <PlayCircle className="w-16 h-16 text-muted-foreground/30" />
                <span className="font-display text-4xl text-muted-foreground/50">Illustration missing</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-90" />
          </div>

          {/* Text overlay */}
          <div className="relative z-10 mt-auto p-8 md:p-16 max-w-4xl mx-auto text-center">
            <p className="text-3xl md:text-5xl text-white font-semibold leading-normal md:leading-relaxed drop-shadow-2xl animate-in slide-in-from-bottom-8 fade-in duration-1000" key={`text-${currentScene}`}>
              {story.scenes[currentScene]?.sentence}
            </p>
          </div>

          {/* Inline Controls overlay (visible on hover or mobile) */}
          <div className="absolute inset-y-0 left-0 flex items-center px-4 md:px-8">
            <Button 
              variant="secondary" 
              size="icon" 
              className="w-16 h-16 rounded-full bg-black/50 text-white border-none hover:bg-primary hover:text-primary-foreground md:opacity-0 md:group-hover:opacity-100 transition-all disabled:opacity-0 shadow-xl backdrop-blur-sm"
              onClick={() => setCurrentScene(s => Math.max(0, s - 1))}
              disabled={currentScene === 0}
            >
              <ChevronLeft className="w-10 h-10" />
            </Button>
          </div>
          <div className="absolute inset-y-0 right-0 flex items-center px-4 md:px-8">
            <Button 
              variant="secondary" 
              size="icon" 
              className="w-16 h-16 rounded-full bg-black/50 text-white border-none hover:bg-primary hover:text-primary-foreground md:opacity-0 md:group-hover:opacity-100 transition-all disabled:opacity-0 shadow-xl backdrop-blur-sm"
              onClick={() => setCurrentScene(s => Math.min(totalScenes - 1, s + 1))}
              disabled={currentScene === totalScenes - 1}
            >
              <ChevronRight className="w-10 h-10" />
            </Button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-3 bg-zinc-900 absolute bottom-0 left-0 right-0">
          <div 
            className="h-full bg-primary transition-all duration-500 ease-out"
            style={{ width: `${((currentScene + 1) / totalScenes) * 100}%` }}
          />
        </div>
      </div>
      
      {/* Bottom Controls */}
      <div className="flex items-center justify-center gap-8 mt-12">
        <Button 
          variant="outline" 
          size="lg"
          className="font-bold rounded-full h-16 px-10 text-xl border-2 hover:bg-secondary"
          onClick={() => setCurrentScene(s => Math.max(0, s - 1))}
          disabled={currentScene === 0}
        >
          Previous
        </Button>
        <span className="font-display text-4xl text-muted-foreground w-32 text-center">
          {currentScene + 1} / {totalScenes}
        </span>
        <Button 
          size="lg"
          className="font-bold rounded-full h-16 px-10 text-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_rgba(252,163,17,0.3)]"
          onClick={() => setCurrentScene(s => Math.min(totalScenes - 1, s + 1))}
          disabled={currentScene === totalScenes - 1}
        >
          Next Scene
        </Button>
      </div>
    </div>
  );
}
