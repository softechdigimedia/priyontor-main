import { z } from "zod";


const docket = z.string().regex(/^\d{10}$/, "Docket number must be 10 digits");
const pinCode = z.string().regex(/^\d{6}$/, "Pin code must be 6 digits");

export const createDeliverySchema = z.object({
  body: z.object({
    order_id: z.string().uuid(),
    provider: z.string().min(2).default("sequel_247"),
    shipment: z.record(z.string(), z.any()).optional().default({})
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});



export const getDeliverySchema = z.object({
  body: z.object({}).optional(),
  query: z.object({}).optional(),
  params: z.object({ orderId: z.string().uuid() }),
});

export const createAddressSchema = z.object({
  body: z.object({
    address_type: z.enum(["Business", "Residential"]),
    address_short_code: z.string().min(1),
    nature_of_address: z.string().min(1),
    gst_in: z.string().min(1),
    business_entity_name: z.string().min(1),
    address_line1: z.string().min(1).max(200),
    address_line2: z.string().min(1).max(200),
    pinCode,
    auth_receiver_name: z.string().min(1),
    auth_receiver_phone: z.string().regex(/^\d{10}$/, "Phone number must be 10 digits"),
    auth_receiver_email: z.email()
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});


export const searchAddressSchema = z.object({
  body: z.object({ keyword: z.string().min(1) }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const serviceabilitySchema = z.object({
  body: z.object({ pin_code: pinCode }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const calculateEDDSchema = z.object({
  body: z.object({
    origin_pincode: pinCode,
    destination_pincode: pinCode,
    pickup_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pickup date must use YYYY-MM-DD format")
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const cancelShipmentSchema = z.object({
  body: z.object({ docket, cancelReason: z.string().min(1) }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const podSchema = z.object({
  body: z.object({
    requestType: z.enum(["docket", "date"]),
    dockets: z.array(docket).optional(),
    fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
  }).superRefine((body, ctx) => {
    if (body.requestType === "docket" && (!body.dockets || body.dockets.length === 0)) {
      ctx.addIssue({ code: "custom", path: ["dockets"], message: "At least one docket is required" });
    }
    if (body.requestType === "date" && (!body.fromDate || !body.toDate)) {
      ctx.addIssue({ code: "custom", path: ["fromDate"], message: "fromDate and toDate are required for date requests" });
    }
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const trackSchema = z.object({
  body: z.object({ docket }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const trackMultipleSchema = z.object({
  body: z.object({ dockets: z.array(docket).min(1) }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const deliveryWebhookSchema = z.object({
  body: z.object({
    provider_order_id: z.string().optional(),
    docket_no: z.string().optional(),
    docket: z.string().optional(),
    status: z.string().optional(),
    event: z.string().optional(),
    tracking: z.array(z.record(z.string(), z.any())).optional()
  }).passthrough(), 
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const shippingQuoteSchema = z.object({
  body: z.object({
    pincode: z.string().regex(/^\d{6}$/, "Pincode must be 6 digits"),
    orderValue: z.number().nonnegative()
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});