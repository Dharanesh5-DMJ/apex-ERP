import React from "react";
import { useParams, Link } from "wouter";
import { 
  useGetCustomer,
  getGetCustomerQueryKey,
  useGetCustomerInvoices,
  getGetCustomerInvoicesQueryKey,
} from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, User, Phone, Mail, ShoppingCart, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function CustomerDetail() {
  const { id } = useParams();
  const customerId = parseInt(id || "0");

  const { data: customer, isLoading: customerLoading } = useGetCustomer(customerId, {
    query: { queryKey: getGetCustomerQueryKey(customerId), enabled: !!customerId }
  });

  const { data: invoices, isLoading: invoicesLoading } = useGetCustomerInvoices(customerId, {
    query: { queryKey: getGetCustomerInvoicesQueryKey(customerId), enabled: !!customerId }
  });

  if (customerLoading) {
    return (
      <AppLayout>
        <div className="flex justify-center items-center h-[calc(100vh-8rem)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!customer) return null;

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center gap-4">
          <Link href="/customers">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h2 className="text-3xl font-bold tracking-tight">Customer Profile</h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-1 shadow-md border-primary/10">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto bg-primary/10 h-24 w-24 rounded-full flex items-center justify-center mb-4 border border-primary/20">
                <User className="h-10 w-10 text-primary" />
              </div>
              <CardTitle className="text-2xl">{customer.name}</CardTitle>
              <CardDescription>Customer since {formatShortDate(customer.createdAt)}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3 bg-muted/30 p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{customer.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{customer.email || "No email provided"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-primary/5 p-4 rounded-lg border border-primary/10 text-center">
                  <div className="text-xs text-muted-foreground mb-1 uppercase font-semibold">Orders</div>
                  <div className="text-2xl font-bold text-primary flex items-center justify-center gap-1">
                    <ShoppingCart className="h-5 w-5" />
                    {customer.totalPurchases}
                  </div>
                </div>
                <div className="bg-primary/5 p-4 rounded-lg border border-primary/10 text-center">
                  <div className="text-xs text-muted-foreground mb-1 uppercase font-semibold">Spent</div>
                  <div className="text-lg font-bold text-primary flex items-center justify-center gap-1">
                    <DollarSign className="h-5 w-5" />
                    {formatCurrency(customer.totalSpent)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Purchase History</CardTitle>
              <CardDescription>Recent invoices for this customer</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {invoicesLoading ? (
                <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
              ) : invoices?.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">No purchase history</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-6">Invoice #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right pr-6">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices?.map(invoice => (
                      <TableRow key={invoice.id} className="cursor-pointer hover:bg-muted/50" onClick={() => window.location.href = `/invoices/${invoice.id}`}>
                        <TableCell className="pl-6 font-mono text-sm">{invoice.invoiceNumber}</TableCell>
                        <TableCell>{formatShortDate(invoice.createdAt)}</TableCell>
                        <TableCell>
                          <Badge variant={invoice.paymentStatus === 'PAID' ? 'default' : 'secondary'} className={invoice.paymentStatus === 'PAID' ? 'bg-green-600' : ''}>
                            {invoice.paymentStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium pr-6">{formatCurrency(invoice.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
