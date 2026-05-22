import React from "react";
import { useParams, Link } from "wouter";
import { 
  useGetInvoice,
  getGetInvoiceQueryKey,
  useUpdateInvoicePayment,
  PaymentUpdatePaymentStatus,
  PaymentUpdatePaymentMethod
} from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { formatCurrency, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ArrowLeft, Printer, Download, CreditCard, User, Calendar, Receipt } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function InvoiceDetail() {
  const { id } = useParams();
  const invoiceId = parseInt(id || "0");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: invoice, isLoading } = useGetInvoice(invoiceId, {
    query: {
      queryKey: getGetInvoiceQueryKey(invoiceId),
      enabled: !!invoiceId,
    }
  });

  const updatePayment = useUpdateInvoicePayment();

  const handleStatusChange = (status: PaymentUpdatePaymentStatus) => {
    updatePayment.mutate({
      id: invoiceId,
      data: { paymentStatus: status }
    }, {
      onSuccess: () => {
        toast({ title: "Payment status updated" });
        queryClient.invalidateQueries({ queryKey: [`/api/invoices/${invoiceId}`] });
      },
      onError: (err: any) => {
        toast({ title: "Update failed", description: err.message, variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex justify-center items-center h-[calc(100vh-8rem)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!invoice) return null;

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/invoices">
              <Button variant="outline" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-3xl font-bold tracking-tight">{invoice.invoiceNumber}</h2>
                <Badge variant={
                  invoice.paymentStatus === 'PAID' ? 'default' : 
                  invoice.paymentStatus === 'PENDING' ? 'secondary' : 
                  invoice.paymentStatus === 'PARTIALLY_PAID' ? 'outline' : 'destructive'
                } className={`text-sm px-3 py-1 ${invoice.paymentStatus === 'PAID' ? 'bg-green-600 hover:bg-green-700' : ''}`}>
                  {invoice.paymentStatus}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline"><Printer className="mr-2 h-4 w-4" /> Print</Button>
            <Button variant="outline"><Download className="mr-2 h-4 w-4" /> PDF</Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader className="bg-muted/20 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Receipt className="h-5 w-5" /> Line Items
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Product</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Tax</TableHead>
                    <TableHead className="text-right pr-6">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="pl-6">
                        <div className="font-medium">{item.productName}</div>
                        <div className="text-xs text-muted-foreground font-mono">{item.productSku}</div>
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell className="text-center">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.taxAmount)} <span className="text-xs text-muted-foreground">({item.taxRate}%)</span></TableCell>
                      <TableCell className="text-right font-medium pr-6">{formatCurrency(item.subtotal + item.taxAmount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter className="bg-muted/10 p-6 flex flex-col items-end border-t">
              <div className="w-full md:w-1/2 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(invoice.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{formatCurrency(invoice.taxAmount)}</span>
                </div>
                {invoice.discountAmount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(invoice.discountAmount)}</span>
                  </div>
                )}
                <Separator className="my-2" />
                <div className="flex justify-between items-center">
                  <span className="font-bold text-lg">Total</span>
                  <span className="font-bold text-2xl text-primary">{formatCurrency(invoice.total)}</span>
                </div>
              </div>
            </CardFooter>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader className="bg-muted/20 border-b py-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="h-4 w-4" /> Customer Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Name</div>
                  <div className="font-medium">{invoice.customerName}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Phone</div>
                  <div className="font-medium">{invoice.customerPhone}</div>
                </div>
                <Link href={`/customers/${invoice.customerId}`}>
                  <Button variant="link" className="px-0 h-auto">View full profile &rarr;</Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="bg-muted/20 border-b py-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="h-4 w-4" /> Payment Info
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Method</div>
                  <div className="font-medium">{invoice.paymentMethod}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Date</div>
                  <div className="font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatDate(invoice.createdAt)}
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <div className="text-sm font-medium">Update Status</div>
                  <Select 
                    value={invoice.paymentStatus} 
                    onValueChange={(v) => handleStatusChange(v as PaymentUpdatePaymentStatus)}
                    disabled={updatePayment.isPending}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PAID">Paid</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="PARTIALLY_PAID">Partially Paid</SelectItem>
                      <SelectItem value="FAILED">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
