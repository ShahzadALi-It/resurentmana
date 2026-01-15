import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useDishes, useCreateDish, useDeleteDish, useUpdateDish } from "@/hooks/use-dishes";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Trash2, Image as ImageIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDishSchema } from "@shared/schema";
import { z } from "zod";

const formSchema = insertDishSchema.extend({
  price: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof formSchema>;

export default function Dishes() {
  const { data: dishes, isLoading } = useDishes();
  const createDish = useCreateDish();
  const updateDish = useUpdateDish();
  const deleteDish = useDeleteDish();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<number | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      category: "Main",
      imageUrl: "",
      active: true,
    },
  });

  const onSubmit = async (data: FormValues) => {
    try {
      if (editingDish) {
        await updateDish.mutateAsync({ id: editingDish, ...data });
      } else {
        await createDish.mutateAsync(data);
      }
      setIsDialogOpen(false);
      form.reset();
      setEditingDish(null);
    } catch (error) {
      // Error handled by hook
    }
  };

  const handleEdit = (dish: any) => {
    form.reset({
      name: dish.name,
      description: dish.description || "",
      price: dish.price,
      category: dish.category || "Main",
      imageUrl: dish.imageUrl || "",
      active: dish.active,
    });
    setEditingDish(dish.id);
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    form.reset({
      name: "",
      description: "",
      price: 0,
      category: "Main",
      imageUrl: "",
      active: true,
    });
    setEditingDish(null);
  };

  if (isLoading) return <Layout>Loading...</Layout>;

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold font-display">Menu Management</h1>
          <p className="text-muted-foreground">Create and modify dishes</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleAddNew} className="gap-2 shadow-lg shadow-primary/25">
              <Plus className="w-4 h-4" /> Add Dish
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingDish ? "Edit Dish" : "Create New Dish"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Dish Name</Label>
                  <Input {...form.register("name")} placeholder="e.g. Truffle Burger" />
                  {form.formState.errors.name && <p className="text-red-500 text-xs">{form.formState.errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Price ($)</Label>
                  <Input type="number" step="0.01" {...form.register("price")} />
                  {form.formState.errors.price && <p className="text-red-500 text-xs">{form.formState.errors.price.message}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Category</Label>
                <Select 
                  onValueChange={(val) => form.setValue("category", val)} 
                  defaultValue={form.getValues("category") || "Main"}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Main">Main</SelectItem>
                    <SelectItem value="Appetizer">Appetizer</SelectItem>
                    <SelectItem value="Dessert">Dessert</SelectItem>
                    <SelectItem value="Beverage">Beverage</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea {...form.register("description")} placeholder="Ingredients, allergens..." />
              </div>

              <div className="space-y-2">
                <Label>Image URL (Optional)</Label>
                <div className="flex gap-2">
                  <Input {...form.register("imageUrl")} placeholder="https://..." value={form.watch("imageUrl") || ""} />
                  <Button type="button" variant="outline" size="icon">
                    <ImageIcon className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch 
                  checked={form.watch("active")}
                  onCheckedChange={(checked) => form.setValue("active", checked)}
                />
                <Label>Available (Active)</Label>
              </div>

              <DialogFooter>
                 <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                 <Button type="submit" disabled={createDish.isPending || updateDish.isPending}>
                   {editingDish ? "Update Dish" : "Create Dish"}
                 </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {dishes?.map((dish: any) => (
          <div key={dish.id} className="group bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300">
            <div className="aspect-video bg-secondary relative overflow-hidden">
               {dish.imageUrl ? (
                 <img src={dish.imageUrl} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
               ) : (
                 <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                   No Image
                 </div>
               )}
               <div className="absolute top-2 right-2">
                 <span className={`px-2 py-1 rounded-full text-xs font-bold ${dish.active ? 'bg-green-500/90 text-white' : 'bg-red-500/90 text-white'}`}>
                   {dish.active ? 'Active' : 'Inactive'}
                 </span>
               </div>
            </div>
            <div className="p-4">
               <div className="flex justify-between items-start mb-2">
                 <div>
                   <h3 className="font-bold text-lg">{dish.name}</h3>
                   <p className="text-xs text-muted-foreground uppercase tracking-wider">{dish.category}</p>
                 </div>
                 <span className="font-bold text-primary text-lg">${dish.price.toFixed(2)}</span>
               </div>
               <p className="text-sm text-muted-foreground line-clamp-2 mb-4 h-10">
                 {dish.description || "No description provided."}
               </p>
               
               <div className="flex gap-2 pt-4 border-t border-border">
                 <Button variant="outline" className="flex-1" onClick={() => handleEdit(dish)}>
                   <Pencil className="w-4 h-4 mr-2" /> Edit
                 </Button>
                 <Button 
                    variant="ghost" 
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => {
                      if (confirm("Are you sure you want to delete this dish?")) {
                        deleteDish.mutate(dish.id);
                      }
                    }}
                  >
                   <Trash2 className="w-4 h-4" />
                 </Button>
               </div>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
}
