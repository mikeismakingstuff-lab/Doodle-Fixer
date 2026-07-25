import React from 'react';
import { Link } from 'wouter';
import { Star } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-border/40 bg-card/50 backdrop-blur-sm py-12 mt-20">
      <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <Star className="w-6 h-6 text-primary" />
          <span className="font-display text-xl text-foreground mt-1">ANI-DOODLES</span>
        </div>
        <div className="flex flex-wrap justify-center gap-6 text-base text-muted-foreground font-bold">
          <Link href="/how-it-works" className="hover:text-primary transition-colors">How it Works</Link>
          <Link href="/gallery" className="hover:text-primary transition-colors">Gallery</Link>
          <Link href="/download" className="hover:text-primary transition-colors">App</Link>
          <Link href="/auth" className="hover:text-primary transition-colors">Parent Portal</Link>
        </div>
        <div className="text-sm text-muted-foreground font-semibold">
          &copy; {new Date().getFullYear()} Ani-Doodles.
        </div>
      </div>
    </footer>
  );
}
