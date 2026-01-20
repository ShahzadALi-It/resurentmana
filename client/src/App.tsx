import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/Dashboard";
import POS from "@/pages/POS";
import Drafts from "@/pages/Drafts";
import Orders from "@/pages/Orders";
import PaidOrders from "@/pages/PaidOrders";
import Dishes from "@/pages/Dishes";
import Expenses from "@/pages/Expenses";
import Settings from "@/pages/Settings";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/pos" component={POS} />
      <Route path="/drafts" component={Drafts} />
      <Route path="/orders" component={Orders} />
      <Route path="/paid" component={PaidOrders} />
      <Route path="/dishes" component={Dishes} />
      <Route path="/expenses" component={Expenses} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
