import { v4 as uuid } from "uuid";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { sendEmail } from "../emails/email.service.js";
import { shipmentCreatedEmail } from "../emails/templates/shipmentCreated.js";

const DEFAULT_SHIPMENT_TYPE = "D&J";
const DEFAULT_SERVICE_TYPE = "valuable";
const DEFAULT_PICKUP_DATE = "Tomorrow";
const DEFAULT_PICKUP_TIME = "09:00-10:00";


const SEQUEL_STATUS_TO_ORDER_STATUS = {
  SCREATED: "processing",
  SPU: "shipped",
  SCHECKIN: "shipped",
  SLINREC: "shipped",
  SLINORIN: "shipped",
  SLINDEST: "shipped",
  SDELASN: "out_for_delivery",
  SDELVD: "delivered",
  SCANCELLED: "cancelled"
};

const SEQUEL_STATUS_TO_DELIVERY_STATUS = {
  SCREATED: "created",
  SPU: "picked_up",
  SCHECKIN: "in_transit",
  SLINREC: "in_transit",
  SLINORIN: "in_transit",
  SLINDEST: "in_transit",
  SDELASN: "out_for_delivery",
  SDELVD: "delivered",
  SCANCELLED: "cancelled"
};

function getProviderConfig() {
  return {
    baseUrl: process.env.DELIVERY_API_BASE_URL,
    token: process.env.DELIVERY_API_KEY,
    providerName: process.env.DELIVERY_PROVIDER_NAME || "sequel_247",
    defaultFromStoreCode: process.env.SEQUEL_FROM_STORE_CODE 
  };
}

export function isAutoShipmentConfigured() {
  const { baseUrl, token, defaultFromStoreCode } = getProviderConfig();
  return Boolean(baseUrl && token && defaultFromStoreCode);
}

function normalizeBooleanStatus(value) {
  return value === true || value === "true";
}

function compactObject(value) {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined));
}


function normalizeSequelTrackingStatus(codeOrStatus) {
  const key = String(codeOrStatus || "").trim().toUpperCase();
  return SEQUEL_STATUS_TO_DELIVERY_STATUS[key] || String(codeOrStatus || "created").toLowerCase();
}

function normalizeSequelOrderStatus(codeOrStatus) {
  const key = String(codeOrStatus || "").trim().toUpperCase();
  return SEQUEL_STATUS_TO_ORDER_STATUS[key] || null;
}

function parseSequelDate(value) {
  if (!value) return null;
  const str = String(value).trim();

  const ddmmyyyy = str.match(/^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}))?$/);
  if (ddmmyyyy) {
    const [, day, month, year, hour = "00", minute = "00"] = ddmmyyyy;
    return `${year}-${month}-${day}T${hour}:${minute}:00`;
  }

  const yyyymmdd = str.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})$/);
  if (yyyymmdd) {
    return `${yyyymmdd[1]}T${yyyymmdd[2]}`;
  }

  return null;
}

async function sequelPost(path, body) {
  const { baseUrl, token } = getProviderConfig();

  if (!baseUrl || !token) {
    return {
      status: "true",
      data: {},
      errorInfo: [],
      mock: true,
      message: "Mock Sequel response because SEQUEL_API_BASE_URL or SEQUEL_API_TOKEN is not configured"
    };
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, ...body })
  });

  const raw = await response.json().catch(() => ({}));

  if (!response.ok || !normalizeBooleanStatus(raw.status)) {
    const error = new Error(raw?.message || `Sequel request failed: ${path}`);
    error.statusCode = response.ok ? 422 : response.status;
    error.providerResponse = raw;
    throw error;
  }

  return raw;
}

function shipmentAddressFromShipping(shipping = {}, profile = {}) {
  const line1 = shipping.address || shipping.line1 || shipping.address_line1;
  const line2 = shipping.address2 || shipping.line2 || shipping.address_line2;
  return {
    consignee_name: shipping.name || shipping.consignee_name || profile?.full_name || "Customer",
    address_line1: String(line1 || "").slice(0, 50),
    address_line2: line2 ? String(line2).slice(0, 50) : undefined,
    pinCode: shipping.pincode || shipping.pinCode || shipping.postalCode || shipping.postal_code,
    auth_receiver_name: shipping.auth_receiver_name || shipping.name || profile?.full_name || "Customer",
    auth_receiver_phone: shipping.auth_receiver_phone || shipping.phone || profile?.phone
  };
}

async function loadOrderContext(orderId) {
  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders")
    .select("id, order_number, total_amount, created_at, user_id, shipping_address, payment_status")
    .eq("id", orderId)
    .single();

  if (orderError || !order) throw new Error("Order not found for delivery creation");

  const { data: items, error: itemsError } = await supabaseAdmin
    .from("order_items")
    .select("product_id, product_name, quantity, unit_price, total_price")
    .eq("order_id", orderId);

  if (itemsError) throw itemsError;

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("full_name, email, phone")
    .eq("user_id", order.user_id)
    .maybeSingle();

  return { order, items: items || [], profile: profile || null };
}

function buildShipmentPayload({ order, items, profile }, payload = {}) {
  const config = getProviderConfig();
  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0) || 1;
  const noOfPackages = payload.no_of_packages || String(payload.boxes?.length || itemCount);
  const invoices = payload.invoice || payload.invoices || [order.order_number];

  return compactObject({
    location: payload.location || "domestic",
    shipmentType: payload.shipmentType || DEFAULT_SHIPMENT_TYPE,
    serviceType: payload.serviceType || DEFAULT_SERVICE_TYPE,
    pickUpDate: payload.pickUpDate || DEFAULT_PICKUP_DATE,
    pickUpTime: payload.pickUpTime || DEFAULT_PICKUP_TIME,
    fromStoreCode: payload.fromStoreCode || config.defaultFromStoreCode,
    toAddress: payload.toAddress || shipmentAddressFromShipping(order.shipping_address, profile),
    net_weight: String(payload.net_weight || payload.netWeight || Math.max(1, itemCount)),
    gross_weight: String(payload.gross_weight || payload.grossWeight || Math.max(1, itemCount)),
    net_value: String(payload.net_value || payload.netValue || Math.round(Number(order.total_amount || 0))),
    codValue: payload.codValue,
    no_of_packages: String(noOfPackages),
    boxes: payload.boxes,
    invoice: invoices,
    remark: payload.remark || `Order ${order.order_number}`
  });
}


function normalizeShipmentResponse(raw) {
  const data = raw?.data || {};
  return {
    provider_order_id: data.brn || data.requestID || data.docketNumber || data.docket_number,
    tracking_number: data.docketNumber || data.docket_number,
    status: normalizeSequelTrackingStatus(data.shipment_status || "SCREATED"),
    estimated_delivery: parseSequelDate(data.estimated_delivery || data.estiimated_delivery || data.estimatedDelivery),
    awb_number: data.docketNumber || data.docket_number || null,
    raw
  };
}


export async function createShipment(orderId, provider = "sequel_247", payload = {}) {
  const { data: existing } = await supabaseAdmin
    .from("delivery_tracking")
    .select("id, tracking_number, provider_order_id, status")
    .eq("order_id", orderId)
    .maybeSingle();

  if (existing?.id) return existing;

  const context = await loadOrderContext(orderId);

 
  const requestPayload = buildShipmentPayload(context, payload);
  if (!requestPayload.fromStoreCode) {
    throw new Error("Sequel shipment creation requires fromStoreCode. Pass it in the shipment payload or set SEQUEL_FROM_STORE_CODE for automatic shipments.");
  }

  const raw = await sequelPost("/api/shipment/create", requestPayload);
  const shipment = normalizeShipmentResponse(raw);
  const statusHistory = [{ status: shipment.status, timestamp: new Date().toISOString(), source: "sequel_create_shipment" }];

  const { data, error } = await supabaseAdmin
    .from("delivery_tracking")
    .insert({
      id: uuid(),
      order_id: orderId,
      provider,
      status: shipment.status,
      tracking_number: shipment.tracking_number,
      awb_number: shipment.awb_number,
      provider_order_id: shipment.provider_order_id,
      estimated_delivery: shipment.estimated_delivery,
      provider_response: { request_payload: requestPayload, provider_response: shipment.raw, local_payload: payload },
      status_history: statusHistory
    })
    .select("id, tracking_number, awb_number, provider_order_id, status, estimated_delivery")
    .single();

  if (error) throw error;

  // ✅ Notify customer with docket number — non-fatal, same pattern as other emails.
  try {
    const { order, profile } = context;
    if (profile?.email) {
      await sendEmail({
        to: profile.email,
        userId: order.user_id,
        orderId,
        ...shipmentCreatedEmail({
          name: profile.full_name || "Customer",
          orderNumber: order.order_number,
          docketNumber: shipment.tracking_number,
          estimatedDelivery: shipment.estimated_delivery,
          docketPrintUrl: shipment.raw?.data?.docket_print || null
        })
      });
    } else {
      console.warn(`[createShipment] skipped shipment email for order ${orderId}: customer email not found`);
    }
  } catch (emailErr) {
    console.error("[createShipment] shipment email failed:", emailErr);
  }


  

  await supabaseAdmin
    .from("orders")
    .update({ status: "processing" })
    .eq("id", orderId)
    .in("status", ["pending", "confirmed"]);

  await supabaseAdmin.from("orders").update({ status: "processing" }).eq("id", orderId).in("status", ["pending", "confirmed", "paid"]);
  return data;
}

export async function getDeliveryByOrderId(orderId) {
  const { data, error } = await supabaseAdmin
    .from("delivery_tracking")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}


export const createAddress = (payload) => sequelPost("/api/create_address", payload);
export const searchAddress = (keyword) => sequelPost("/api/search_address", { keyword });
export const checkServiceability = (pin_code) => sequelPost("/api/checkServiceability", { pin_code });
export const calculateEDD = (payload) => sequelPost("/api/shipment/calculateEDD", payload);
export const downloadPOD = (payload) => sequelPost("/api/podDownload", payload);

export async function cancelShipment(docket, cancelReason) {
  const raw = await sequelPost("/api/cancel", { docket, cancelReason });
  await supabaseAdmin
    .from("delivery_tracking")
    .update({
      status: "cancelled",
      provider_response: { cancel_response: raw },
      status_history: [{ status: "cancelled", timestamp: new Date().toISOString(), source: "sequel_cancel_shipment", cancelReason }]
    })
    .eq("tracking_number", docket);
  return raw;
}


export async function trackShipment(docket) {
  const raw = await sequelPost("/api/track", { docket });
  await syncTrackingResponse(raw?.data, raw);
  return raw;
}

export async function trackMultipleShipments(dockets) {
  const raw = await sequelPost("/api/trackMultiple", { dockets });
  await Promise.all(Object.values(raw?.successShipments || {}).map((shipment) => syncTrackingResponse(shipment, raw)));
  return raw;
}


export async function syncTrackingResponse(shipment, raw) {
  if (!shipment?.docket_no) return;
  const latestEvent = shipment.tracking?.at?.(-1) || {};
  const sequelCode = latestEvent.code || shipment.shipment_status;
  const deliveryStatus = normalizeSequelTrackingStatus(sequelCode);
  const orderStatus = normalizeSequelOrderStatus(sequelCode);

  const { data: delivery } = await supabaseAdmin
    .from("delivery_tracking")
    .select("id, order_id, status_history")
    .eq("tracking_number", shipment.docket_no)
    .maybeSingle();

  if (!delivery?.id) return;

  const history = Array.isArray(delivery.status_history) ? delivery.status_history : [];
  await supabaseAdmin
    .from("delivery_tracking")
    .update({
      status: deliveryStatus,
      actual_delivery: deliveryStatus === "delivered" ? parseSequelDate(latestEvent.date_time) : null,
      provider_response: { tracking_response: raw },
      status_history: [...history, { status: deliveryStatus, event: latestEvent, timestamp: new Date().toISOString(), source: "sequel_track" }]
    })
    .eq("id", delivery.id);

  if (orderStatus) await supabaseAdmin.from("orders").update({ status: orderStatus }).eq("id", delivery.order_id);
}


/* =====================================================
   SEQUEL FREIGHT CALCULATOR
   Source: Annexure 1(C) — "Commercial - Domestic Small Value
   Shipments for Valuable and Vulnerable Cargo" (June 2026)

   ASSUMPTIONS — confirm with Sequel / adjust if wrong:
   - Term (p) "fixed fuel surcharge of 15%" is applied to
     (base rate + weight step-up charge). Term (f)'s ₹50 docket
     charge is treated as a flat add-on, NOT fuel-surcharged —
     this is the common convention but isn't spelled out in the
     annexure itself.
   - Per your instruction: no GST and no COD surcharge are added
     here — this function returns Sequel's base freight only.
   - Per term (h), a single shipment's declared value cannot
     exceed ₹5,00,000 — calculateSequelFreight() throws above
     that so it can't silently under-charge / get refused by Sequel.
===================================================== */

const SEQUEL_DOCKET_CHARGE = 50;           // term (f)
const SEQUEL_WEIGHT_STEP_GRAMS = 250;      // term (e)
const SEQUEL_WEIGHT_STEP_CHARGE = 250;     // term (e)
const SEQUEL_FUEL_SURCHARGE_PCT = 15;      // term (p)
const SEQUEL_MAX_SHIPMENT_VALUE = 500000;  // term (h)

// Used only when Sequel's API response can't be classified — see
// resolveShipmentZone() below. Override via env if you want a safer
// (more expensive) default while the real zone mapping gets ironed out.
const SEQUEL_DEFAULT_ZONE = process.env.SEQUEL_DEFAULT_ZONE || "metro_mini_metro";

// The 8 rate-card columns, in the order the annexure lists them.
// "driveaway_tier" / "oda_tier" / "remote_*_tier" each cover the two
// merged header cells that share one rate (e.g. "B/w Metro, Mini
// Metro & Driveaway" AND "Driveaway to Driveaway" both = Rs.825).
const SEQUEL_ZONES = [
  "in_city",
  "metro_to_metro",
  "metro_mini_metro",
  "driveaway_tier",
  "oda_tier",
  "remote_a_tier",
  "remote_b_tier",
  "remote_c_tier"
];

// Value slab rows, rates aligned to SEQUEL_ZONES order.
const SEQUEL_RATE_CARD = [
  { maxValue: 100000, rates: [245, 395, 600, 825, 1430, 2250, 3250, 4500] }, // 0 - 1 Lakh
  { maxValue: 200000, rates: [295, 445, 650, 875, 1480, 2500, 3500, 4750] }, // 1 - 2 Lakh
  { maxValue: 500000, rates: [395, 545, 750, 975, 1580, 2750, 3750, 5000] }  // 2 - 5 Lakh
];

function pickRateRow(consignmentValue) {
  if (consignmentValue > SEQUEL_MAX_SHIPMENT_VALUE) {
    throw new Error(
      `Order value ₹${consignmentValue} exceeds Sequel's ₹5,00,000 per-shipment limit (Annexure 1(C), term h). Split into multiple shipments or arrange separate insurance before booking.`
    );
  }
  return SEQUEL_RATE_CARD.find((row) => consignmentValue <= row.maxValue) || SEQUEL_RATE_CARD[SEQUEL_RATE_CARD.length - 1];
}

function baseFreightForZone(consignmentValue, zone) {
  const row = pickRateRow(consignmentValue);
  const idx = SEQUEL_ZONES.indexOf(zone);
  if (idx === -1) throw new Error(`Unknown Sequel rate-card zone: ${zone}`);
  return row.rates[idx];
}

// term (e): first 250g included in the base rate; +₹250 for every
// further 250g or part thereof.
function weightStepUpCharge(grossWeightGrams) {
  const grams = Math.max(0, Number(grossWeightGrams) || 0);
  if (grams <= SEQUEL_WEIGHT_STEP_GRAMS) return 0;
  const extraSteps = Math.ceil((grams - SEQUEL_WEIGHT_STEP_GRAMS) / SEQUEL_WEIGHT_STEP_GRAMS);
  return extraSteps * SEQUEL_WEIGHT_STEP_CHARGE;
}

/**
 * Pure calculator — no network/db calls, safe to unit test directly.
 * Returns Sequel's base freight only (no GST, no COD surcharge).
 */
export function calculateSequelFreight({ consignmentValue, grossWeightGrams, zone }) {
  const baseFreight = baseFreightForZone(consignmentValue, zone);
  const weightSurcharge = weightStepUpCharge(grossWeightGrams);
  const fuelableAmount = baseFreight + weightSurcharge;
  const fuelSurcharge = +(fuelableAmount * (SEQUEL_FUEL_SURCHARGE_PCT / 100)).toFixed(2);
  const total = +(fuelableAmount + fuelSurcharge + SEQUEL_DOCKET_CHARGE).toFixed(2);

  return { zone, baseFreight, weightSurcharge, fuelSurcharge, docketCharge: SEQUEL_DOCKET_CHARGE, total };
}

/* ── Zone resolution — live via Sequel's API ─────────────────────────
   Annexure 1(C) prices by a Metro / Mini Metro / Driveaway / ODA /
   Remote A-B-C classification. Sequel's checkServiceability endpoint
   (confirmed from their API docs) doesn't return that vocabulary
   directly — it returns a `Tier_Classification` field instead (e.g.
   "TIER 4"), which their docs describe only as: "This will affect the
   shipment logistics cost." There is no published mapping from
   TIER_N to the Metro/Mini-Metro/Driveaway/ODA/Remote-A/B/C column
   names Annexure 1(C) uses for pricing — that mapping is the "list...
   provided separately" the annexure refers to, and it isn't in
   anything you've shared so far.

   >>> ACTION NEEDED: get that Tier→zone mapping from Sequel's account
   team (or Annexure 5) and fill in TIER_TO_ZONE_MAP below. Until then,
   every order falls back to SEQUEL_DEFAULT_ZONE and is tagged
   zoneSource: "unmapped_tier" — the *actual* Tier_Classification
   Sequel returned is preserved on the order's delivery_quote so you
   can build the mapping empirically (and audit/re-price early orders)
   once you have it. <<<
──────────────────────────────────────────────────────────────────── */

// Fill this in once Sequel confirms which Tier_Classification values
// correspond to which Annexure 1(C) column. Key = the Tier_Classification
// string Sequel returns (upper-cased, spaces collapsed), value = one of
// SEQUEL_ZONES above. Example once known: { TIER_1: "in_city", TIER_2: "metro_to_metro", ... }
const TIER_TO_ZONE_MAP = {
  // TIER_1: "in_city",
  // TIER_2: "metro_to_metro",
  // TIER_3: "metro_mini_metro",
  // TIER_4: "driveaway_tier",
  // ...
};

function normalizeTierKey(value) {
  return String(value || "").trim().toUpperCase().replace(/\s+/g, "_");
}

function extractTierClassification(raw) {
  const data = raw?.data || raw || {};
  return data.Tier_Classification || data.tier_classification || null;
}

// Same-city pickup and drop (store pincode's city === customer pincode's
// city, per Sequel's `city` field) is unambiguous regardless of Tier
// mapping, so we special-case it to "in_city" — the one column Annexure
// 1(C) doesn't need a Metro/Mini-Metro/etc classification for.
function extractCity(raw) {
  const data = raw?.data || raw || {};
  return data.city ? String(data.city).trim().toLowerCase() : null;
}

/**
 * Resolves the Annexure 1(C) rate-card zone for a shipment by calling
 * Sequel's checkServiceability endpoint for both pincodes. Falls back
 * to SEQUEL_DEFAULT_ZONE (flagged) until TIER_TO_ZONE_MAP is filled in.
 */
export async function resolveShipmentZone({ fromPincode, toPincode }) {
  if (!fromPincode || !toPincode) {
    console.warn("[resolveShipmentZone] missing pincode(s), using default zone");
    return { zone: SEQUEL_DEFAULT_ZONE, source: "fallback" };
  }

  try {
    const [originRaw, destRaw] = await Promise.all([
      checkServiceability(fromPincode),
      checkServiceability(toPincode)
    ]);

    const originCity = extractCity(originRaw);
    const destCity = extractCity(destRaw);
    if (originCity && originCity === destCity) {
      return {
        zone: "in_city",
        source: "sequel_api",
        originTier: extractTierClassification(originRaw),
        destTier: extractTierClassification(destRaw)
      };
    }

    const destTierRaw = extractTierClassification(destRaw);
    const tierKey = normalizeTierKey(destTierRaw);
    const mappedZone = TIER_TO_ZONE_MAP[tierKey];

    if (mappedZone) {
      return {
        zone: mappedZone,
        source: "sequel_api",
        originTier: extractTierClassification(originRaw),
        destTier: destTierRaw
      };
    }

    console.warn(
      `[resolveShipmentZone] ${fromPincode} -> ${toPincode}: got Tier_Classification "${destTierRaw}" from ` +
      `Sequel but TIER_TO_ZONE_MAP has no entry for it yet. Falling back to "${SEQUEL_DEFAULT_ZONE}". ` +
      `Add "${tierKey}" to TIER_TO_ZONE_MAP once you know which Annexure 1(C) column it belongs to.`
    );
    return {
      zone: SEQUEL_DEFAULT_ZONE,
      source: "unmapped_tier",
      originTier: extractTierClassification(originRaw),
      destTier: destTierRaw
    };
  } catch (err) {
    console.error("[resolveShipmentZone] Sequel API call failed, using default zone:", err.message);
    return { zone: SEQUEL_DEFAULT_ZONE, source: "fallback_error" };
  }
}

/**
 * High-level entry point — call this from checkout / order creation.
 * Resolves the zone live from Sequel, then prices it off Annexure
 * 1(C). `total` is what you add to the order/invoice total.
 */
export async function getDeliveryCharge({ fromPincode, toPincode, consignmentValue, grossWeightGrams }) {
  const { zone, source } = await resolveShipmentZone({ fromPincode, toPincode });
  const freight = calculateSequelFreight({ consignmentValue, grossWeightGrams, zone });
  return { ...freight, zoneSource: source };
}