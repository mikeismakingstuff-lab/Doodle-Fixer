import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import {
  useLogin, useRegister, useCreateSubscription,
  useGetMe, useGetSubscriptionStatus,
  getGetMeQueryKey, getGetSubscriptionStatusQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useParentGate } from '@/context/ParentGateContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Lock, CreditCard, CheckCircle2, ShieldCheck, X } from 'lucide-react';

type Phase = 'gate' | 'auth' | 'subscribe';

export function ParentGateModal() {
  const { isOpen, close, reason } = useParentGate();
  const [phase, setPhase] = useState<Phase>('gate');
  const [tab, setTab] = useState('login');
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user } = useGetMe();
  const { data: subStatus } = useGetSubscriptionStatus({
    query: { enabled: !!user, queryKey: getGetSubscriptionStatusQueryKey() },
  });

  const loginMutation    = useLogin();
  const registerMutation = useRegister();
  const subscribeMutation = useCreateSubscription();

  // Login form
  const [loginEmail,    setLoginEmail]    = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  // Register form
  const [regName,       setRegName]       = useState('');
  const [regEmail,      setRegEmail]      = useState('');
  const [regPassword,   setRegPassword]   = useState('');
  const [ageConfirmed,  setAgeConfirmed]  = useState(false);
  // Subscribe form
  const [nameOnCard,  setNameOnCard]  = useState('');
  const [cardNumber,  setCardNumber]  = useState('');
  const [cardExpiry,  setCardExpiry]  = useState('');
  const [cardCvc,     setCardCvc]     = useState('');

  // When the modal opens, decide the starting phase
  useEffect(() => {
    if (!isOpen) return;
    if (user && subStatus?.status === 'active') {
      // Already all set — just close
      close();
    } else if (user) {
      // Logged in but no subscription
      setPhase(reason === 'subscribe' ? 'subscribe' : 'gate');
    } else {
      setPhase('gate');
    }
  }, [isOpen, user, subStatus, reason]);

  // Reset state when closed
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setPhase('gate');
        setTab('login');
        setLoginEmail(''); setLoginPassword('');
        setRegName(''); setRegEmail(''); setRegPassword(''); setAgeConfirmed(false);
        setNameOnCard(''); setCardNumber(''); setCardExpiry(''); setCardCvc('');
      }, 300);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ data: { email: loginEmail, password: loginPassword } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        toast({ title: 'Welcome back!' });
        if (reason === 'subscribe') {
          setPhase('subscribe');
        } else {
          close();
        }
      },
      onError: (err: any) => toast({ title: 'Login failed', description: err?.error, variant: 'destructive' }),
    });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ageConfirmed) {
      toast({ title: 'Age confirmation needed', description: 'Please confirm you are 18 or older.', variant: 'destructive' });
      return;
    }
    registerMutation.mutate({ data: { name: regName, email: regEmail, password: regPassword, ageConfirmed } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        toast({ title: 'Account created! Welcome!' });
        if (reason === 'subscribe') {
          setPhase('subscribe');
        } else {
          close();
        }
      },
      onError: (err: any) => toast({ title: 'Registration failed', description: err?.error, variant: 'destructive' }),
    });
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    subscribeMutation.mutate({ data: { nameOnCard, cardNumber, cardExpiry, cardCvc } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSubscriptionStatusQueryKey() });
        toast({ title: 'Subscribed!', description: 'Your child can now share stories with the world.' });
        close();
      },
      onError: (err: any) => toast({ title: 'Payment failed', description: err?.error, variant: 'destructive' }),
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={close}
        data-testid="modal-backdrop"
      />

      {/* Panel */}
      <div className="relative w-full max-w-lg bg-card border border-border rounded-[2rem] shadow-[0_0_80px_rgba(124,58,237,0.3)] overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* Close button */}
        <button
          onClick={close}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-background/60 hover:bg-background flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          data-testid="modal-close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* ── Phase 1: Gate splash ─────────────────────────────────────── */}
        {phase === 'gate' && (
          <div className="p-10 text-center flex flex-col items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center animate-bounce">
              <Lock className="w-12 h-12 text-primary" />
            </div>
            <div>
              <h2 className="font-display text-4xl mb-3">Grown-up Zone!</h2>
              <p className="text-muted-foreground font-semibold text-lg leading-relaxed">
                This part needs a grown-up.<br />
                Can you go grab a parent or guardian?
              </p>
            </div>
            <div className="w-full bg-secondary/30 rounded-2xl p-5 border border-border/50">
              <p className="text-sm text-muted-foreground font-semibold">
                {reason === 'subscribe'
                  ? 'A parent account lets you share your stories with the whole world for just $0.99/month!'
                  : 'Parents can create an account to manage and share magical stories.'}
              </p>
            </div>
            <Button
              size="lg"
              className="w-full font-display text-2xl h-16 rounded-2xl shadow-lg"
              onClick={() => setPhase('auth')}
              data-testid="gate-continue"
            >
              A Grown-up Is Here!
            </Button>
            <button onClick={close} className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">
              Maybe later
            </button>
          </div>
        )}

        {/* ── Phase 2: Auth form ───────────────────────────────────────── */}
        {phase === 'auth' && (
          <div className="p-8 md:p-10">
            <div className="text-center mb-7">
              <h2 className="font-display text-4xl mb-2">Parent Portal</h2>
              <p className="text-muted-foreground font-semibold">Sign in or create a parent account below.</p>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="grid w-full grid-cols-2 mb-7 h-13 bg-background/80 rounded-xl p-1 shadow-inner">
                <TabsTrigger value="login" className="rounded-lg font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Log In</TabsTrigger>
                <TabsTrigger value="register" className="rounded-lg font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Create Account</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-0">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Email Address</Label>
                    <Input type="email" required value={loginEmail} onChange={e => setLoginEmail(e.target.value)} placeholder="parent@example.com" className="h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input type="password" required value={loginPassword} onChange={e => setLoginPassword(e.target.value)} placeholder="••••••••" className="h-12 rounded-xl" />
                  </div>
                  <Button type="submit" className="w-full h-13 rounded-xl font-display text-xl mt-4" disabled={loginMutation.isPending}>
                    {loginMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Log In'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="mt-0">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Parent's Name</Label>
                    <Input type="text" required value={regName} onChange={e => setRegName(e.target.value)} placeholder="Jane Doe" className="h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email Address</Label>
                    <Input type="email" required value={regEmail} onChange={e => setRegEmail(e.target.value)} placeholder="parent@example.com" className="h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label>Password <span className="text-muted-foreground text-sm font-normal">(min 8 chars)</span></Label>
                    <Input type="password" minLength={8} required value={regPassword} onChange={e => setRegPassword(e.target.value)} placeholder="••••••••" className="h-12 rounded-xl" />
                  </div>
                  <div className="flex items-start gap-3 bg-background/50 p-3 rounded-xl border border-border/50">
                    <Checkbox id="age-confirm-modal" checked={ageConfirmed} onCheckedChange={c => setAgeConfirmed(c as boolean)} className="mt-0.5 data-[state=checked]:bg-primary" />
                    <Label htmlFor="age-confirm-modal" className="text-sm font-semibold leading-snug cursor-pointer select-none">
                      I confirm I am 18 years or older and consent to creating a parent account.
                    </Label>
                  </div>
                  <Button type="submit" className="w-full h-13 rounded-xl font-display text-xl mt-2" disabled={registerMutation.isPending}>
                    {registerMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* ── Phase 3: Subscribe form ──────────────────────────────────── */}
        {phase === 'subscribe' && (
          <div className="p-8 md:p-10">
            <div className="text-center mb-6">
              <div className="font-display text-5xl text-primary mb-1">$0.99<span className="text-2xl text-muted-foreground">/mo</span></div>
              <h2 className="font-display text-3xl mb-2">Share Stories with the World</h2>
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground font-semibold mt-3">
                {['Publish to the gallery', 'Unlimited AI stories', 'Cancel any time'].map(p => (
                  <span key={p} className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-primary" />{p}</span>
                ))}
              </div>
            </div>
            <form onSubmit={handleSubscribe} className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground font-semibold">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>Secure payment — card number is never stored</span>
              </div>
              <div className="space-y-2">
                <Label>Name on Card</Label>
                <Input required value={nameOnCard} onChange={e => setNameOnCard(e.target.value)} placeholder="Jane Doe" className="h-12 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Card Number</Label>
                <div className="relative">
                  <Input required value={cardNumber} onChange={e => setCardNumber(e.target.value)} placeholder="0000 0000 0000 0000" maxLength={19} className="h-12 rounded-xl pl-11" />
                  <CreditCard className="w-5 h-5 absolute left-3.5 top-3.5 text-muted-foreground" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Expiry (MM/YY)</Label>
                  <Input required value={cardExpiry} onChange={e => setCardExpiry(e.target.value)} placeholder="12/25" maxLength={5} className="h-12 rounded-xl text-center" />
                </div>
                <div className="space-y-2">
                  <Label>CVC</Label>
                  <Input required type="password" value={cardCvc} onChange={e => setCardCvc(e.target.value)} placeholder="123" maxLength={4} className="h-12 rounded-xl text-center" />
                </div>
              </div>
              <Button type="submit" className="w-full h-14 rounded-2xl font-display text-2xl mt-2 shadow-lg" disabled={subscribeMutation.isPending}>
                {subscribeMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Subscribe — $0.99/mo'}
              </Button>
            </form>
            <button onClick={() => setPhase('auth')} className="w-full text-center text-sm text-muted-foreground hover:text-foreground mt-4 underline underline-offset-4">
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
