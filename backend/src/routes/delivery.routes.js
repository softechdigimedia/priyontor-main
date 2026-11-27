import express from "express";
import { requireAuth } from "../lib/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { calculateShippingCharge } from "../services/shipping.service.js";
import { shippingQuoteSchema } from "../validators/delivery.schema.js";
import {
  calculateEDD,
  cancelShipment,
  checkServiceability,
  createAddress,
  createShipment,
  downloadPOD,
  getDeliveryByOrderId,
  searchAddress,
  trackMultipleShipments,
  trackShipment,
  syncTrackingResponse
} from "../services/delivery.service.js";
import {
  calculateEDDSchema,
  cancelShipmentSchema,
  createAddressSchema,
  createDeliverySchema,
  getDeliverySchema,
  podSchema,
  searchAddressSchema,
  serviceabilitySchema,
  trackMultipleSchema,
  trackSchema
} from "../validators/delivery.schema.js";

const router = express.Router();

router.post("/shipments", requireAuth, validateRequest(createDeliverySchema), asyncHandler(async (req, res) => {
  const { order_id, provider, shipment } = req.body;
  const data = await createShipment(order_id, provider, shipment);
  res.status(201).json(data);
}));

router.post("/addresses", requireAuth, validateRequest(createAddressSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await createAddress(req.body));
}));

router.post("/addresses/search", requireAuth, validateRequest(searchAddressSchema), asyncHandler(async (req, res) => {
  res.json(await searchAddress(req.body.keyword));
}));

router.post("/serviceability", requireAuth, validateRequest(serviceabilitySchema), asyncHandler(async (req, res) => {
  res.json(await checkServiceability(req.body.pin_code));
}));

router.post("/edd", requireAuth, validateRequest(calculateEDDSchema), asyncHandler(async (req, res) => {
  res.json(await calculateEDD(req.body));
}));

router.post("/cancel", requireAuth, validateRequest(cancelShipmentSchema), asyncHandler(async (req, res) => {
  res.json(await cancelShipment(req.body.docket, req.body.cancelReason));
}));

router.post("/pod", requireAuth, validateRequest(podSchema), asyncHandler(async (req, res) => {
  res.json(await downloadPOD(req.body));
}));

router.post("/track", requireAuth, validateRequest(trackSchema), asyncHandler(async (req, res) => {
  res.json(await trackShipment(req.body.docket));
}));

router.post("/track-multiple", requireAuth, validateRequest(trackMultipleSchema), asyncHandler(async (req, res) => {
  res.json(await trackMultipleShipments(req.body.dockets));
}));

router.get("/:orderId", requireAuth, validateRequest(getDeliverySchema), asyncHandler(async (req, res) => {
  const data = await getDeliveryByOrderId(req.params.orderId);
  res.json({ data });
}));

// Webhook — no requireAuth (Sequel isn't a logged-in user), verified via bearer token instead
router.post("/webhook/sequel", express.json(), asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization || "";
  const expectedToken = process.env.SEQUEL_WEBHOOK_TOKEN;

  if (!expectedToken) {
    console.error("[sequel webhook] SEQUEL_WEBHOOK_TOKEN not configured");
    return res.status(500).json({ error: "Webhook not configured" });
  }

  if (authHeader !== `Bearer ${expectedToken}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Payload shape assumed to match trackShipment's `data` object
  // (docket_no, shipment_status, tracking[], etc.) — adjust once
  // Sequel confirms their actual push format.
  const shipment = req.body?.data || req.body;

  await syncTrackingResponse(shipment, req.body);

  res.status(200).json({ received: true });
}));

router.post("/shipping-quote", requireAuth, validateRequest(shippingQuoteSchema), asyncHandler(async (req, res) => {
  const { pincode, orderValue } = req.body;
  const result = calculateShippingCharge(pincode, orderValue);

  if (!result.serviceable) {
    return res.status(404).json({ error: "We don't have delivery zone data for this pincode." });
  }

  res.json(result);
}));




export default router;