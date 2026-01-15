import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import {
  LayoutDashboard,
  UtensilsCrossed,
  Receipt,
  ChefHat,
  Settings,
  Store
} from "lucide-react";

const ICON_MAP: Record<string, any> = {
  LayoutDashboard,
  Store,
  Receipt,
  UtensilsCrossed,
  ChefHat,
  Settings
};

export function Sidebar() {
  const [location] = useLocation();
  const { data: settings } = useQuery({
    queryKey: [api.settings.getSidebar.path],
    initialData: [],
  });

  const visibleItems = Array.isArray(settings) ? settings.filter((item: any) => item.isVisible) : [];

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-card border-r border-border z-50 hidden md:flex flex-col">
      <div className="p-6 border-b border-border/50">
        <h1 className="text-2xl font-bold font-display bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          Gourmet POS
        </h1>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {visibleItems.map((item: any) => {
          const isActive = location === item.href || (item.key === 'drafts' && location === '/orders' && window.location.search.includes('status=draft'));
          const Icon = ICON_MAP[item.icon] || LayoutDashboard;
          
          return (
            <Link key={item.id} href={item.href} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
              isActive 
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}>
              <Icon className={cn("w-5 h-5", isActive ? "stroke-2" : "stroke-[1.5]")} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50">
        <Link href="/settings" className={cn(
          "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
          location === "/settings" 
            ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
        )}>
          <Settings className={cn("w-5 h-5", location === "/settings" ? "stroke-2" : "stroke-[1.5]")} />
          <span className="font-medium">Settings</span>
        </Link>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const [location] = useLocation();
  const { data: settings } = useQuery({
    queryKey: [api.settings.getSidebar.path],
    initialData: [],
  });

  const visibleItems = Array.isArray(settings) ? settings.filter((item: any) => item.isVisible) : [];
  
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 md:hidden pb-safe">
      <div className="flex justify-around items-center p-2">
         {visibleItems.map((item: any) => {
          const isActive = location === item.href || (item.key === 'drafts' && location === '/orders' && window.location.search.includes('status=draft'));
          const Icon = ICON_MAP[item.icon] || LayoutDashboard;
          
          return (
            <Link key={item.id} href={item.href} className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
              isActive ? "text-primary" : "text-muted-foreground"
            )}>
              <Icon className={cn("w-6 h-6", isActive ? "stroke-2" : "stroke-[1.5]")} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
