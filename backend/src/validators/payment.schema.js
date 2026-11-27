import { z } from "zod";

export const createRazorpayOrderSchema = z.object({
  body: z.object({
    orderId: z.uuid(),
    amount: z.number().positive().max(1_000_000),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});
