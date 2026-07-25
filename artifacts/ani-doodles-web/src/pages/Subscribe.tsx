import React, { useEffect } from 'react';
import { Link } from 'wouter';
import {
  useGetMe,
  useGetSubscriptionStatus,
  getGetSubscriptionStatusQueryKey,
} from '@workspace/api-client-react';
import { Loader2, Star, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useParentGate } from '@/context/ParentGateContext';

export function Subscribe() {
  const { open: openGate } = useParentGate();
  const { data: user, isLoading: userLoading } = useGetMe();
  const { data: subStatus, isLoading: subLoading } = useGetSubscriptionStatus({
    query: { enabled: !!user, queryKey: getGetSubscriptionStatusQueryKey() },
  });

  // If not logged in, pop the gate immediately
  useEffect(() => {
    if (!userLoading && !user) {
      openGate('subscribe');
    }
  }, [user, userLoading, openGate]);

  // If logged in but no active subscription, pop the subscribe phase
  useEffect(() => {
    if (!userLoading && !subLoading && user && subStatus && subStatus.status !== 'active') {
      openGate('subscribe');
    }
  }, [user, subStatus, userLoading, subLoading, openGate]);

  if (userLoading || subLoading) return (
    <div className="flex flex-col items-center justify-center py-40 gap-6">
      <Loader2 className="w-16 h-16 text-primary animate-spin" />
      <span className="font-display text-2xl text-muted-foreground animate-pulse">
        Checking magic status...
      </span>
    </div>
  );

  const isActive = subStatus?.status === 'active';

  return (
    <div className="container mx-auto px-4 py-24 max-w-3xl text-center">
      {isActive ? (
        <div className="flex flex-col items-center gap-8">
          <div className="w-32 h-32 bg-primary/20 rounded-full flex items-center justify-center border-4 border-primary shadow-[0_0_40px_rgba(252,163,17,0.3)]">
            <Star className="w-16 h-16 text-primary" />
          </div>
          <h1 className="font-display text-6xl md:text-7xl">You're a Star!</h1>
          <p className="text-xl text-muted-foreground font-bold max-w-xl leading-relaxed">
            Your subscription is active — stories can now be shared with the whole world!
            {subStatus.cardLast4 && (
              <> Card ending in <span className="text-foreground">****{subStatus.cardLast4}</span>, billed $0.99/month.</>
            )}
          </p>
          <ul className="text-left space-y-3 w-full max-w-sm">
            {['Publish stories to the gallery', 'Unlimited AI story generation', 'Priority rendering queue'].map(p => (
              <li key={p} className="flex items-center gap-3 text-lg font-semibold text-muted-foreground">
                <CheckCircle2 className="w-6 h-6 text-primary shrink-0" /> {p}
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="font-display text-2xl h-16 px-12 rounded-full shadow-lg">
            <Link href="/gallery">Explore the Story Vault!</Link>
          </Button>
        </div>
      ) : (
        // Not subscribed — gate modal has already been triggered by useEffect above.
        // Show a friendly placeholder while the modal is open.
        <div className="flex flex-col items-center gap-6">
          <div className="text-6xl">🔐</div>
          <h1 className="font-display text-5xl">Ask a Grown-up!</h1>
          <p className="text-xl text-muted-foreground font-bold">
            Sharing stories needs a parent or guardian to set up an account.
          </p>
        </div>
      )}
    </div>
  );
}
