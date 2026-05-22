import React, { useState } from "react";
import { Link } from "wouter";
import { useListInvoices, ListInvoicesStatus } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, FileText, ChevronRight, Filter } from "lucide-react";

export default function InvoicesList() {
  const [status, setStatus] = useState<ListInvoicesStatus | "ALL">("ALL");
  
  const { data: invoices, isLoading } = useListInvoices({
    status: status === "ALL" ? undefined : status,
  });

  const getStatusBadge = (status: string) => {
    switch(status) {
      case "PAID": return <Badge className="bg-green-600 hover:bg-green-700">Paid</Badge>;
      case "PENDING": return <Badge variant="secondary" className="bg-amber-500 text-white hover:bg-amber-600">Pending</Badge>;
      case "PARTIALLY_PAID": return <Badge variant="outline" className="text-blue-600 border-blue-600">Partial</Badge>;
      case "FAILED": return <Badge variant="destructive">Failed</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Invoices</h2>
            <p className="text-muted-foreground">Manage and track customer transactions</p>
          </div>
          <div className="flex gap-2">
            <Link href="/pos">
              <Button><FileText className="mr-2 h-4 w-4" /> New Invoice</Button>
            </Link>
          </div>
        </div>

        <Card>
          <CardHeader className="py-4 px-6 border-b bg-muted/20">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Filter className="h-4 w-4" /> Filter by:
              </div>
              <div className="w-[180px]">
                <Select value={status} onValueChange={(v) => setStatus(v as any)}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="PARTIALLY_PAID">Partially Paid</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : invoices?.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                <FileText className="h-12 w-12 mb-4 opacity-20" />
                <p>No invoices found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="w-[50px] pr-6"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices?.map((invoice) => (
                    <TableRow key={invoice.id} className="cursor-pointer group" onClick={() => window.location.href = `/invoices/${invoice.id}`}>
                      <TableCell className="pl-6 font-medium font-mono text-sm">{invoice.invoiceNumber}</TableCell>
                      <TableCell>{formatShortDate(invoice.createdAt)}</TableCell>
                      <TableCell>
                        <div className="font-medium">{invoice.customerName}</div>
                        <div className="text-xs text-muted-foreground">{invoice.customerPhone}</div>
                      </TableCell>
                      <TableCell>{getStatusBadge(invoice.paymentStatus)}</TableCell>
                      <TableCell className="text-right font-bold">{formatCurrency(invoice.total)}</TableCell>
                      <TableCell className="pr-6">
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
