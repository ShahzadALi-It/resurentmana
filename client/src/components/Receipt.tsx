import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { format } from "date-fns";
import { Order, OrderItem } from "@shared/schema";
import { useRef } from "react";

interface ReceiptProps {
  order: Order & { items: OrderItem[] };
}

export function Receipt({ order }: ReceiptProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;

    const printWindow = window.open("", "", "width=600,height=800");
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Receipt - ${order.id}</title>
            <style>
              body { font-family: 'Courier New', monospace; padding: 20px; font-size: 14px; }
              .header { text-align: center; margin-bottom: 20px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
              .item { display: flex; justify-content: space-between; margin-bottom: 5px; }
              .totals { margin-top: 20px; border-top: 1px dashed #000; padding-top: 10px; }
              .row { display: flex; justify-content: space-between; font-weight: bold; }
              .footer { text-align: center; margin-top: 30px; font-size: 12px; }
            </style>
          </head>
          <body>
            ${content.innerHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Printer className="w-4 h-4" /> Print
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
        <div className="flex flex-col gap-4">
          <div ref={printRef} className="bg-white p-6 text-black font-mono text-sm border shadow-sm">
            <div className="text-center mb-6 border-b border-dashed border-gray-300 pb-4">
              <h2 className="text-xl font-bold">GOURMET POS</h2>
              <p className="text-xs text-gray-500">123 Culinary Ave, Food City</p>
              <p className="text-xs text-gray-500 mt-2">Order #{order.id.slice(0, 8)}</p>
              <p className="text-xs text-gray-500">{format(new Date(order.createdAt), "PPpp")}</p>
              {order.tableNumber && <p className="text-sm font-bold mt-2">Table: {order.tableNumber}</p>}
            </div>

            <div className="space-y-2 mb-6">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between items-start">
                  <span className="flex-1">
                    {item.quantity}x {item.name}
                  </span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-gray-300 pt-4 space-y-2">
              <div className="flex justify-between font-bold text-lg">
                <span>TOTAL</span>
                <span>${order.totalAmount.toFixed(2)}</span>
              </div>
              {order.status === "paid" && (
                <>
                  <div className="flex justify-between text-gray-600 text-xs">
                    <span>Paid via {order.paymentMethod || "Cash"}</span>
                    <span>${order.paidAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600 text-xs">
                    <span>Change</span>
                    <span>${(order.paidAmount - order.totalAmount).toFixed(2)}</span>
                  </div>
                </>
              )}
            </div>

            <div className="mt-4 max-h-40 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-300">
               <p className="text-[10px] text-gray-400 leading-tight">
                 Terms & Conditions: This is a system generated receipt. 
                 Thank you for your business. For any queries regarding this order, 
                 please quote the Order UUID: ${order.id}.
               </p>
            </div>

            <div className="mt-8 text-center text-xs text-gray-500">
              <p>Thank you for dining with us!</p>
              <p>Please come again.</p>
            </div>
          </div>

          <Button onClick={handlePrint} className="w-full">
            <Printer className="w-4 h-4 mr-2" /> Print Receipt
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
