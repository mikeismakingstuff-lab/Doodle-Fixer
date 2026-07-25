import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import { ParentGateProvider } from '@/context/ParentGateContext';
import { ParentGateModal } from '@/components/ParentGateModal';
import { Layout } from '@/components/layout/Layout';
import { Home } from '@/pages/Home';
import { HowItWorks } from '@/pages/HowItWorks';
import { Gallery } from '@/pages/Gallery';
import { StoryDetail } from '@/pages/StoryDetail';
import { Auth } from '@/pages/Auth';
import { Subscribe } from '@/pages/Subscribe';
import { Download } from '@/pages/Download';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    }
  }
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/how-it-works" component={HowItWorks} />
        <Route path="/gallery" component={Gallery} />
        <Route path="/story/:id" component={StoryDetail} />
        <Route path="/auth" component={Auth} />
        <Route path="/subscribe" component={Subscribe} />
        <Route path="/download" component={Download} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <ParentGateProvider>
            <Router />
            <ParentGateModal />
          </ParentGateProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
