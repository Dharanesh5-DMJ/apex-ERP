import React from "react";
import { Link } from "wouter";
import { StoreLayout } from "@/components/store-layout";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { useAuth } from "@/lib/auth-context";

export default function CartPage() {
  const { items, updateQuantity, removeItem, subtotal, taxAmount, total } = useCart();
  const { user } = useAuth();

  if (items.length === 0) {
    return (
      <StoreLayout>
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <ShoppingBag className="h-24 w-24 text-muted-foreground/20" />
          <h2 className="text-2xl font-bold">Your cart is empty</h2>
          <p className="text-muted-foreground">Browse our products and add items to get started</p>
          <Button asChild size="lg">
            <Link href="/store">Browse Products</Link>
          </Button>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Shopping Cart</h1>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            {items.map((item) => (
              <Card key={item.productId} className="hover:shadow-sm transition-shadow">
                <CardContent className="py-4 flex items-center gap-4">
                  <div className="h-16 w-16 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                    <ShoppingBag className="h-8 w-8 text-primary/35" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">{item.productSku}</p>
                    <p className="text-primary font-medium">{formatCurrency(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center font-semibold">{item.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="text-right w-20 shrink-0">
                    <p className="font-semibold">{formatCurrency(item.price * item.quantity)}</p>
                    <p className="text-xs text-muted-foreground">
                      +{formatCurrency((item.price * item.quantity * item.taxRate) / 100)} tax
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => removeItem(item.productId)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {items.map((item) => (
                  <div key={item.productId} className="flex justify-between text-sm">
                    <span className="text-muted-foreground truncate pr-2">
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="shrink-0">{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{formatCurrency(taxAmount)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-2">
                {user?.role === "CUSTOMER" ? (
                  <Button className="w-full" size="lg" asChild>
                    <Link href="/store/checkout">
                      Proceed to Checkout <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                ) : user ? (
                  <div className="text-center text-sm text-muted-foreground space-y-1 p-2">
                    <p>Checkout is for customer accounts only.</p>
                    <Link href="/register" className="text-primary underline underline-offset-4">
                      Create a customer account
                    </Link>
                  </div>
                ) : (
                  <>
                    <Button className="w-full" asChild>
                      <Link href="/login">Login to Checkout</Link>
                    </Button>
                    <Button variant="outline" className="w-full" asChild>
                      <Link href="/register">Create Account</Link>
                    </Button>
                  </>
                )}
                <Button variant="ghost" className="w-full" asChild>
                  <Link href="/store">Continue Shopping</Link>
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
