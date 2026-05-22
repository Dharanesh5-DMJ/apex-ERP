import React from "react";
import { Link } from "wouter";
import { StoreLayout } from "@/components/store-layout";
import { useGetMyOrders } from "@workspace/api-client-react";
import { Loader2, Package, ChevronRight, ShoppingBag } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";

const statusConfig: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  CONFIRMED: { label: "Confirmed", className: "bg-blue-100 text-blue-800 border-blue-200" },
  PROCESSING: { label: "Processing", className: "bg-purple-100 text-purple-800 border-purple-200" },
  SHIPPED: { label: "Shipped", className: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  DELIVERED: { label: "Delivered", className: "bg-green-100 text-green-800 border-green-200" },
  CANCELLED: { label: "Cancelled", className: "bg-red-100 text-red-800 border-red-200" },
};

export default function StoreOrdersPage() {
  const { data: orders, isLoading } = useGetMyOrders();

  if (isLoading) {
    return (
      <StoreLayout>
        <div className="flex justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">My Orders</h1>

        {!orders?.length ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <ShoppingBag className="h-20 w-20 text-muted-foreground/20" />
            <h2 className="text-xl font-semibold">No orders yet</h2>
            <p className="text-muted-foreground">You haven't placed any orders yet.</p>
            <Button asChild>
              <Link href="/store">Start Shopping</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const cfg = statusConfig[order.status] ?? { label: order.status, className: "" };
              return (
                <Card key={order.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                        <Package className="h-6 w-6 text-primary/40" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold">{order.orderNumber}</p>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium border ${cfg.className}`}
                          >
                            {cfg.label}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {new Date(order.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          · {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-lg">{formatCurrency(order.total)}</span>
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <Link href={`/store/orders/${order.id}`}>
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
