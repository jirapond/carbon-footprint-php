import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import ParticipantsPage from "@/pages/participants";
import ParticipantForm from "@/pages/participant-form";
import EmissionsPage from "@/pages/emissions";
import ConferenceSettingsPage from "@/pages/conference-settings";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import AdminUsersPage from "@/pages/admin-users";
import { Leaf, LogIn, UserPlus } from "lucide-react";
import { Link } from "wouter";

function AdminRoute({ component: Component }: { component: () => JSX.Element }) {
  const { user } = useAuth();
  if (user?.role !== "admin") {
    return <NotFound />;
  }
  return <Component />;
}

function AdminRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/participants" component={ParticipantsPage} />
      <Route path="/participants/new" component={ParticipantForm} />
      <Route path="/emissions" component={EmissionsPage} />
      <Route path="/settings" component={ConferenceSettingsPage} />
      <Route path="/admin/users">{() => <AdminRoute component={AdminUsersPage} />}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function AdminLayout() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-2 p-2 border-b sticky top-0 z-50 bg-background">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto">
            <AdminRouter />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function PublicHeader() {
  return (
    <header className="border-b sticky top-0 z-50 bg-background/80 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 p-3 px-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground">
            <Leaf className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm leading-tight" data-testid="text-brand">
              Carbon Footprint
            </span>
            <span className="text-xs text-muted-foreground leading-tight">
              Conference Calculator
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/register">
            <Button variant="outline" size="sm" data-testid="link-register">
              <UserPlus className="h-4 w-4 mr-1" />
              ลงทะเบียนผู้เข้าร่วม
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="ghost" size="sm" data-testid="link-login">
              <LogIn className="h-4 w-4 mr-1" />
              Admin
            </Button>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

function PublicLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/register" component={RegisterPage} />
          <Route path="/login" component={LoginPage} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (user?.role === "admin") {
    return <AdminLayout />;
  }

  return <PublicLayout />;
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
