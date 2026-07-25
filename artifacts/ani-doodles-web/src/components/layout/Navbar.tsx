import React from 'react';
import { Link, useLocation } from 'wouter';
import { useGetMe, useLogout } from '@workspace/api-client-react';
import { Star, Lock, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useParentGate } from '@/context/ParentGateContext';

export function Navbar() {
  const { data: user } = useGetMe();
  const logout = useLogout();
  const { open: openGate } = useParentGate();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navLinks = [
    { label: 'Home',       path: '/' },
    { label: 'How It Works', path: '/how-it-works' },
    { label: 'Story Vault', path: '/gallery' },
    { label: 'Get the App', path: '/download' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-14 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group shrink-0">
          <Star className="w-6 h-6 text-primary group-hover:rotate-12 transition-transform" />
          <span className="font-display text-lg tracking-wide text-foreground">ANI-DOODLES</span>
        </Link>

        {/* Desktop nav links */}
        <nav className="hidden md:flex items-center gap-5">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              href={link.path}
              className={`text-sm font-bold transition-colors hover:text-primary whitespace-nowrap ${location === link.path ? 'text-primary' : 'text-foreground/80'}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop right — parent zone only */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {user ? (
            <>
              <span className="text-xs text-muted-foreground font-semibold mr-1 max-w-[120px] truncate">{user.name}</span>
              {user.subscriptionStatus !== 'active' && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="font-display text-sm rounded-full px-4 h-8"
                  onClick={() => openGate('subscribe')}
                  data-testid="btn-subscribe"
                >
                  Subscribe
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="text-sm h-8 px-3"
                onClick={() => logout.mutate()}
              >
                Log out
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="flex items-center gap-1.5 text-sm font-bold rounded-full px-4 h-8 border-primary/40 hover:border-primary"
              onClick={() => openGate('general')}
              data-testid="btn-parent-zone"
            >
              <Lock className="w-3.5 h-3.5" />
              Grown-ups
            </Button>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-foreground p-1.5"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background px-5 py-5 flex flex-col gap-4 shadow-2xl">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              href={link.path}
              onClick={() => setMobileOpen(false)}
              className={`block text-lg font-bold ${location === link.path ? 'text-primary' : 'text-foreground'}`}
            >
              {link.label}
            </Link>
          ))}
          <div className="border-t border-border pt-4 flex flex-col gap-3">
            {user ? (
              <>
                <span className="text-muted-foreground font-semibold text-sm">Signed in as {user.name}</span>
                {user.subscriptionStatus !== 'active' && (
                  <Button
                    variant="secondary"
                    className="w-full font-display text-lg h-12"
                    onClick={() => { openGate('subscribe'); setMobileOpen(false); }}
                  >
                    Subscribe
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="w-full h-12 font-bold"
                  onClick={() => { logout.mutate(); setMobileOpen(false); }}
                >
                  Log out
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                className="w-full h-12 font-bold flex items-center gap-2"
                onClick={() => { openGate('general'); setMobileOpen(false); }}
              >
                <Lock className="w-4 h-4" />
                Grown-up Zone
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
