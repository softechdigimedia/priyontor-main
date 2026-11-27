import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const zonesPath = path.join(__dirname, "../data/pincode-zones.json");
const PINCODE_ZONES = JSON.parse(readFileSync(zonesPath, "utf-8"));

// Your warehouse/pickup pincode — every lane price depends on both ends.
const WAREHOUSE_PINCODE = process.env.WAREHOUSE_PINCODE || "700012";

const FREE_SHIPPING_THRESHOLD = 200000; // ₹2,00,000 — orders at/above this ship free

// One row per value slab, from Annexure 1(C).
// Keys correspond to the "lane bucket" a shipment falls into based on
// max(originRank, destRank) — see getLaneBucket() below.
const RATE_TABLE = [
  { min: 0,      max: 100000, inCity: 245, metroMetro: 395, miniMetro: 600, driveaway: 825,  oda: 1430, remoteA: 2250, remoteB: 3250, remoteC: 4500 },
  { min: 100000, max: 200000, inCity: 295, metroMetro: 445, miniMetro: 650, driveaway: 875,  oda: 1480, remoteA: 2500, remoteB: 3500, remoteC: 4750 },
]

export function getPincodeInfo(pincode) {
  return PINCODE_ZONES[String(pincode).trim()] || null; // { tier, rank, city } | null
}


function getRateRow(subtotal) {
  const row = RATE_TABLE.find(r => subtotal >= r.min && subtotal < r.max);
  return row || RATE_TABLE[RATE_TABLE.length - 1]; // now falls back to the 1L–2L row
}
/**
 * Determines which price column applies, based on the higher (further)
 * of the two tiers involved. Metro-to-Metro is special-cased since the
 * rate card splits it into "In-City" (same city) vs "Metro to Metro"
 * (different cities) — every other tier charges one flat rate for both
 * mixed-tier and same-tier lanes (the rate card merges those columns).
 */

function getLaneBucket(originInfo, destInfo) {
  const maxRank = Math.max(originInfo.rank, destInfo.rank);

  if (maxRank === 1) {
    return originInfo.city === destInfo.city ? "inCity" : "metroMetro";
  }

  const RANK_TO_KEY = {
    2: "miniMetro",
    3: "driveaway",
    4: "oda",
    5: "remoteA",
    6: "remoteB",
    7: "remoteC",
  };
  return RANK_TO_KEY[maxRank];
}

/**
 * Computes the shipping charge for a delivery from the warehouse pincode
 * to the given destination pincode, at the given order subtotal.
 */

export function calculateShippingCharge(destinationPincode, orderSubtotal) {
  const originInfo = getPincodeInfo(WAREHOUSE_PINCODE);
  const destInfo = getPincodeInfo(destinationPincode);

  if (!originInfo) {
    throw new Error(`Warehouse pincode ${WAREHOUSE_PINCODE} not found in zone data`);
  }

  if (!destInfo) {
    return { serviceable: false, charge: null, zone: null, lane: null, free: false };
  }

  // TEMPORARY — for Razorpay testing only. Remove or set to "false" afterward.
  // if (process.env.FORCE_FREE_SHIPPING === "true") {
  //   return { serviceable: true, charge: 0, zone: destInfo.tier, lane: null, free: true };
  // }

  if (orderSubtotal >= FREE_SHIPPING_THRESHOLD) {
    return { serviceable: true, charge: 0, zone: destInfo.tier, lane: null, free: true };
  }

  const lane = getLaneBucket(originInfo, destInfo);
  const rateRow = getRateRow(orderSubtotal);
  const charge = rateRow[lane];

  return { serviceable: true, charge, zone: destInfo.tier, lane, free: false };
}