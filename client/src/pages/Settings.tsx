import { Layout } from "@/components/Layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function Settings() {
  const { toast } = useToast();
  const { data: settings, isLoading } = useQuery<any>({
    queryKey: [api.settings.get?.path || "/api/settings"],
  });

  const form = useForm({
    defaultValues: {
      businessName: "",
      businessAddress: "",
      receiptTerms: "",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        businessName: settings.businessName || "",
        businessAddress: settings.businessAddress || "",
        receiptTerms: settings.receiptTerms || "",
      });
    }
  }, [settings, form]);

  const updateSettings = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("PATCH", api.settings.update?.path || "/api/settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.settings.get?.path || "/api/settings"] });
      toast({
        title: "Settings updated",
        description: "Business information and receipt terms have been saved.",
      });
    },
  });

  if (isLoading) return <Layout>Loading...</Layout>;

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-display">Settings</h1>
        <p className="text-muted-foreground">Manage business details and receipt preferences</p>
      </div>

      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Business Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit((data) => updateSettings.mutate(data))} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="businessName">Business Name</Label>
                <Input 
                  id="businessName" 
                  {...form.register("businessName")} 
                  placeholder="e.g. Gourmet Restaurant"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessAddress">Business Address</Label>
                <Input 
                  id="businessAddress" 
                  {...form.register("businessAddress")} 
                  placeholder="e.g. 123 Culinary Ave, Food City"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="receiptTerms">Receipt Terms & Conditions</Label>
                <Textarea 
                  id="receiptTerms" 
                  {...form.register("receiptTerms")} 
                  placeholder="e.g. All sales are final. Thank you for visiting!"
                  rows={5}
                />
              </div>

              <Button type="submit" disabled={updateSettings.isPending}>
                {updateSettings.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}