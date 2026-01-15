import { pgTable, text, serial, integer, boolean, timestamp, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// === TABLE DEFINITIONS ===

export const dishes = pgTable("dishes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  price: doublePrecision("price").notNull(),
  active: boolean("active").default(true).notNull(),
  imageUrl: text("image_url"),
  category: text("category").default("Main"), // Simple categorization
});

export const orders = pgTable("orders", {
  id: text("id").primaryKey(), // UUID
  tableNumber: text("table_number"),
  status: text("status").notNull().default("draft"), // draft, confirmed, paid
  totalAmount: doublePrecision("total_amount").notNull().default(0),
  paidAmount: doublePrecision("paid_amount").notNull().default(0),
  paymentMethod: text("payment_method"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: text("order_id").notNull(),
  dishId: integer("dish_id").notNull(),
  quantity: integer("quantity").notNull(),
  price: doublePrecision("price").notNull(), // Price at time of order
  name: text("name").notNull(), // Name at time of order
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  amount: doublePrecision("amount").notNull(),
  date: timestamp("date").defaultNow().notNull(),
  notes: text("notes"),
});

export const sidebarSettings = pgTable("sidebar_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(), // e.g., 'dashboard', 'pos', etc.
  label: text("label").notNull(),
  icon: text("icon").notNull(),
  href: text("href").notNull(),
  isVisible: boolean("is_visible").default(true).notNull(),
  order: integer("order").default(0).notNull(),
});

// === RELATIONS ===

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  dish: one(dishes, {
    fields: [orderItems.dishId],
    references: [dishes.id],
  }),
}));

// === SCHEMAS ===

export const insertDishSchema = createInsertSchema(dishes).omit({ id: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ createdAt: true });
export const insertOrderItemSchema = createInsertSchema(orderItems).omit({ id: true });
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true });

// === EXPLICIT TYPES ===

export type Dish = typeof dishes.$inferSelect;
export type InsertDish = z.infer<typeof insertDishSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;

// Composite type for fetching orders with items
export type OrderWithItems = Order & { items: OrderItem[] };
