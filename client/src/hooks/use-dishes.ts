import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, errorSchemas } from "@shared/routes";
import { type InsertDish, type Dish } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

export function useDishes() {
  return useQuery({
    queryKey: [api.dishes.list.path],
    queryFn: async () => {
      const res = await fetch(api.dishes.list.path);
      if (!res.ok) throw new Error("Failed to fetch dishes");
      return api.dishes.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateDish() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertDish) => {
      const validated = api.dishes.create.input.parse(data);
      const res = await fetch(api.dishes.create.path, {
        method: api.dishes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        if (res.status === 400) {
           const error = errorSchemas.validation.parse(await res.json());
           throw new Error(error.message);
        }
        throw new Error("Failed to create dish");
      }
      return api.dishes.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.dishes.list.path] });
      toast({ title: "Success", description: "Dish created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useUpdateDish() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertDish>) => {
      const validated = api.dishes.update.input.parse(data);
      const url = buildUrl(api.dishes.update.path, { id });
      const res = await fetch(url, {
        method: api.dishes.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
      });

      if (!res.ok) throw new Error("Failed to update dish");
      return api.dishes.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.dishes.list.path] });
      toast({ title: "Success", description: "Dish updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useDeleteDish() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.dishes.delete.path, { id });
      const res = await fetch(url, { method: api.dishes.delete.method });
      if (!res.ok) throw new Error("Failed to delete dish");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.dishes.list.path] });
      toast({ title: "Success", description: "Dish deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}
