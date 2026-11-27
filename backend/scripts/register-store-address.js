// Standalone script — registers your pickup location with Sequel so
// SEQUEL_FROM_STORE_CODE becomes a real, recognized address code.
//
// Deliberately does NOT import delivery.service.js — that file pulls in
// supabaseAdmin.js, which requires SUPABASE_URL/SERVICE_ROLE_KEY just to
// load, even though this script has nothing to do with Supabase.
//
// Run with your real Sequel credentials loaded, e.g.:
//   node --env-file=.env scripts/register-store-address.js
// or set them inline:
//   DELIVERY_API_BASE_URL=... DELIVERY_API_KEY=... node scripts/register-store-address.js

const STORE_ADDRESS_SHORT_CODE = "RCSBOW1"; // <- pick any short code you like, this becomes fromStoreCode

// ⚠️ FILL THESE IN WITH YOUR REAL DETAILS BEFORE RUNNING.
// Sequel's address_line1/2 only allow letters, numbers, space, comma,
// ampersand (&), full stop (.) and hyphen (-) — no underscores or other
// punctuation.
const STORE_DETAILS = {
  gstIn: "19AANFR6698G1ZB",
  businessEntityName: "R. CHOWDHURY & SONS",
  addressLine1: "91/4, B B Ganguly Street (Bowbazar), Kolkata 700012",
  addressLine2: "91/4, B B Ganguly Street (Bowbazar), Kolkata 700012",
  pinCode: "700012",
  contactName: "R. CHOWDHURY & SONS",
  contactPhone: "9830333852",
  contactEmail: "digital.rchowdhuryandsons@gmail.com"
};

async function sequelPost(path, body) {
  const baseUrl = process.env.DELIVERY_API_BASE_URL;
  const token = process.env.DELIVERY_API_KEY;

  if (!baseUrl || !token) {
    throw new Error("DELIVERY_API_BASE_URL and DELIVERY_API_KEY must be set in the environment this script runs in.");
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, ...body })
  });

  const raw = await response.json().catch(() => ({}));

  if (!response.ok || !(raw.status === true || raw.status === "true")) {
    const error = new Error(raw?.message || `Sequel request failed: ${path}`);
    error.statusCode = response.ok ? 422 : response.status;
    error.providerResponse = raw;
    throw error;
  }

  return raw;
}

// Sequel's create_address only allows: letters, numbers, space, comma,
// ampersand (&), full stop (.), hyphen (-). Anything else (most commonly
// "/" in Indian addresses, "#", ":", parentheses) gets rejected with a
// cryptic "AddressLine 1 contains invalid characters" error.
//
// This sanitizes a line AND reports what it changed, so you can eyeball
// the result before it's sent rather than guess from the API's error.
function sanitizeAddressLine(label, value) {
  const original = String(value || "");
  // Common substitutions that keep meaning instead of just deleting
  let cleaned = original
    .replace(/\//g, "-")   // "12/3" -> "12-3"
    .replace(/[#]/g, "No.") // "# 45" -> "No. 45"
    .replace(/:/g, ",");    // "H.No: 3" -> "H.No, 3"

  // Strip anything still outside the allowed set
  const allowed = /[^a-zA-Z0-9 ,&.\-]/g;
  const stripped = cleaned.match(allowed);
  cleaned = cleaned.replace(allowed, "");
  cleaned = cleaned.replace(/\s{2,}/g, " ").trim();

  if (cleaned !== original) {
    console.warn(
      `[sanitizeAddressLine] ${label}: "${original}" -> "${cleaned}"` +
      (stripped?.length ? ` (removed: ${[...new Set(stripped)].join(" ")})` : "")
    );
  }

  return cleaned;
}

async function main() {
  const unfilled = Object.entries(STORE_DETAILS).filter(([, v]) => String(v).startsWith("REPLACE"));
  if (unfilled.length > 0) {
    throw new Error(
      `Fill in STORE_DETAILS before running — still has placeholders for: ${unfilled.map(([k]) => k).join(", ")}`
    );
  }

  const address_line1 = sanitizeAddressLine("addressLine1", STORE_DETAILS.addressLine1);
  const address_line2 = sanitizeAddressLine("addressLine2", STORE_DETAILS.addressLine2);

  const payload = {
    address_type: "Business",
    address_short_code: STORE_ADDRESS_SHORT_CODE,
    nature_of_address: "Retail Store / Outlet", // confirmed valid value per Sequel's API docs
    gst_in: STORE_DETAILS.gstIn,
    business_entity_name: STORE_DETAILS.businessEntityName,
    address_line1,
    address_line2,
    pinCode: STORE_DETAILS.pinCode,
    auth_receiver_name: STORE_DETAILS.contactName,
    auth_receiver_phone: STORE_DETAILS.contactPhone,
    auth_receiver_email: STORE_DETAILS.contactEmail
  };

  console.log("Submitting to Sequel:", JSON.stringify({ ...payload, token: "<hidden>" }, null, 2));

  const result = await sequelPost("/api/create_address", payload);

  console.log("Sequel response:", JSON.stringify(result, null, 2));
  console.log(
    `\n✅ Address registered. Set SEQUEL_FROM_STORE_CODE=${STORE_ADDRESS_SHORT_CODE} in your env and redeploy.`
  );
}

main().catch((err) => {
  console.error("Address registration failed:", err.message, err.providerResponse || "");
  // Use exitCode instead of exit(1) — calling process.exit() immediately
  // after a fetch() can race with undici/libuv still closing the network
  // handle on Windows/Node 22+, which is what caused the
  // "Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)" crash.
  process.exitCode = 1;
});