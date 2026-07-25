import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useLogin, useRegister } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Sparkles } from 'lucide-react';

export function Auth() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [tab, setTab] = useState('login');
  
  const loginMutation = useLogin();
  const registerMutation = useRegister();

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ data: { email: loginEmail, password: loginPassword } }, {
      onSuccess: () => {
        toast({ title: 'Welcome back!' });
        setLocation('/');
      },
      onError: (err) => {
        toast({ title: 'Login failed', description: err.data?.error, variant: 'destructive' });
      }
    });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ageConfirmed) {
      toast({ title: 'Wait!', description: 'You must confirm you are 18 or older to create a parent account.', variant: 'destructive' });
      return;
    }
    registerMutation.mutate({ 
      data: { name: regName, email: regEmail, password: regPassword, ageConfirmed } 
    }, {
      onSuccess: () => {
        toast({ title: 'Account created!', description: 'Welcome to Ani-Doodles.' });
        setLocation('/');
      },
      onError: (err) => {
        toast({ title: 'Registration failed', description: err.data?.error, variant: 'destructive' });
      }
    });
  };

  return (
    <div className="container mx-auto px-4 py-24 flex justify-center min-h-[80vh] items-center">
      <div className="w-full max-w-xl bg-card/80 backdrop-blur-xl border border-border p-10 md:p-12 rounded-[3rem] shadow-2xl relative overflow-hidden">
        
        {/* Decor */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-bl-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-secondary/30 rounded-tr-full pointer-events-none" />

        <div className="text-center mb-10 relative z-10">
          <div className="inline-flex justify-center items-center w-16 h-16 rounded-full bg-secondary mb-6 border border-border">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="font-display text-5xl mb-4">Parent Portal</h1>
          <p className="text-xl text-muted-foreground font-semibold">Sign in to manage and publish magical stories.</p>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full relative z-10">
          <TabsList className="grid w-full grid-cols-2 mb-10 h-16 bg-background/80 rounded-2xl p-1.5 shadow-inner">
            <TabsTrigger value="login" className="rounded-xl font-bold text-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">Log In</TabsTrigger>
            <TabsTrigger value="register" className="rounded-xl font-bold text-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">Create Account</TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="mt-0">
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-3">
                <Label htmlFor="login-email" className="text-base">Email Address</Label>
                <Input 
                  id="login-email" 
                  type="email" 
                  required 
                  value={loginEmail} 
                  onChange={e => setLoginEmail(e.target.value)} 
                  className="bg-background border-border h-14 rounded-xl text-lg px-4 focus-visible:ring-primary"
                  placeholder="parent@example.com"
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="login-password" className="text-base">Password</Label>
                <Input 
                  id="login-password" 
                  type="password" 
                  required 
                  value={loginPassword} 
                  onChange={e => setLoginPassword(e.target.value)} 
                  className="bg-background border-border h-14 rounded-xl text-lg px-4 focus-visible:ring-primary"
                  placeholder="••••••••"
                />
              </div>
              <Button type="submit" className="w-full h-16 rounded-xl font-display text-2xl mt-8 shadow-lg" disabled={loginMutation.isPending}>
                {loginMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Log In'}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="register" className="mt-0">
            <form onSubmit={handleRegister} className="space-y-6">
              <div className="space-y-3">
                <Label htmlFor="reg-name" className="text-base">Parent's Name</Label>
                <Input 
                  id="reg-name" 
                  type="text" 
                  required 
                  value={regName} 
                  onChange={e => setRegName(e.target.value)} 
                  className="bg-background border-border h-14 rounded-xl text-lg px-4 focus-visible:ring-primary"
                  placeholder="Jane Doe"
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="reg-email" className="text-base">Email Address</Label>
                <Input 
                  id="reg-email" 
                  type="email" 
                  required 
                  value={regEmail} 
                  onChange={e => setRegEmail(e.target.value)} 
                  className="bg-background border-border h-14 rounded-xl text-lg px-4 focus-visible:ring-primary"
                  placeholder="parent@example.com"
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="reg-password" className="text-base">Password <span className="text-muted-foreground text-sm font-normal">(min 8 chars)</span></Label>
                <Input 
                  id="reg-password" 
                  type="password" 
                  minLength={8}
                  required 
                  value={regPassword} 
                  onChange={e => setRegPassword(e.target.value)} 
                  className="bg-background border-border h-14 rounded-xl text-lg px-4 focus-visible:ring-primary"
                  placeholder="••••••••"
                />
              </div>
              <div className="flex items-start space-x-4 pt-4 bg-background/50 p-4 rounded-xl border border-border/50">
                <Checkbox 
                  id="age-confirm" 
                  checked={ageConfirmed} 
                  onCheckedChange={(c) => setAgeConfirmed(c as boolean)} 
                  className="mt-1 w-6 h-6 rounded-md data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                />
                <Label htmlFor="age-confirm" className="text-base font-bold leading-snug cursor-pointer select-none">
                  I confirm that I am 18 years of age or older and consent to creating a parent account.
                </Label>
              </div>
              <Button type="submit" className="w-full h-16 rounded-xl font-display text-2xl mt-8 shadow-lg" disabled={registerMutation.isPending}>
                {registerMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Create Account'}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
