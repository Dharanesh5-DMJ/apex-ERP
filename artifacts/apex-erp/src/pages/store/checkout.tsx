import React, { useState } from "react";
import { Redirect } from "wouter";
import { StoreLayout } from "@/components/store-layout";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth-context";
import { useCreateOrder } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, CreditCard, Lock, CheckCircle2, Package } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

type PaymentMethod = "ONLINE" | "CARD" | "UPI" | "WALLET" | "CASH";

const paymentOptions: { value: PaymentMethod; label: string; desc: string }[] = [
  { value: "ONLINE", label: "Online Payment", desc: "Pay securely online (demo)" },
  { value: "CARD", label: "Credit / Debit Card", desc: "Visa, Mastercard, Amex" },
  { value: "UPI", label: "UPI", desc: "PhonePe, GPay, Paytm" },
  { value: "WALLET", label: "Digital Wallet", desc: "Amazon Pay, Mobikwik" },
  { value: "CASH", label: "Cash on Delivery", desc: "Pay when you receive" },
];

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, taxAmount, total, clearCart } = useCart();
  const createOrder = useCreateOrder();
  const { toast } = useToast();

  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("ONLINE");
  const [placedOrderId, setPlacedOrderId] = useState<number | null>(null);
  const [placedOrderNumber, setPlacedOrderNumber] = useState("");

  if (!user) return <Redirect to="/login" />;
  if (user.role !== "CUSTOMER") return <Redirect to="/store" />;

  if (placedOrderId) {
    return (
      <StoreLayout>
        <div className="max-w-md mx-auto text-center py-24 space-y-6">
          <div className="flex justify-center">
            <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10 text-green-600" />
            </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">Order Confirmed!</h2>
            <p className="text-muted-foreground">
              Your order <span className="font-semibold text-foreground">{placedOrderNumber}</span> has
              been placed and is being processed.
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" asChild>
              <a href="/store">Continue Shopping</a>
            </Button>
            <Button asChild>
              <a href={`/store/orders/${placedOrderId}`}>Track Order</a>
            </Button>
          </div>
        </div>
      </StoreLayout>
    );
  }

  if (items.length === 0) return <Redirect to="/store/cart" />;

  const handlePlaceOrder = () => {
    if (!address.trim() || address.trim().length < 5) {
      toast({ title: "Address required", description: "Please enter your full shipping address", variant: "destructive" });
      return;
    }
    if (!phone.trim() || phone.trim().length < 5) {
      toast({ title: "Phone required", description: "Please enter your phone number", variant: "destructive" });
      return;
    }

    createOrder.mutate(
      {
        data: {
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          shippingAddress: address.trim(),
          customerPhone: phone.trim(),
          paymentMethod,
        },
      },
      {
        onSuccess: (res) => {
          clearCart();
          setPlacedOrderId(res.id);
          setPlacedOrderNumber(res.orderNumber);
          toast({ title: "Order placed!", description: `${res.orderNumber} confirmed` });
        },
        onError: (err: any) => {
          toast({
            title: "Order failed",
            description: err?.data?.error ?? err?.message ?? "Please try again",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <StoreLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Checkout</h1>

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Delivery Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="address">Shipping Address</Label>
                  <textarea
                    id="address"
                    className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[90px] resize-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    placeholder="Enter your full delivery address (street, city, state, zip)"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <RadioGroup
                  value={paymentMethod}
                  onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                  className="space-y-2"
                >
                  {paymentOptions.map((opt) => (
                    <label
                      key={opt.value}
                      htmlFor={`pay-${opt.value}`}
                      className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
                    >
                      <RadioGroupItem value={opt.value} id={`pay-${opt.value}`} />
                      <div>
                        <p className="font-medium text-sm">{opt.label}</p>
                        <p className="text-xs text-muted-foreground">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                </RadioGroup>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded p-2">
                  <Lock className="h-3 w-3 shrink-0" />
                  <span>Demo mode — no real payment is processed. Orders are confirmed immediately.</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {items.map((item) => (
                  <div key={item.productId} className="flex justify-between text-sm gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center shrink-0">
                        <Package className="h-4 w-4 text-primary/40" />
                      </div>
                      <span className="truncate text-muted-foreground">
                        {item.productName} × {item.quantity}
                      </span>
                    </div>
                    <span className="shrink-0 font-medium">{formatCurrency(item.price * item.quantity)}</span>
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
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-green-600 font-medium">Free</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </CardContent>
              <CardContent className="pt-0">
                <Button
                  className="w-full"
                  size="lg"
                  onClick={handlePlaceOrder}
                  disabled={createOrder.isPending}
                >
                  {createOrder.isPending ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Placing Order...</>
                  ) : (
                    <><CreditCard className="mr-2 h-4 w-4" />Place Order — {formatCurrency(total)}</>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
