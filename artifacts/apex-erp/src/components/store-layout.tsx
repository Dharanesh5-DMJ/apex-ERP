import React from "react";
import { Link } from "wouter";
import { ShoppingCart, Package, LogOut, User, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart";

export function StoreLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-card border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/store" className="flex items-center gap-2 font-bold text-xl text-primary">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shrink-0">
              <Package className="h-5 w-5" />
            </div>
            <span>Apex Store</span>
          </Link>

          <nav className="flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild className="relative">
              <Link href="/store/cart">
                <ShoppingCart className="h-4 w-4 mr-1.5" />
                Cart
                {totalItems > 0 && (
                  <Badge
                    variant="destructive"
                    className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-[10px] rounded-full"
                  >
                    {totalItems > 9 ? "9+" : totalItems}
                  </Badge>
                )}
              </Link>
            </Button>

            {user ? (
              <>
                {user.role === "CUSTOMER" && (
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/store/orders">
                      <ClipboardList className="h-4 w-4 mr-1.5" />
                      My Orders
                    </Link>
                  </Button>
                )}
                <span className="text-sm text-muted-foreground hidden sm:block px-2">
                  {user.name}
                </span>
                <Button variant="ghost" size="sm" onClick={logout}>
                  <LogOut className="h-4 w-4 mr-1.5" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/login">
                    <User className="h-4 w-4 mr-1.5" />
                    Login
                  </Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/register">Sign Up</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
