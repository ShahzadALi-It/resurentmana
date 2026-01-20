import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { useOrders, useUpdateOrderStatus } from "@/hooks/use-orders";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format, isSameDay } from "date-fns";
import { Search, Filter, CheckCircle, CreditCard, Calendar as CalendarIcon, Eye } from "lucide-react";
import { Receipt } from "@/components/Receipt";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

export default function Orders() {
  const [location] = useLocation();
  const queryParams = useMemo(() => new URLSearchParams(window.location.search), [location]);
  const initialStatus = queryParams.get("status") || "all";
  
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);

  const { data: allOrders, isLoading } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");

  const filteredOrders = useMemo(() => {
    return allOrders?.filter(order => {
      // Logic for Drafts vs Orders view
      const isDraftsView = statusFilter === 'draft';
      
      // Filter by status based on view
      if (isDraftsView) {
        if (order.status !== 'draft') return false;
      } else {
        // Orders view should only show confirmed and paid
        if (order.status === 'draft') return false;
        // In Orders view, we can still filter by confirmed/paid if not "all"
        if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      }

      const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (order.tableNumber && order.tableNumber.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesDate = !dateFilter || isSameDay(new Date(order.createdAt), dateFilter);
      return matchesSearch && matchesDate;
    }) || [];
  }, [allOrders, statusFilter, searchQuery, dateFilter]);

  const selectedOrder = useMemo(() => 
    allOrders?.find(o => o.id === selectedOrderId), 
    [allOrders, selectedOrderId]
  );

  const handlePayment = async () => {
    if (!selectedOrderId || !selectedOrder) return;
    
    const paid = parseFloat(paymentAmount) || selectedOrder.totalAmount;

    await updateStatus.mutateAsync({
      id: selectedOrderId,
      status: "paid",
      paidAmount: paid,
      paymentMethod
    });
    
    setSelectedOrderId(null);
    setPaymentAmount("");
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'paid': return 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400';
      case 'confirmed': return 'bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400';
      default: return 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const changeAmount = useMemo(() => {
    const paid = parseFloat(paymentAmount) || 0;
    const total = selectedOrder?.totalAmount || 0;
    return Math.max(0, paid - total);
  }, [paymentAmount, selectedOrder]);

  const isDraftsView = statusFilter === 'draft';

  return (
    <Layout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-display">
            {isDraftsView ? 'Draft Orders' : 'Orders History'}
          </h1>
          <p className="text-muted-foreground">
            {isDraftsView ? 'View and manage your current draft orders' : 'Manage and track all confirmed restaurant orders'}
          </p>
        </div>
        
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:flex-initial min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search UUID or Table..." 
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("justify-start text-left font-normal w-[180px]", !dateFilter && "text-muted-foreground")}>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateFilter ? format(dateFilter, "PPP") : <span>Filter by date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={dateFilter}
                onSelect={setDateFilter}
                initialFocus
              />
              {dateFilter && (
                <div className="p-2 border-t border-border">
                  <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setDateFilter(undefined)}>
                    Clear date filter
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>

          {!isDraftsView && (
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Orders</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/40 hover:bg-secondary/50">
              <TableHead className="font-semibold">Order ID</TableHead>
              <TableHead className="font-semibold">Date</TableHead>
              <TableHead className="font-semibold">Customer</TableHead>
              <TableHead className="font-semibold">Table</TableHead>
              <TableHead className="font-semibold text-right">Total</TableHead>
              <TableHead className="font-semibold text-center">Status</TableHead>
              <TableHead className="font-semibold text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">Loading orders...</TableCell>
              </TableRow>
            ) : filteredOrders.length === 0 ? (
               <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">No orders found.</TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order: any) => (
                <TableRow key={order.id} className="hover:bg-secondary/20 transition-colors">
                  <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}...</TableCell>
                  <TableCell>{format(new Date(order.createdAt), "MMM d, HH:mm")}</TableCell>
                  <TableCell>{order.customerName || "-"}</TableCell>
                  <TableCell>{order.tableNumber || "-"}</TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {order.items.map((i: any) => `${i.quantity}x ${i.name}`).join(", ")}
                  </TableCell>
                  <TableCell className="text-right font-bold">${order.totalAmount.toFixed(2)}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="secondary" className={getStatusColor(order.status)}>
                      {order.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Receipt order={order} />
                      
                      {order.status === "confirmed" && (
                        <Button 
                          size="sm" 
                          variant="default"
                          className="bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setPaymentAmount(order.totalAmount.toString());
                          }}
                        >
                          <CreditCard className="w-4 h-4 mr-2" /> Pay
                        </Button>
                      )}
                      
                      {order.status === "draft" && (
                         <Button 
                          size="sm" 
                          variant="default"
                          onClick={() => updateStatus.mutate({ id: order.id, status: "confirmed" })}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" /> Confirm
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Payment Modal */}
      <Dialog open={!!selectedOrderId} onOpenChange={(open) => !open && setSelectedOrderId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Payment</DialogTitle>
            <DialogDescription>
              Enter payment details for Order #{selectedOrderId?.slice(0, 8)}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
             <div className="space-y-2">
               <Label>Payment Method</Label>
               <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="Card">Credit Card</SelectItem>
                    <SelectItem value="Online">Online Transfer</SelectItem>
                  </SelectContent>
               </Select>
             </div>
             
             <div className="space-y-2">
               <Label>Amount Received</Label>
               <Input 
                 type="number" 
                 placeholder="Enter amount..." 
                 value={paymentAmount}
                 onChange={(e) => setPaymentAmount(e.target.value)}
               />
               <div className="flex justify-between text-xs mt-1">
                 <span className="text-muted-foreground">Total Due: ${selectedOrder?.totalAmount.toFixed(2)}</span>
                 <span className={changeAmount > 0 ? "text-green-600 font-bold" : "text-muted-foreground"}>
                   Change: ${changeAmount.toFixed(2)}
                 </span>
               </div>
             </div>
          </div>

          <DialogFooter>
             <Button variant="outline" onClick={() => setSelectedOrderId(null)}>Cancel</Button>
             <Button onClick={handlePayment} disabled={updateStatus.isPending || (parseFloat(paymentAmount) < (selectedOrder?.totalAmount || 0))}>
               {updateStatus.isPending ? "Processing..." : "Confirm Payment"}
             </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
