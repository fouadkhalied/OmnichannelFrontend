import { Switch, Route } from "wouter";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "./components/ui/toaster";
import { TooltipProvider } from "./components/ui/tooltip";
import { ThemeProvider } from "./hooks/use-theme";
import { useAuth } from "./hooks/use-auth";
import NotFound from "./pages/not-found";
import LandingPage from "./pages/Landing";
import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";
import ConversationsPage from "./pages/Conversations";
import BroadcastsPage from "./pages/Broadcasts";
import SettingsPage from "./pages/Settings";
import SettingsGeneralPage from "./pages/settings/General";
import SettingsChannelsPage from "./pages/settings/Channels";
import SettingsWhatsAppPage from "./pages/settings/WhatsApp";
import SettingsAbandonedPage from "./pages/settings/Abandoned";
import SettingsAIPage from "./pages/settings/AI";
import SettingsUsersPage from "./pages/settings/Users";
import SettingsNotificationsPage from "./pages/settings/Notifications";
import CustomersPage from "./pages/Customers";
import DashboardPage from "./pages/Dashboard";
import AIUsagePage from "./pages/AIUsage";
import AdsOverviewPage from "./pages/AdsOverview";
import MetaAdsPage from "./pages/MetaAds";
import TikTokAdsPage from "./pages/TikTokAds";
import AdminOrganizationsPage from "./pages/admin/Organizations";
import "@/lib/i18n";

function ProtectedRouter() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/signup" component={SignupPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/ai-usage" component={AIUsagePage} />
      <Route path="/conversations" component={ConversationsPage} />
      <Route path="/broadcasts" component={BroadcastsPage} />
      <Route path="/customers" component={CustomersPage} />
      <Route path="/marketing" component={AdsOverviewPage} />
      <Route path="/marketing/meta" component={MetaAdsPage} />
      <Route path="/marketing/tiktok" component={TikTokAdsPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/settings/general" component={SettingsGeneralPage} />
      <Route path="/settings/channels" component={SettingsChannelsPage} />
      <Route path="/settings/whatsapp" component={SettingsWhatsAppPage} />
      <Route path="/settings/abandoned" component={SettingsAbandonedPage} />
      <Route path="/settings/ai" component={SettingsAIPage} />
      <Route path="/settings/users" component={SettingsUsersPage} />
      <Route path="/settings/notifications" component={SettingsNotificationsPage} />
      <Route path="/admin/organizations" component={AdminOrganizationsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();
  const [location, navigate] = useLocation();

  useEffect(() => {
    if (isLoading) return;

    const isAuthPage = location === "/login" || location === "/signup";
    const isPublicPage = location === "/" || isAuthPage;

    if (!isAuthenticated && !isPublicPage) {
      navigate("/login");
      return;
    }

    if (isAuthenticated && isAuthPage) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, isLoading, location, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-background">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return <ProtectedRouter />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <AppContent />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
