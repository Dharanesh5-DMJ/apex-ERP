import React, { useState } from "react";
import { useListProducts, useUpdateProduct, Product } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { formatCurrency } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Package, AlertTriangle, Edit2, Save, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

export default function InventoryPage() {
  const { data: products, isLoading } = useListProducts();
  const updateProduct = useUpdateProduct();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ price: 0, stock: 0 });

  const lowStockProducts = products?.filter(p => p.stock < 10) || [];

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setEditForm({ price: product.price, stock: product.stock });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = (id: number) => {
    updateProduct.mutate({
      id,
      data: {
        price: editForm.price,
        stock: editForm.stock
      }
    }, {
      onSuccess: () => {
        toast({ title: "Product updated successfully" });
        setEditingId(null);
        queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      },
      onError: (err: any) => {
        toast({ title: "Update failed", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Inventory Management</h2>
          <p className="text-muted-foreground">Monitor and update product stock levels</p>
        </div>

        {lowStockProducts.length > 0 && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Low Stock Warning</AlertTitle>
            <AlertDescription>
              {lowStockProducts.length} product(s) are running low on stock and need replenishment.
            </AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {products?.map(product => {
              const isEditing = editingId === product.id;
              const isLowStock = product.stock < 10;
              
              return (
                <Card key={product.id} className={`flex flex-col ${isLowStock ? 'border-amber-500/50 shadow-sm shadow-amber-500/10' : ''}`}>
                  <CardHeader className="pb-4">
                    <div className="flex justify-between items-start">
                      <div className="bg-primary/10 p-2 rounded-md">
                        <Package className="h-5 w-5 text-primary" />
                      </div>
                      <Badge variant={isLowStock ? "destructive" : "secondary"} className={isLowStock ? 'bg-amber-500' : ''}>
                        SKU: {product.sku}
                      </Badge>
                    </div>
                    <CardTitle className="mt-4 text-xl">{product.name}</CardTitle>
                  </CardHeader>
                  
                  <CardContent className="flex-1 space-y-4">
                    {isEditing ? (
                      <div className="space-y-3 bg-muted/30 p-3 rounded-lg border">
                        <div className="space-y-1">
                          <label className="text-xs font-medium">Price ($)</label>
                          <Input 
                            type="number" 
                            step="0.01" 
                            value={editForm.price} 
                            onChange={e => setEditForm(f => ({...f, price: parseFloat(e.target.value) || 0}))} 
                            className="h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium">Stock Level</label>
                          <Input 
                            type="number" 
                            value={editForm.stock} 
                            onChange={e => setEditForm(f => ({...f, stock: parseInt(e.target.value) || 0}))} 
                            className="h-8"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">Price</div>
                          <div className="text-lg font-bold">{formatCurrency(product.price)}</div>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">Stock</div>
                          <div className={`text-lg font-bold ${isLowStock ? 'text-amber-600' : ''}`}>
                            {product.stock} units
                          </div>
                        </div>
                        <div className="col-span-2">
                          <div className="text-sm text-muted-foreground mb-1">Tax Rate</div>
                          <div className="font-medium">{product.taxRate}%</div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                  
                  <CardFooter className="border-t bg-muted/10 p-4">
                    {isEditing ? (
                      <div className="flex gap-2 w-full">
                        <Button variant="outline" className="flex-1" onClick={cancelEdit} disabled={updateProduct.isPending}>
                          <X className="h-4 w-4 mr-2" /> Cancel
                        </Button>
                        <Button className="flex-1" onClick={() => saveEdit(product.id)} disabled={updateProduct.isPending}>
                          {updateProduct.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                          Save
                        </Button>
                      </div>
                    ) : (
                      <Button variant="outline" className="w-full" onClick={() => startEdit(product)}>
                        <Edit2 className="h-4 w-4 mr-2" /> Adjust Inventory
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
