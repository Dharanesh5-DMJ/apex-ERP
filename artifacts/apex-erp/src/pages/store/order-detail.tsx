import React from "react";
import { Link, useParams } from "wouter";
import { StoreLayout } from "@/components/store-layout";
import { useGetMyOrder } from "@workspace/api-client-react";
import { Loader2, ArrowLeft, Package, MapPin, Phone, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/format";

const statusConfig: Record<string, { className: string }> = {
  PENDING: { className: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  CONFIRMED: { className: "bg-blue-100 text-blue-800 border-blue-200" },
  PROCESSING: { className: "bg-purple-100 text-purple-800 border-purple-200" },
  SHIPPED: { className: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  DELIVERED: { className: "bg-green-100 text-green-800 border-green-200" },
  CANCELLED: { className: "bg-red-100 text-red-800 border-red-200" },
};

const ORDER_STEPS = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export default function StoreOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading } = useGetMyOrder(parseInt(id ?? "0"));

  if (isLoading) {
    return (
      <StoreLayout>
        <div className="flex justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StoreLayout>
    );
  }

  if (!order) {
    return (
      <StoreLayout>
        <div className="text-center py-24 text-muted-foreground">Order not found.</div>
      </StoreLayout>
    );
  }

  const cfg = statusConfig[order.status] ?? { className: "" };
  const currentStep = ORDER_STEPS.indexOf(order.status as any);

  return (
    <StoreLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <Button variant="ghost" asChild className="-ml-2">
          <Link href="/store/orders">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Orders
          </Link>
        </Button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold">{order.orderNumber}</h1>
            <p className="text-muted-foreground">
              Placed on{" "}
              {new Date(order.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <span className={`text-sm px-3 py-1.5 rounded-full font-medium border ${cfg.className}`}>
            {order.status}
          </span>
        </div>

        {order.status !== "CANCELLED" && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-0">
                {ORDER_STEPS.map((step, i) => {
                  const done = currentStep >= i;
                  const active = currentStep === i;
                  return (
                    <React.Fragment key={step}>
                      <div className="flex flex-col items-center gap-1 flex-shrink-0">
                        <div
                          className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                            done
                              ? "bg-primary border-primary text-primary-foreground"
                              : "bg-background border-muted-foreground/30 text-muted-foreground"
                          }`}
                        >
                          {done ? "✓" : i + 1}
                        </div>
                        <span
                          className={`text-[10px] font-medium ${active ? "text-primary" : done ? "text-foreground" : "text-muted-foreground"}`}
                        >
                          {step.charAt(0) + step.slice(1).toLowerCase()}
                        </span>
                      </div>
                      {i < ORDER_STEPS.length - 1 && (
                        <div
                          className={`flex-1 h-0.5 mb-5 transition-colors ${currentStep > i ? "bg-primary" : "bg-muted-foreground/20"}`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-4 w-4" /> Delivery Address
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-1 text-sm">
              <p className="font-medium">{order.customerName}</p>
              <p className="flex items-center gap-1 text-muted-foreground">
                <Phone className="h-3 w-3" /> {order.customerPhone}
              </p>
              <p className="text-muted-foreground">{order.shippingAddress}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="h-4 w-4" /> Payment
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Method</span>
                <span>{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={order.paymentStatus === "PAID" ? "default" : "secondary"}>
                  {order.paymentStatus}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Items Ordered</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Package className="h-5 w-5 text-primary/40" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.productSku} · Qty {item.quantity} @ {formatCurrency(item.unitPrice)}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold">{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t space-y-1.5 max-w-xs ml-auto">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax</span>
                <span>{formatCurrency(order.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </StoreLayout>
  );
}
