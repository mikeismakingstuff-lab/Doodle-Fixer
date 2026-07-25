import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'wouter';
import {
  useGetMe,
  useGetSubscriptionStatus,
  useCreateSubscription,
  getGetMeQueryKey,
  getGetSubscriptionStatusQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';

import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Star, CheckCircle2, ShieldCheck, CreditCard } from 'lucide-react';

export function Subscribe() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: user, isLoading: userLoading } = useGetMe();
  const { data: subStatus, isLoading: subLoading, refetch } = useGetSubscriptionStatus({
    query: { enabled: !!user, queryKey: getGetSubscriptionStatusQueryKey() },
  });
  const subscribeMutation = useCreateSubscription();

  const [nameOnCard, setNameOnCard] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  useEffect(() => {
    if (!userLoading && !user) {
      toast({ title: 'Please log in to subscribe' });
      setLocation('/auth');
    }
  }, [user, userLoading, setLocation, toast]);

  if (userLoading || subLoading) return (
    <div className="flex flex-col items-center justify-center py-40 gap-6">
      <Loader2 className="w-16 h-16 text-primary animate-spin" />
      <span className="font-display text-2xl text-muted-foreground animate-pulse">Checking status...</span>
    </div>
  );
  if (!user) return null;

  const isActive = subStatus?.status === 'active';

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    subscribeMutation.mutate({
      data: { nameOnCard, cardNumber, cardExpiry, cardCvc }
    }, {
      onSuccess: () => {
        toast({ title: 'Subscription active!', description: 'You can now publish to the gallery.' });
        queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
        refetch();
      },
      onError: (err: any) => {
        toast({ title: 'Payment failed', description: err.error || 'Something went wrong', variant: 'destructive' });
      }
    });
  };

  return (
    <div className="container mx-auto px-4 py-24 max-w-6xl">
      <div className="text-center mb-20">
        <h1 className="font-display text-6xl md:text-8xl mb-6">Join the Magic</h1>
        <p className="text-2xl text-muted-foreground font-semibold max-w-2xl mx-auto">Publish your stories and support the gallery for less than the cost of a coffee.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start">
        {/* Perks */}
        <div className="bg-card/50 backdrop-blur-sm border border-border p-10 md:p-14 rounded-[3rem]">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 mb-8">
            <Star className="w-8 h-8 text-primary" />
          </div>
          <h2 className="font-display text-5xl mb-8">Legendary Status</h2>
          <ul className="space-y-6">
            {[
              "Publish stories to the public gallery",
              "Unlimited story generation on mobile",
              "Priority AI rendering queue",
              "Support a safe, ad-free environment for kids"
            ].map((perk, i) => (
              <li key={i} className="flex items-start gap-4 text-xl font-semibold text-muted-foreground leading-snug">
                <CheckCircle2 className="w-8 h-8 text-primary shrink-0" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
          <div className="mt-12 pt-10 border-t border-border flex items-baseline gap-4">
            <span className="font-display text-7xl text-primary">$0.99</span>
            <span className="text-2xl text-muted-foreground font-bold">/ month</span>
          </div>
        </div>

        {/* Form or Status */}
        <div className="bg-card border border-border p-10 md:p-14 rounded-[3rem] shadow-[0_20px_60px_rgba(0,0,0,0.4)] relative overflow-hidden">
          {isActive ? (
            <div className="text-center py-16 relative z-10">
              <div className="w-32 h-32 mx-auto bg-primary/20 rounded-full flex items-center justify-center mb-8 border-4 border-primary">
                <Star className="w-16 h-16 text-primary drop-shadow-[0_0_15px_rgba(252,163,17,0.5)]" />
              </div>
              <h3 className="font-display text-5xl mb-4">You're Subscribed!</h3>
              <p className="text-xl text-muted-foreground font-semibold mb-10 leading-relaxed">
                Thank you for supporting Ani-Doodles. Your card ending in <span className="text-foreground font-bold">{subStatus.cardLast4 || '****'}</span> is billed $0.99/month.
              </p>
              <Button asChild variant="outline" size="lg" className="font-bold text-xl h-16 px-10 rounded-full border-2 hover:bg-secondary">
                <Link href="/gallery">Explore Gallery</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="space-y-6 relative z-10">
              <div className="flex items-center gap-3 mb-8 text-muted-foreground font-semibold">
                <ShieldCheck className="w-6 h-6 text-primary" />
                <span>Secure payment powered by Stripe</span>
              </div>

              <div className="space-y-3">
                <Label className="text-base">Name on Card</Label>
                <Input required value={nameOnCard} onChange={e=>setNameOnCard(e.target.value)} className="bg-background border-border h-14 rounded-xl text-lg px-4" placeholder="Jane Doe" />
              </div>

              <div className="space-y-3">
                <Label className="text-base">Card Number</Label>
                <div className="relative">
                  <Input required value={cardNumber} onChange={e=>setCardNumber(e.target.value)} className="bg-background border-border h-14 rounded-xl text-lg pl-12" placeholder="0000 0000 0000 0000" maxLength={19} />
                  <CreditCard className="w-6 h-6 absolute left-4 top-4 text-muted-foreground" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label className="text-base">Expiry (MM/YY)</Label>
                  <Input required value={cardExpiry} onChange={e=>setCardExpiry(e.target.value)} className="bg-background border-border h-14 rounded-xl text-lg px-4 text-center" placeholder="12/25" maxLength={5} />
                </div>
                <div className="space-y-3">
                  <Label className="text-base">CVC</Label>
                  <Input required value={cardCvc} onChange={e=>setCardCvc(e.target.value)} className="bg-background border-border h-14 rounded-xl text-lg px-4 text-center tracking-widest" placeholder="123" type="password" maxLength={4} />
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full h-20 rounded-2xl font-display text-3xl mt-10 shadow-[0_0_30px_rgba(252,163,17,0.3)] hover:shadow-[0_0_50px_rgba(252,163,17,0.5)] transition-shadow" disabled={subscribeMutation.isPending}>
                {subscribeMutation.isPending ? <Loader2 className="w-8 h-8 animate-spin" /> : 'Subscribe Now'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
