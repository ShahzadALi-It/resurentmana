import { z } from "zod";
import { insertDishSchema, insertOrderSchema, insertExpenseSchema, dishes, orders, expenses, orderItems } from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// Custom schema for creating an order with items
export const createOrderSchema = z.object({
  customerName: z.string().optional(),
  tableNumber: z.string().optional(),
  status: z.enum(["draft", "confirmed", "paid"]).optional(),
  items: z.array(z.object({
    dishId: z.number(),
    quantity: z.number().min(1)
  })).min(1, "Order must have at least one item")
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["draft", "confirmed", "paid"]),
  paidAmount: z.number().optional(),
  paymentMethod: z.string().optional()
});

export const api = {
  dishes: {
    list: {
      method: "GET" as const,
      path: "/api/dishes",
      responses: {
        200: z.array(z.custom<typeof dishes.$inferSelect>())
      }
    },
    get: {
      method: "GET" as const,
      path: "/api/dishes/:id",
      responses: {
        200: z.custom<typeof dishes.$inferSelect>(),
        404: errorSchemas.notFound
      }
    },
    create: {
      method: "POST" as const,
      path: "/api/dishes",
      input: insertDishSchema,
      responses: {
        201: z.custom<typeof dishes.$inferSelect>(),
        400: errorSchemas.validation
      }
    },
    update: {
      method: "PUT" as const,
      path: "/api/dishes/:id",
      input: insertDishSchema.partial(),
      responses: {
        200: z.custom<typeof dishes.$inferSelect>(),
        404: errorSchemas.notFound
      }
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/dishes/:id",
      responses: {
        204: z.void(),
        404: errorSchemas.notFound
      }
    }
  },
  orders: {
    list: {
      method: "GET" as const,
      path: "/api/orders",
      input: z.object({
        status: z.string().optional(),
        dateFrom: z.string().optional(),
        dateTo: z.string().optional()
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof orders.$inferSelect & { items: typeof orderItems.$inferSelect[] }>())
      }
    },
    get: {
      method: "GET" as const,
      path: "/api/orders/:id",
      responses: {
        200: z.custom<typeof orders.$inferSelect & { items: typeof orderItems.$inferSelect[] }>(),
        404: errorSchemas.notFound
      }
    },
    create: {
      method: "POST" as const,
      path: "/api/orders",
      input: createOrderSchema,
      responses: {
        201: z.custom<typeof orders.$inferSelect & { items: typeof orderItems.$inferSelect[] }>()
      }
    },
    updateStatus: {
      method: "PATCH" as const,
      path: "/api/orders/:id/status",
      input: updateOrderStatusSchema,
      responses: {
        200: z.custom<typeof orders.$inferSelect>(),
        404: errorSchemas.notFound
      }
    },
    updateItems: {
        method: "PUT" as const,
        path: "/api/orders/:id/items",
        input: z.object({
            items: z.array(z.object({
                dishId: z.number(),
                quantity: z.number().min(1)
            }))
        }),
        responses: {
            200: z.custom<typeof orders.$inferSelect & { items: typeof orderItems.$inferSelect[] }>()
        }
    }
  },
  expenses: {
    list: {
      method: "GET" as const,
      path: "/api/expenses",
      responses: {
        200: z.array(z.custom<typeof expenses.$inferSelect>())
      }
    },
    create: {
      method: "POST" as const,
      path: "/api/expenses",
      input: insertExpenseSchema,
      responses: {
        201: z.custom<typeof expenses.$inferSelect>()
      }
    },
    delete: {
        method: "DELETE" as const,
        path: "/api/expenses/:id",
        responses: {
            204: z.void()
        }
    }
  },
  settings: {
    get: {
      method: "GET" as const,
      path: "/api/settings",
      responses: {
        200: z.object({
          id: z.number(),
          businessName: z.string(),
          businessAddress: z.string(),
          receiptTerms: z.string()
        })
      }
    },
    update: {
      method: "PATCH" as const,
      path: "/api/settings",
      input: z.object({
        businessName: z.string().optional(),
        businessAddress: z.string().optional(),
        receiptTerms: z.string().optional()
      }),
      responses: {
        200: z.any()
      }
    }
  },
  stats: {
    get: {
      method: "GET" as const,
      path: "/api/stats",
      responses: {
        200: z.object({
          daily: z.object({ earnings: z.number(), expenses: z.number(), orders: z.number() }),
          weekly: z.object({ earnings: z.number(), expenses: z.number(), orders: z.number() }),
          monthly: z.object({ earnings: z.number(), expenses: z.number(), orders: z.number() }),
          total: z.object({ earnings: z.number(), expenses: z.number(), net: z.number() })
        })
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
