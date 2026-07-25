import React from 'react';
import { Link, useLocation } from 'wouter';
import { useGetMe, useLogout } from '@workspace/api-client-react';
import { Star, Menu, X, User } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const { data: user } = useGetMe();
  const logout = useLogout();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'How it Works', path: '/how-it-works' },
    { label: 'Gallery', path: '/gallery' },
    { label: 'Download App', path: '/download' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <Star className="w-10 h-10 text-primary group-hover:rotate-12 transition-transform" />
          <span className="font-display text-3xl tracking-wide text-foreground mt-1">ANI-DOODLES</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link 
              key={link.path} 
              href={link.path}
              className={`text-lg font-bold transition-colors hover:text-primary ${location === link.path ? 'text-primary' : 'text-foreground/80'}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <>
              <div className="flex items-center gap-2 text-base text-muted-foreground font-bold mr-2">
                <User className="w-5 h-5" />
                <span>{user.name}</span>
              </div>
              {user.subscriptionStatus !== 'active' && (
                <Button asChild variant="secondary" className="font-display tracking-wide text-xl rounded-full px-6 h-12">
                  <Link href="/subscribe">Subscribe</Link>
                </Button>
              )}
              <Button variant="ghost" onClick={() => logout.mutate()} className="font-bold text-lg h-12 px-4">Log out</Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" className="font-bold text-lg h-12 px-6">
                <Link href="/auth">Log in</Link>
              </Button>
              <Button asChild className="font-display tracking-wide text-xl rounded-full shadow-lg shadow-primary/20 px-8 h-12">
                <Link href="/subscribe">Subscribe</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden text-foreground p-2" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="w-8 h-8" /> : <Menu className="w-8 h-8" />}
        </button>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background p-6 flex flex-col gap-6 shadow-2xl">
          {navLinks.map((link) => (
            <Link 
              key={link.path} 
              href={link.path}
              onClick={() => setMobileOpen(false)}
              className={`block text-2xl font-bold ${location === link.path ? 'text-primary' : 'text-foreground'}`}
            >
              {link.label}
            </Link>
          ))}
          <div className="border-t border-border pt-6 flex flex-col gap-4">
             {user ? (
              <>
                <div className="text-muted-foreground font-bold text-lg mb-2">Hello, {user.name}</div>
                {user.subscriptionStatus !== 'active' && (
                  <Button asChild variant="secondary" className="w-full font-display text-2xl h-14" onClick={() => setMobileOpen(false)}>
                    <Link href="/subscribe">Subscribe</Link>
                  </Button>
                )}
                <Button variant="outline" className="w-full h-14 text-lg font-bold" onClick={() => { logout.mutate(); setMobileOpen(false); }}>Log out</Button>
              </>
             ) : (
               <>
                <Button asChild variant="outline" className="w-full h-14 text-lg font-bold" onClick={() => setMobileOpen(false)}>
                  <Link href="/auth">Log in</Link>
                </Button>
                <Button asChild className="w-full font-display text-2xl h-14" onClick={() => setMobileOpen(false)}>
                  <Link href="/subscribe">Subscribe</Link>
                </Button>
               </>
             )}
          </div>
        </div>
      )}
    </header>
  );
}
