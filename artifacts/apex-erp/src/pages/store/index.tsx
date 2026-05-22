import React from "react";
import { useListStoreProducts } from "@workspace/api-client-react";
import { StoreLayout } from "@/components/store-layout";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Package, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/format";

export default function StorePage() {
  const { data: products, isLoading } = useListStoreProducts();
  const { addItem, items } = useCart();
  const { toast } = useToast();

  const getCartQty = (productId: number) =>
    items.find((i) => i.productId === productId)?.quantity ?? 0;

  const handleAdd = (product: NonNullable<typeof products>[number]) => {
    const inCart = getCartQty(product.id);
    if (inCart >= product.stock) {
      toast({ title: "Max quantity reached", variant: "destructive" });
      return;
    }
    addItem({
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      price: product.price,
      taxRate: product.taxRate,
      stock: product.stock,
    });
    toast({ title: "Added to cart", description: product.name });
  };

  return (
    <StoreLayout>
      <div className="space-y-8">
        <div className="text-center space-y-2 py-6">
          <h1 className="text-4xl font-bold tracking-tight">Our Products</h1>
          <p className="text-muted-foreground text-lg">
            Quality products delivered right to your door
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {products?.map((product) => {
              const cartQty = getCartQty(product.id);
              const outOfStock = product.stock === 0;
              return (
                <Card
                  key={product.id}
                  className="flex flex-col overflow-hidden hover:shadow-lg transition-all duration-200 group"
                >
                  <div className="h-48 bg-gradient-to-br from-primary/5 via-primary/10 to-primary/20 flex items-center justify-center relative overflow-hidden">
                    <Package className="h-20 w-20 text-primary/25 group-hover:scale-110 transition-transform duration-300" />
                    {outOfStock && (
                      <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
                        <span className="font-semibold text-muted-foreground">Out of Stock</span>
                      </div>
                    )}
                  </div>
                  <CardContent className="flex-1 pt-4 pb-2 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold leading-tight">{product.name}</h3>
                      {!outOfStock && product.stock < 10 && (
                        <Badge variant="secondary" className="shrink-0 text-xs">
                          Only {product.stock} left
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {product.description}
                    </p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-primary">
                        {formatCurrency(product.price)}
                      </span>
                      <span className="text-xs text-muted-foreground">+{product.taxRate}% tax</span>
                    </div>
                    <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                  </CardContent>
                  <CardFooter className="pt-0 pb-4">
                    <Button
                      className="w-full"
                      disabled={outOfStock}
                      variant={cartQty > 0 ? "secondary" : "default"}
                      onClick={() => handleAdd(product)}
                    >
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      {outOfStock
                        ? "Out of Stock"
                        : cartQty > 0
                          ? `Add More (${cartQty} in cart)`
                          : "Add to Cart"}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
