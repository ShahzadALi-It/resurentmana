import { Sidebar, MobileNav } from "./Sidebar";
import { Toaster } from "@/components/ui/toaster";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background font-sans text-foreground pb-20 md:pb-0">
      <Sidebar />
      <main className="md:pl-64 min-h-screen transition-all duration-300 ease-in-out">
        <div className="container max-w-7xl mx-auto p-4 md:p-8 animate-in">
          {children}
        </div>
      </main>
      <MobileNav />
      <Toaster />
    </div>
  );
}
