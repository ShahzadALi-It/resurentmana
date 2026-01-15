import { Layout } from "@/components/Layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { queryClient } from "@/lib/queryClient";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { 
  LayoutDashboard, 
  Store, 
  Receipt, 
  UtensilsCrossed, 
  ChefHat 
} from "lucide-react";

const ICON_MAP: Record<string, any> = {
  LayoutDashboard,
  Store,
  Receipt,
  UtensilsCrossed,
  ChefHat
};

export default function Settings() {
  const { data: settings, isLoading } = useQuery({
    queryKey: [api.settings.getSidebar.path],
    initialData: [],
  });

  const updateSetting = useMutation({
    mutationFn: async ({ id, isVisible }: { id: number; isVisible: boolean }) => {
      const res = await fetch(buildUrl(api.settings.updateSidebar.path, { id }), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.settings.getSidebar.path] });
    },
  });

  if (isLoading) return <Layout>Loading...</Layout>;

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-display">Settings</h1>
        <p className="text-muted-foreground">Manage your application preferences</p>
      </div>

      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Sidebar Navigation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm text-muted-foreground mb-4">
              Select which pages should be visible in the sidebar navigation.
            </p>
            {Array.isArray(settings) && settings.map((item: any) => {
              const Icon = ICON_MAP[item.icon] || LayoutDashboard;
              return (
                <div key={item.id} className="flex items-center justify-between p-3 border rounded-xl bg-secondary/20">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-background rounded-lg border">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <Label className="font-bold">{item.label}</Label>
                      <p className="text-xs text-muted-foreground">{item.href}</p>
                    </div>
                  </div>
                  <Switch 
                    checked={item.isVisible}
                    onCheckedChange={(checked) => updateSetting.mutate({ id: item.id, isVisible: checked })}
                  />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
