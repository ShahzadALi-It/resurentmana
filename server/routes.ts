import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { randomUUID } from "crypto";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === DISHES ===
  app.get(api.dishes.list.path, async (req, res) => {
    const dishes = await storage.getDishes();
    res.json(dishes);
  });

  app.get(api.dishes.get.path, async (req, res) => {
    const dish = await storage.getDish(Number(req.params.id));
    if (!dish) return res.status(404).json({ message: "Dish not found" });
    res.json(dish);
  });

  app.post(api.dishes.create.path, async (req, res) => {
    try {
      const input = api.dishes.create.input.parse(req.body);
      const dish = await storage.createDish(input);
      res.status(201).json(dish);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: "Validation error" });
      throw err;
    }
  });

  app.put(api.dishes.update.path, async (req, res) => {
    const dish = await storage.updateDish(Number(req.params.id), req.body);
    res.json(dish);
  });

  app.delete(api.dishes.delete.path, async (req, res) => {
    await storage.deleteDish(Number(req.params.id));
    res.status(204).send();
  });

  // === ORDERS ===
  app.get(api.orders.list.path, async (req, res) => {
    const filters = {
        status: req.query.status as string | undefined,
        dateFrom: req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined,
        dateTo: req.query.dateTo ? new Date(req.query.dateTo as string) : undefined
    };
    const orders = await storage.getOrders(filters);
    res.json(orders);
  });

  app.get(api.orders.get.path, async (req, res) => {
    const order = await storage.getOrder(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  });

  app.post(api.orders.create.path, async (req, res) => {
    try {
      const input = api.orders.create.input.parse(req.body);
      
      // Calculate totals and snapshot items
      let totalAmount = 0;
      const orderItems = [];

      for (const item of input.items) {
        const dish = await storage.getDish(item.dishId);
        if (!dish) throw new Error(`Dish ${item.dishId} not found`);
        
        const price = dish.price;
        totalAmount += price * item.quantity;
        
        orderItems.push({
          orderId: "", // Set in storage
          dishId: dish.id,
          quantity: item.quantity,
          price: price,
          name: dish.name
        });
      }

      const orderData = {
        id: randomUUID(),
        tableNumber: input.tableNumber,
        status: "draft",
        totalAmount,
        paidAmount: 0,
        paymentMethod: null
      };

      const order = await storage.createOrder(orderData, orderItems);
      res.status(201).json(order);
    } catch (err) {
        console.error(err);
      if (err instanceof z.ZodError) return res.status(400).json({ message: "Validation error" });
      res.status(500).json({ message: (err as Error).message });
    }
  });

  app.patch(api.orders.updateStatus.path, async (req, res) => {
    try {
      const { status, paidAmount, paymentMethod } = api.orders.updateStatus.input.parse(req.body);
      const order = await storage.updateOrderStatus(req.params.id, status, paidAmount, paymentMethod);
      res.json(order);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: "Validation error" });
      throw err;
    }
  });

  app.put(api.orders.updateItems.path, async (req, res) => {
      try {
          const input = api.orders.updateItems.input.parse(req.body);
          
          const orderItems = [];
          for (const item of input.items) {
              const dish = await storage.getDish(item.dishId);
              if (!dish) throw new Error(`Dish ${item.dishId} not found`);
              
              orderItems.push({
                  orderId: req.params.id,
                  dishId: dish.id,
                  quantity: item.quantity,
                  price: dish.price,
                  name: dish.name
              });
          }

          const order = await storage.updateOrderItems(req.params.id, orderItems);
          res.json(order);
      } catch (err) {
          if (err instanceof z.ZodError) return res.status(400).json({ message: "Validation error" });
          res.status(500).json({ message: (err as Error).message });
      }
  });

  // === EXPENSES ===
  app.get(api.expenses.list.path, async (req, res) => {
    const expenses = await storage.getExpenses();
    res.json(expenses);
  });

  app.post(api.expenses.create.path, async (req, res) => {
    try {
      const input = api.expenses.create.input.parse({
          ...req.body,
          amount: Number(req.body.amount), // Coerce
          date: req.body.date ? new Date(req.body.date) : new Date()
      });
      const expense = await storage.createExpense(input);
      res.status(201).json(expense);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: "Validation error" });
      throw err;
    }
  });

  app.delete(api.expenses.delete.path, async (req, res) => {
      await storage.deleteExpense(Number(req.params.id));
      res.status(204).send();
  });

  // === SETTINGS ===
  app.get(api.settings.getSidebar.path, async (req, res) => {
    const settings = await storage.getSidebarSettings();
    res.json(settings);
  });

  app.patch(api.settings.updateSidebar.path, async (req, res) => {
    try {
      const { isVisible } = api.settings.updateSidebar.input.parse(req.body);
      await storage.updateSidebarSetting(Number(req.params.id), isVisible);
      res.json({ success: true });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: "Validation error" });
      throw err;
    }
  });

  // === STATS ===
  app.get(api.stats.get.path, async (req, res) => {
    // For now, simple totals. Advanced aggregation can be added later.
    const totals = await storage.getStats();
    
    // Mocking timeframe breakdowns for now as they require complex SQL queries
    // In a real app, we'd implement getDailyStats, getWeeklyStats in storage
    const response = {
      daily: { earnings: 0, expenses: 0, orders: 0 },
      weekly: { earnings: 0, expenses: 0, orders: 0 },
      monthly: { earnings: 0, expenses: 0, orders: 0 },
      total: { 
          earnings: totals.earnings, 
          expenses: totals.expenses, 
          net: totals.earnings - totals.expenses 
      }
    };
    
    res.json(response);
  });

  // Seed Data Endpoint (Auto-run logic could be added here)
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
    const dishesList = await storage.getDishes();
    if (dishesList.length === 0) {
        console.log("Seeding database...");
        await storage.createDish({ name: "Burger", price: 12.50, description: "Classic cheeseburger", category: "Mains", active: true, imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500" });
        await storage.createDish({ name: "Fries", price: 4.00, description: "Crispy golden fries", category: "Sides", active: true, imageUrl: "https://images.unsplash.com/photo-1573080496987-8198cb147a71?w=500" });
        await storage.createDish({ name: "Soda", price: 2.50, description: "Coke, Sprite, Fanta", category: "Drinks", active: true, imageUrl: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500" });
        await storage.createDish({ name: "Steak", price: 28.00, description: "Ribeye 10oz", category: "Mains", active: true, imageUrl: "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=500" });
        await storage.createDish({ name: "Salad", price: 9.00, description: "Caesar salad", category: "Starters", active: true, imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500" });
        
        await storage.createExpense({ title: "Vegetables", category: "Supplies", amount: 150.00, date: new Date(), notes: "Weekly veg delivery" });
        await storage.createExpense({ title: "Electricity", category: "Utilities", amount: 200.00, date: new Date(), notes: "January bill" });
    }
}
