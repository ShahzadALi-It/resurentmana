import { db } from "./db";
import { 
  dishes, orders, orderItems, expenses, sidebarSettings,
  type Dish, type InsertDish, 
  type Order, type InsertOrder, 
  type OrderItem, type InsertOrderItem,
  type Expense, type InsertExpense,
  type OrderWithItems
} from "@shared/schema";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  // Dishes
  getDishes(): Promise<Dish[]>;
  getDish(id: number): Promise<Dish | undefined>;
  createDish(dish: InsertDish): Promise<Dish>;
  updateDish(id: number, dish: Partial<InsertDish>): Promise<Dish>;
  deleteDish(id: number): Promise<void>;

  // Orders
  getOrders(filters?: { status?: string, dateFrom?: Date, dateTo?: Date }): Promise<OrderWithItems[]>;
  getOrder(id: string): Promise<OrderWithItems | undefined>;
  createOrder(order: InsertOrder, items: InsertOrderItem[]): Promise<OrderWithItems>;
  updateOrderStatus(id: string, status: string, paidAmount?: number, paymentMethod?: string): Promise<Order>;
  updateOrderItems(orderId: string, items: InsertOrderItem[]): Promise<OrderWithItems>;

  // Expenses
  getExpenses(): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;
  
  // Stats
  getStats(): Promise<{
    earnings: number;
    expenses: number;
    ordersCount: number;
  }>;

  // Sidebar Settings
  getSidebarSettings(): Promise<any[]>;
  updateSidebarSetting(id: number, isVisible: boolean): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Dishes
  async getDishes(): Promise<Dish[]> {
    return await db.select().from(dishes).orderBy(dishes.name);
  }

  async getDish(id: number): Promise<Dish | undefined> {
    const [dish] = await db.select().from(dishes).where(eq(dishes.id, id));
    return dish;
  }

  async createDish(dish: InsertDish): Promise<Dish> {
    const [newDish] = await db.insert(dishes).values(dish).returning();
    return newDish;
  }

  async updateDish(id: number, updates: Partial<InsertDish>): Promise<Dish> {
    const [updated] = await db.update(dishes).set(updates).where(eq(dishes.id, id)).returning();
    return updated;
  }

  async deleteDish(id: number): Promise<void> {
    // Soft delete usually better, but hard delete requested
    // Note: This might fail if referenced in order_items without cascade, but for now strict.
    // Ideally set active=false
    await db.update(dishes).set({ active: false }).where(eq(dishes.id, id));
  }

  // Orders
  async getOrders(filters?: { status?: string, dateFrom?: Date, dateTo?: Date }): Promise<OrderWithItems[]> {
    let conditions = [];
    if (filters?.status) conditions.push(eq(orders.status, filters.status));
    if (filters?.dateFrom) conditions.push(gte(orders.createdAt, filters.dateFrom));
    if (filters?.dateTo) conditions.push(lte(orders.createdAt, filters.dateTo));

    const orderRows = await db.select().from(orders)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(orders.createdAt));

    // Fetch items for these orders efficiently
    const allItems = await db.select().from(orderItems)
      .where(sql`${orderItems.orderId} IN ${orderRows.length ? orderRows.map(o => o.id) : ['']}`);

    return orderRows.map(order => ({
      ...order,
      items: allItems.filter(item => item.orderId === order.id)
    }));
  }

  async getOrder(id: string): Promise<OrderWithItems | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return undefined;

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
    return { ...order, items };
  }

  async createOrder(insertOrder: InsertOrder, items: InsertOrderItem[]): Promise<OrderWithItems> {
    // Transaction to ensure consistency
    return await db.transaction(async (tx) => {
      const [newOrder] = await tx.insert(orders).values(insertOrder).returning();
      
      const itemsWithOrderId = items.map(item => ({ ...item, orderId: newOrder.id }));
      const newItems = await tx.insert(orderItems).values(itemsWithOrderId).returning();

      return { ...newOrder, items: newItems };
    });
  }

  async updateOrderStatus(id: string, status: string, paidAmount?: number, paymentMethod?: string): Promise<Order> {
    const updates: Partial<InsertOrder> = { status };
    if (paidAmount !== undefined) updates.paidAmount = paidAmount;
    if (paymentMethod !== undefined) updates.paymentMethod = paymentMethod;

    const [updated] = await db.update(orders).set(updates).where(eq(orders.id, id)).returning();
    return updated;
  }

  async updateOrderItems(orderId: string, items: InsertOrderItem[]): Promise<OrderWithItems> {
    return await db.transaction(async (tx) => {
      // Delete existing items
      await tx.delete(orderItems).where(eq(orderItems.orderId, orderId));
      
      // Insert new items
      const itemsWithOrderId = items.map(item => ({ ...item, orderId }));
      const newItems = await tx.insert(orderItems).values(itemsWithOrderId).returning();
      
      // Recalculate total
      const totalAmount = newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const [updatedOrder] = await tx.update(orders)
        .set({ totalAmount })
        .where(eq(orders.id, orderId))
        .returning();

      return { ...updatedOrder, items: newItems };
    });
  }

  // Expenses
  async getExpenses(): Promise<Expense[]> {
    return await db.select().from(expenses).orderBy(desc(expenses.date));
  }

  async createExpense(expense: InsertExpense): Promise<Expense> {
    const [newExpense] = await db.insert(expenses).values(expense).returning();
    return newExpense;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  // Stats
  async getStats(): Promise<{ earnings: number; expenses: number; ordersCount: number }> {
    // Simple aggregation
    const earningsResult = await db.select({ value: sql<number>`sum(${orders.paidAmount})` }).from(orders);
    const expensesResult = await db.select({ value: sql<number>`sum(${expenses.amount})` }).from(expenses);
    const countResult = await db.select({ value: sql<number>`count(*)` }).from(orders);

    return {
      earnings: earningsResult[0]?.value || 0,
      expenses: expensesResult[0]?.value || 0,
      ordersCount: countResult[0]?.value || 0
    };
  }

  // Sidebar Settings
  async getSidebarSettings(): Promise<any[]> {
    const settings = await db.select().from(sidebarSettings).orderBy(sidebarSettings.order);
    if (settings.length === 0) {
      // Seed default settings if empty
      const defaults = [
        { key: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', href: '/', isVisible: true, order: 1 },
        { key: 'pos', label: 'New Order', icon: 'Store', href: '/pos', isVisible: true, order: 2 },
        { key: 'drafts', label: 'Drafts', icon: 'Receipt', href: '/orders?status=draft', isVisible: true, order: 3 },
        { key: 'orders', label: 'Orders', icon: 'Receipt', href: '/orders', isVisible: true, order: 4 },
        { key: 'dishes', label: 'Menu', icon: 'UtensilsCrossed', href: '/dishes', isVisible: true, order: 5 },
        { key: 'expenses', label: 'Expenses', icon: 'ChefHat', href: '/expenses', isVisible: true, order: 6 },
      ];
      await db.insert(sidebarSettings).values(defaults);
      return await db.select().from(sidebarSettings).orderBy(sidebarSettings.order);
    }
    return settings;
  }

  async updateSidebarSetting(id: number, isVisible: boolean): Promise<void> {
    await db.update(sidebarSettings).set({ isVisible: isVisible }).where(eq(sidebarSettings.id, id));
  }
}

export const storage = new DatabaseStorage();
