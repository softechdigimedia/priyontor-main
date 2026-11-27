import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    paymentMethod: z.enum(['razorpay', 'cod']),
    shippingMethod: z.enum(['india-courier', 'worldwide-courier', 'kolkata-store-pickup']).optional(),
    couponCode: z.string().trim().max(50).optional(),
    items: z.array(z.object({
      productId: z.string().min(2).max(120),
      quantity: z.number().int().positive().max(20),
      unitPrice: z.number().positive(),
      selectedSize: z.string().max(80).optional(),
      colorway: z.string().max(120).optional(),
      pleatArchitecture: z.enum(['traditional', 'pre-pleated']).optional(),
      fallPico: z.boolean().optional(),
      blouseTailoring: z.boolean().optional(),
    })).min(1).max(30),
    shippingAddress: z.object({
      name: z.string().min(2).max(120),
      email: z.string().email().max(254).optional(),
      phone: z.string().min(7).max(24),
      address: z.string().min(4).max(500),
      city: z.string().min(2).max(100),
      state: z.string().min(2).max(100),
      pincode: z.string().min(3).max(12),
      country: z.string().max(80).optional(),
    }),
  }),
});
