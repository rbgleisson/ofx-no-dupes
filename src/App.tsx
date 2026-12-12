import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { Suspense, lazy, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";
import ErrorBoundary from "@/components/ErrorBoundary";
import { OrganizationContext, useOrganizationLoader } from "@/hooks/useOrganization";
import LandingPage from "./pages/LandingPage";
import NotFound from "./pages/NotFound";

// Telas pesadas (sistema, Excel/PDF/QR) só são baixadas quando acessadas.
// Assim, quem abre apenas a página inicial não carrega o app inteiro junto.
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const OrgSettings = lazy(() => import("./pages/OrgSettings"));
const PendingAttachments = lazy(() => import("./pages/PendingAttachments"));

// Fallback discreto enquanto o código da tela escolhida é baixado.
function PageFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center" role="status" aria-label="Carregando">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
}

const queryClient = new QueryClient();

function ProtectedRoute({ children, session }: { children: React.ReactNode; session: Session | null }) {
  if (!session) return <Navigate to="/" replace />;
  return <>{children}</>;
}

const AppRoutes = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRecovery, setIsRecovery] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showOrgSettings, setShowOrgSettings] = useState(false);
  const navigate = useNavigate();
  const orgContext = useOrganizationLoader();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true);
        setSession(session);
        setLoading(false);
        navigate('/reset-password');
        return;
      }
      setSession(session);
      setLoading(false);
      if (event === 'SIGNED_IN' && session && !isRecovery && !window.location.pathname.startsWith('/app')) {
        navigate('/app');
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  if (loading || (session && orgContext.loading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (showOrgSettings && session) {
    return (
      <OrganizationContext.Provider value={orgContext}>
        <Suspense fallback={<PageFallback />}>
          <OrgSettings onBack={() => setShowOrgSettings(false)} />
        </Suspense>
      </OrganizationContext.Provider>
    );
  }

  if (showAdmin && session) {
    return (
      <OrganizationContext.Provider value={orgContext}>
        <Suspense fallback={<PageFallback />}>
          <AdminPanel onBack={() => setShowAdmin(false)} />
        </Suspense>
      </OrganizationContext.Provider>
    );
  }

  return (
    <OrganizationContext.Provider value={orgContext}>
      <Routes>
        <Route path="/" element={
          session && !isRecovery ? <Navigate to="/app" replace /> : <LandingPage onGetStarted={() => navigate('/auth')} />
        } />
        <Route path="/auth" element={
          session && !isRecovery ? <Navigate to="/app" replace /> : (
            <Suspense fallback={<PageFallback />}>
              <Auth onBack={() => navigate('/')} />
            </Suspense>
          )
        } />
        <Route path="/reset-password" element={
          <Suspense fallback={<PageFallback />}>
            <ResetPassword onPasswordUpdated={() => setIsRecovery(false)} />
          </Suspense>
        } />
        <Route path="/app" element={
          <ProtectedRoute session={session}>
            <Suspense fallback={<PageFallback />}>
              <Index
                onOpenAdmin={() => setShowAdmin(true)}
                onOpenOrgSettings={() => setShowOrgSettings(true)}
              />
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/app/anexos" element={
          <ProtectedRoute session={session}>
            <Suspense fallback={<PageFallback />}>
              <PendingAttachments />
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </OrganizationContext.Provider>
  );
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
