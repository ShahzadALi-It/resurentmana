import { useState, useMemo } from "react";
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
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Search, CheckCircle, Edit2 } from "lucide-react";
import { Receipt } from "@/components/Receipt";

export default function Drafts() {
  const [searchQuery, setSearchQuery] = useState("");
  const { data: allOrders, isLoading } = useOrders();
  const updateStatus = useUpdateOrderStatus();

  const filteredOrders = useMemo(() => {
    return allOrders?.filter(order => 
      order.status === 'draft' &&
      (order.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
       (order.tableNumber && order.tableNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
       (order.customerName && order.customerName.toLowerCase().includes(searchQuery.toLowerCase())))
    ) || [];
  }, [allOrders, searchQuery]);

  return (
    <Layout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-display text-primary">Draft Orders</h1>
          <p className="text-muted-foreground">Manage and confirm your current draft orders</p>
        </div>
        
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search Drafts..." 
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/40 hover:bg-secondary/50">
              <TableHead className="font-semibold">ID</TableHead>
              <TableHead className="font-semibold">Customer</TableHead>
              <TableHead className="font-semibold">Table</TableHead>
              <TableHead className="font-semibold text-right">Total</TableHead>
              <TableHead className="font-semibold text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="h-32 text-center">Loading...</TableCell></TableRow>
            ) : filteredOrders.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="h-32 text-center">No drafts found.</TableCell></TableRow>
            ) : (
              filteredOrders.map((order: any) => (
                <TableRow key={order.id} className="hover:bg-secondary/20 transition-colors">
                  <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}</TableCell>
                  <TableCell>{order.customerName || "-"}</TableCell>
                  <TableCell>{order.tableNumber || "-"}</TableCell>
                  <TableCell className="text-right font-bold">${order.totalAmount.toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Receipt order={order} />
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => window.location.href = `/pos?edit=${order.id}`}
                      >
                        <Edit2 className="w-4 h-4 mr-2" /> Update
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={() => updateStatus.mutate({ id: order.id, status: "confirmed" })}
                      >
                        <CheckCircle className="w-4 h-4 mr-2" /> Confirm
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}
