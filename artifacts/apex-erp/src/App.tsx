import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { CartProvider } from "@/lib/cart";
import { setupAuth } from "@/lib/auth";
import { AuthGuard } from "@/components/auth-guard";

import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import PosTerminal from "@/pages/pos";
import InvoicesList from "@/pages/invoices/index";
import InvoiceDetail from "@/pages/invoices/detail";
import CustomersList from "@/pages/customers/index";
import CustomerDetail from "@/pages/customers/detail";
import InventoryPage from "@/pages/inventory";
import UsersPage from "@/pages/users";
import ReportsPage from "@/pages/reports";
import OrdersAdminList from "@/pages/orders/index";
import OrdersAdminDetail from "@/pages/orders/detail";
import StorePage from "@/pages/store/index";
import CartPage from "@/pages/store/cart";
import CheckoutPage from "@/pages/store/checkout";
import StoreOrdersPage from "@/pages/store/orders";
import StoreOrderDetailPage from "@/pages/store/order-detail";

setupAuth();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RootRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Redirect to="/login" />;
  if (user.role === "CUSTOMER") return <Redirect to="/store" />;
  return <Redirect to="/dashboard" />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />

      {/* Store — public browsing */}
      <Route path="/store" component={StorePage} />
      <Route path="/store/cart" component={CartPage} />

      {/* Store — customer-only */}
      <Route path="/store/checkout">
        <AuthGuard roles={["CUSTOMER"]} redirectTo="/login">
          <CheckoutPage />
        </AuthGuard>
      </Route>
      <Route path="/store/orders/:id">
        <AuthGuard roles={["CUSTOMER"]} redirectTo="/login">
          <StoreOrderDetailPage />
        </AuthGuard>
      </Route>
      <Route path="/store/orders">
        <AuthGuard roles={["CUSTOMER"]} redirectTo="/login">
          <StoreOrdersPage />
        </AuthGuard>
      </Route>

      {/* Root redirect */}
      <Route path="/" component={RootRedirect} />

      {/* ERP routes */}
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
      <Route path="/orders/:id">
        <AuthGuard roles={["ADMIN", "STAFF"]}><OrdersAdminDetail /></AuthGuard>
      </Route>
      <Route path="/orders">
        <AuthGuard roles={["ADMIN", "STAFF"]}><OrdersAdminList /></AuthGuard>
      </Route>
      <Route path="/reports">
        <AuthGuard roles={["ADMIN", "ACCOUNTANT"]}><ReportsPage /></AuthGuard>
      </Route>
      <Route path="/users">
        <AuthGuard roles={["ADMIN"]}><UsersPage /></AuthGuard>
      </Route>
      <Route>
        <NotFound />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AuthProvider>
              <Router />
            </AuthProvider>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </CartProvider>
    </QueryClientProvider>
  );
}

export default App;
