import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth-context";
import { setupAuth } from "@/lib/auth";
import { AuthGuard } from "@/components/auth-guard";

import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import PosTerminal from "@/pages/pos";
import InvoicesList from "@/pages/invoices/index";
import InvoiceDetail from "@/pages/invoices/detail";
import CustomersList from "@/pages/customers/index";
import CustomerDetail from "@/pages/customers/detail";
import InventoryPage from "@/pages/inventory";
import UsersPage from "@/pages/users";
import ReportsPage from "@/pages/reports";

// Setup global auth getter for API client
setupAuth();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoutes() {
  return (
    <Switch>
      <Route path="/dashboard">
        <AuthGuard><Dashboard /></AuthGuard>
      </Route>
      <Route path="/pos">
        <AuthGuard><PosTerminal /></AuthGuard>
      </Route>
      <Route path="/invoices">
        <AuthGuard><InvoicesList /></AuthGuard>
      </Route>
      <Route path="/invoices/:id">
        <AuthGuard><InvoiceDetail /></AuthGuard>
      </Route>
      <Route path="/customers">
        <AuthGuard><CustomersList /></AuthGuard>
      </Route>
      <Route path="/customers/:id">
        <AuthGuard><CustomerDetail /></AuthGuard>
      </Route>
      <Route path="/inventory">
        <AuthGuard roles={["ADMIN", "STAFF"]}><InventoryPage /></AuthGuard>
      </Route>
      <Route path="/users">
        <AuthGuard roles={["ADMIN"]}><UsersPage /></AuthGuard>
      </Route>
      <Route path="/reports">
        <AuthGuard roles={["ADMIN", "ACCOUNTANT"]}><ReportsPage /></AuthGuard>
      </Route>
      <Route>
        <AuthGuard><NotFound /></AuthGuard>
      </Route>
    </Switch>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/" component={() => {
        window.location.href = "/dashboard";
        return null;
      }} />
      <Route component={ProtectedRoutes} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
