import React, { useState, useMemo } from "react";
import { 
  useListProducts, 
  useListCustomers, 
  useCreateInvoice,
  Product,
  Customer,
  InvoiceInputPaymentMethod
} from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { formatCurrency } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart, Plus, Minus, Trash2, Search, Package, User as UserIcon, Loader2, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

interface CartItem {
  product: Product;
  quantity: number;
}

export default function PosTerminal() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: products, isLoading: productsLoading } = useListProducts();
  const [customerSearch, setCustomerSearch] = useState("");
  const { data: customers, isLoading: customersLoading } = useListCustomers({ search: customerSearch });
  const createInvoice = useCreateInvoice();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<InvoiceInputPaymentMethod>(InvoiceInputPaymentMethod.CASH);
  const [discountAmount, setDiscountAmount] = useState<string>("");

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast({ title: "Stock limit reached", variant: "destructive" });
          return prev;
        }
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const newQuantity = item.quantity + delta;
          if (newQuantity <= 0) return { ...item, quantity: 0 }; // handled by filter
          if (newQuantity > item.product.stock) {
            toast({ title: "Stock limit reached", variant: "destructive" });
            return item;
          }
          return { ...item, quantity: newQuantity };
        }
        return item;
      }).filter(item => item.quantity > 0);
    });
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    cart.forEach(item => {
      const lineSubtotal = item.product.price * item.quantity;
      subtotal += lineSubtotal;
      tax += lineSubtotal * (item.product.taxRate / 100);
    });
    
    const discount = parseFloat(discountAmount) || 0;
    const total = Math.max(0, subtotal + tax - discount);
    
    return { subtotal, tax, discount, total };
  }, [cart, discountAmount]);

  const handleCheckout = () => {
    if (!selectedCustomerId) {
      toast({ title: "Customer required", description: "Please select a customer", variant: "destructive" });
      return;
    }
    if (cart.length === 0) {
      toast({ title: "Cart empty", description: "Please add products to cart", variant: "destructive" });
      return;
    }

    createInvoice.mutate({
      data: {
        customerId: parseInt(selectedCustomerId),
        items: cart.map(item => ({
          productId: item.product.id,
          quantity: item.quantity
        })),
        paymentMethod,
        discountAmount: parseFloat(discountAmount) || 0,
        paymentStatus: "PAID",
      }
    }, {
      onSuccess: () => {
        toast({ title: "Checkout successful", description: "Invoice created" });
        setCart([]);
        setSelectedCustomerId("");
        setDiscountAmount("");
        setPaymentMethod(InvoiceInputPaymentMethod.CASH);
        queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      },
      onError: (err: any) => {
        toast({ title: "Checkout failed", description: err.message || "An error occurred", variant: "destructive" });
      }
    });
  };

  return (
    <AppLayout>
      <div className="flex h-[calc(100vh-8rem)] gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Products Grid */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="mb-4">
            <h2 className="text-2xl font-bold tracking-tight">Point of Sale</h2>
            <p className="text-muted-foreground">Select products to add to cart</p>
          </div>
          
          <ScrollArea className="flex-1 pr-4">
            {productsLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
                {products?.map(product => (
                  <Card 
                    key={product.id} 
                    className={`cursor-pointer transition-all hover-elevate ${product.stock <= 0 ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:border-primary'}`}
                    onClick={() => addToCart(product)}
                  >
                    <CardHeader className="p-4 pb-2">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-base line-clamp-1" title={product.name}>{product.name}</CardTitle>
                        <Badge variant={product.stock > 0 ? "secondary" : "destructive"}>
                          {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">{product.sku}</div>
                    </CardHeader>
                    <CardContent className="p-4 pt-2">
                      <div className="text-xl font-bold text-primary">{formatCurrency(product.price)}</div>
                      <div className="text-xs text-muted-foreground">+ {product.taxRate}% tax</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Cart Panel */}
        <Card className="w-[400px] flex flex-col shadow-lg border-primary/20 shrink-0">
          <CardHeader className="bg-muted/30 border-b pb-4">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Current Order
            </CardTitle>
          </CardHeader>
          
          <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
            {/* Customer Selection */}
            <div className="p-4 border-b space-y-3 bg-card">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer</Label>
              <div className="flex gap-2">
                <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select customer..." />
                  </SelectTrigger>
                  <SelectContent>
                    {customers?.map(c => (
                      <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Cart Items */}
            <ScrollArea className="flex-1 p-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-12">
                  <Package className="h-12 w-12 mb-4 opacity-20" />
                  <p>Cart is empty</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map(item => (
                    <div key={item.product.id} className="flex gap-3 items-start group">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">{item.product.name}</div>
                        <div className="text-xs text-muted-foreground">{formatCurrency(item.product.price)}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button variant="outline" size="icon" className="h-7 w-7 rounded-full" onClick={() => updateQuantity(item.product.id, -1)}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7 rounded-full" onClick={() => updateQuantity(item.product.id, 1)}>
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="text-right w-16 shrink-0">
                        <div className="text-sm font-bold">{formatCurrency(item.product.price * item.quantity)}</div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeFromCart(item.product.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            {/* Totals */}
            <div className="p-4 border-t bg-muted/10 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax</span>
                <span>{formatCurrency(totals.tax)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Discount</span>
                <div className="flex items-center gap-1 w-24">
                  <span className="text-muted-foreground">$</span>
                  <Input 
                    type="number" 
                    className="h-7 text-right px-2" 
                    value={discountAmount} 
                    onChange={e => setDiscountAmount(e.target.value)} 
                    placeholder="0.00"
                  />
                </div>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between items-center">
                <span className="font-bold text-lg">Total</span>
                <span className="font-bold text-2xl text-primary">{formatCurrency(totals.total)}</span>
              </div>
            </div>
          </CardContent>
          
          <CardFooter className="p-4 border-t bg-card flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2 w-full">
              {Object.values(InvoiceInputPaymentMethod).map(method => (
                <Button 
                  key={method} 
                  variant={paymentMethod === method ? "default" : "outline"} 
                  className="w-full text-xs h-9"
                  onClick={() => setPaymentMethod(method)}
                >
                  {paymentMethod === method && <Check className="h-3 w-3 mr-1" />}
                  {method}
                </Button>
              ))}
            </div>
            <Button 
              className="w-full h-12 text-lg font-bold" 
              onClick={handleCheckout}
              disabled={cart.length === 0 || !selectedCustomerId || createInvoice.isPending}
            >
              {createInvoice.isPending ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <ShoppingCart className="h-5 w-5 mr-2" />}
              Checkout
            </Button>
          </CardFooter>
        </Card>
      </div>
    </AppLayout>
  );
}
