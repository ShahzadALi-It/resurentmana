import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Layout } from "@/components/Layout";
import { useDishes } from "@/hooks/use-dishes";
import { useOrders, useCreateOrder } from "@/hooks/use-orders";
import { Dish, OrderItem } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  Utensils, 
  ChefHat, 
  Coffee,
  Save,
  CreditCard
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = ["All", "Main", "Appetizer", "Dessert", "Beverage"];

export default function POS() {
  const { data: dishes, isLoading } = useDishes();
  const createOrder = useCreateOrder();
  const { toast } = useToast();

  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<{ dish: Dish; quantity: number }[]>([]);
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");

  const [location] = useLocation();
  const queryParams = new URLSearchParams(window.location.search);
  const editOrderId = queryParams.get("edit");

  const { data: allOrders } = useOrders();
  const updateOrderItems = useMutation({
    mutationFn: async ({ id, items }: { id: string, items: any[] }) => {
      await apiRequest("PUT", `/api/orders/${id}/items`, { items });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({ title: "Order Updated", description: "Draft has been updated." });
    }
  });

  const editingOrder = useMemo(() => 
    allOrders?.find((o: any) => o.id === editOrderId),
    [allOrders, editOrderId]
  );

  // Initialize edit mode
  useMemo(() => {
    if (editingOrder && cart.length === 0) {
      setTableNumber(editingOrder.tableNumber || "");
      setCustomerName(editingOrder.customerName || "");
      const newCart = editingOrder.items.map((item: any) => {
        const dish = dishes?.find(d => d.id === item.dishId);
        return dish ? { dish, quantity: item.quantity } : null;
      }).filter(Boolean) as { dish: Dish; quantity: number }[];
      setCart(newCart);
    }
  }, [editingOrder, dishes]);


  const filteredDishes = dishes?.filter(dish => {
    const matchesCategory = activeCategory === "All" || dish.category === activeCategory;
    const matchesSearch = dish.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch && dish.active;
  }) || [];

  const addToCart = (dish: Dish) => {
    setCart(prev => {
      const existing = prev.find(item => item.dish.id === dish.id);
      if (existing) {
        return prev.map(item => 
          item.dish.id === dish.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { dish, quantity: 1 }];
    });
  };

  const removeFromCart = (dishId: number) => {
    setCart(prev => prev.filter(item => item.dish.id !== dishId));
  };

  const updateQuantity = (dishId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.dish.id === dishId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.dish.price * item.quantity), 0);

  const handleOrder = async (status: "draft" | "confirmed") => {
    if (cart.length === 0) return;
    
    try {
      if (editOrderId) {
        await updateOrderItems.mutateAsync({
          id: editOrderId,
          items: cart.map(item => ({
            dishId: item.dish.id,
            quantity: item.quantity
          }))
        });
      } else {
        await createOrder.mutateAsync({
          customerName: customerName || undefined,
          tableNumber: tableNumber || "Counter",
          status,
          items: cart.map(item => ({
            dishId: item.dish.id,
            quantity: item.quantity
          }))
        });
      }
      
      setCart([]);
      setTableNumber("");
      setCustomerName("");
      if (editOrderId) {
        window.location.href = "/drafts";
      }
    } catch (error) {
      // Error toast handled by mutation
    }
  };

  return (
    <Layout>
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* LEFT SIDE - MENU */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "px-6 py-3 rounded-xl font-medium whitespace-nowrap transition-all duration-200",
                  activeCategory === cat 
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                    : "bg-card border border-border text-muted-foreground hover:bg-secondary"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Search menu..." 
              className="pl-12 h-12 rounded-xl bg-card border-border text-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex-1 pr-4">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pb-20">
              {filteredDishes.map((dish) => (
                <div 
                  key={dish.id}
                  onClick={() => addToCart(dish)}
                  className="group bg-card rounded-2xl p-4 border border-border shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden relative"
                >
                  <div className="aspect-square bg-secondary rounded-xl mb-4 overflow-hidden relative">
                    {dish.imageUrl ? (
                      <img src={dish.imageUrl} alt={dish.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground/30">
                        <Utensils className="w-12 h-12" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors" />
                  </div>
                  <h3 className="font-bold text-foreground truncate">{dish.name}</h3>
                  <p className="text-primary font-bold mt-1">${dish.price.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT SIDE - CART */}
        <div className="w-full lg:w-[400px] bg-card border border-border rounded-2xl shadow-xl flex flex-col h-fit sticky top-6">
          <div className="p-6 bg-secondary/30 border-b border-border">
            <h2 className="text-xl font-bold font-display">Current Order</h2>
            <div className="space-y-2 mt-4">
               <Input 
                 placeholder="Customer Name (Optional)" 
                 className="bg-background"
                 value={customerName}
                 onChange={(e) => setCustomerName(e.target.value)}
               />
               <div className="flex gap-2">
                 <Input 
                   placeholder="Table No." 
                   className="bg-background"
                   value={tableNumber}
                   onChange={(e) => setTableNumber(e.target.value)}
                 />
                 <div className="flex-1 flex items-center justify-end text-sm text-muted-foreground">
                   {new Date().toLocaleDateString()}
                 </div>
               </div>
            </div>
          </div>

          <div className="p-4">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                <Coffee className="w-12 h-12 mb-4 opacity-20" />
                <p>Start adding items</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.dish.id} className="flex gap-4 items-center bg-background p-3 rounded-xl border border-border">
                    <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center shrink-0">
                      {item.dish.imageUrl ? (
                        <img src={item.dish.imageUrl} className="w-full h-full object-cover rounded-lg" />
                      ) : (
                        <Utensils className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate">{item.dish.name}</h4>
                      <p className="text-sm text-muted-foreground">${(item.dish.price * item.quantity).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                       <Button 
                         variant="ghost" size="icon" className="h-8 w-8 rounded-full"
                         onClick={(e) => { e.stopPropagation(); updateQuantity(item.dish.id, -1); }}
                       >
                         <Minus className="w-3 h-3" />
                       </Button>
                       <span className="w-4 text-center text-sm font-medium">{item.quantity}</span>
                       <Button 
                         variant="ghost" size="icon" className="h-8 w-8 rounded-full"
                         onClick={(e) => { e.stopPropagation(); updateQuantity(item.dish.id, 1); }}
                       >
                         <Plus className="w-3 h-3" />
                       </Button>
                    </div>
                    <Button 
                      variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={(e) => { e.stopPropagation(); removeFromCart(item.dish.id); }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 bg-secondary/30 border-t border-border mt-auto">
            <div className="space-y-2 mb-6">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Subtotal</span>
                <span>${totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Tax (0%)</span>
                <span>$0.00</span>
              </div>
              <Separator />
              <div className="flex justify-between text-xl font-bold text-foreground">
                <span>Total</span>
                <span>${totalAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="h-12 text-base rounded-xl border-primary/20 hover:bg-primary/5 hover:text-primary"
                onClick={() => handleOrder("draft")}
                disabled={cart.length === 0 || createOrder.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                Draft
              </Button>
              <Button 
                className="h-12 text-base rounded-xl font-bold shadow-lg shadow-primary/25"
                onClick={() => handleOrder("confirmed")}
                disabled={cart.length === 0 || createOrder.isPending}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Confirm
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
