import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { v4 as uuid } from "uuid";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

/* =====================================================
   INTERNAL INVOICE SERVICE

   Data flow:
     1. createInvoice(orderId, userId) is called
     2. We fetch everything we need from Supabase:
          orders → order meta, amounts, address
          order_items + products → line items
          profiles → customer name, phone
          metal_rates → gold rate on order date
     3. We compute derived fields (metal_value,
        making_value, cgst, sgst, amountInWords …)
     4. We build the two-page PDF and upload it

   Field mapping summary:
     products.name          → item.product_name
     products.bn            → item.id (item code) AND hsn_sac
     products.purity        → item.purity
     products.weight        → item.gross_weight  (gross, in grams)
     products.net_weight_grams → item.net_weight
     products.making_charge_type/value → item.making_value
     products.hallmark_charge → item.hm_charge
     products.stone_value   → item.stone_value
     products.discount      → per-item discount
     metal_rates.rate_per_gram → item.rate  (latest rate ≤ order date)
     order_items.quantity   → item.pcs
     order_items.total_price → item.total_price
     orders.order_number    → memoNumber
     orders.shipping_address → shippingAddress
     orders.subtotal        → grossAmount
     orders.discount_amount → totalDiscount
     orders.tax_amount      → taxAmount / totalTaxValue
     orders.total_amount    → netAmount
     orders.payment_method  → paymentDetails[0].pmCode
     orders.payment_status  → dueAmount (0 if paid)
     profiles.full_name     → customerName
     profiles.phone         → shippingAddress.phone
===================================================== */


/* ─────────────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────────────── */
function fmt(amount) {
  return Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

function generateInvoiceNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `INV-${datePart}-${rand}`;
}

/* ── Number → Indian words ─────────────────────────── */
function numberToWords(amount) {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
    "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen",
    "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty",
    "Sixty", "Seventy", "Eighty", "Ninety"];

  function toWords(n) {
    if (n === 0) return "";
    if (n < 20)  return ones[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + " " + (n % 10 ? ones[n % 10] + " " : "");
    if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred " + toWords(n % 100);
    if (n < 100000) return toWords(Math.floor(n / 1000)) + "Thousand " + toWords(n % 1000);
    if (n < 10000000) return toWords(Math.floor(n / 100000)) + "Lakh " + toWords(n % 100000);
    return toWords(Math.floor(n / 10000000)) + "Crore " + toWords(n % 10000000);
  }

  const total    = Math.round(Number(amount || 0) * 100);
  const rupees   = Math.floor(total / 100);
  const paise    = total % 100;
  let words      = rupees === 0 ? "Zero" : toWords(rupees).trim();
  if (paise > 0) words += ` and ${toWords(paise).trim()} Paise`;
  return words + " Only";
}

/* ── Making charge calculator ──────────────────────── */
function calcMakingValue(product, metalValue) {
  const type  = product.making_charge_type;
  const value = Number(product.making_charge_value || 0);
  const nwt   = Number(product.net_weight_grams     || 0);
  const disc  = Number(product.discount             || 0);

  if (type === "per_gram")   return value * nwt;
  if (type === "percentage") return metalValue * (value / 100) * (1 - disc / 100);
  return value; // "flat"
}

/* ── Round-off ─────────────────────────────────────── */
function calcRoundOff(amount) {
  const rounded = Math.round(Number(amount));
  return +(rounded - Number(amount)).toFixed(2);
}


/* ─────────────────────────────────────────────────────
   BRAND COLOURS
───────────────────────────────────────────────────── */
const BRAND_NAVY  = rgb(0.118, 0.106, 0.431);
const BRAND_GOLD  = rgb(0.941, 0.816, 0.376);
const GOLD_BORDER = rgb(0.784, 0.659, 0.294);
const ADDR_BG     = rgb(0.973, 0.965, 0.941);
const ROW_ALT     = rgb(0.969, 0.961, 0.937);
const DARK_TEXT   = rgb(0.102, 0.102, 0.102);
const MUTED_TEXT  = rgb(0.400, 0.400, 0.400);
const RED_TEXT    = rgb(0.600, 0.100, 0.100);
const WHITE       = rgb(1, 1, 1);
const BORDER_GRAY = rgb(0.800, 0.800, 0.800);
const LIGHT_NAVY  = rgb(0.165, 0.149, 0.565);


/* ─────────────────────────────────────────────────────
   DRAWING UTILITIES
───────────────────────────────────────────────────── */
function drawRight(page, text, rightX, y, size, font, color) {
  const w = font.widthOfTextAtSize(String(text), size);
  page.drawText(String(text), { x: rightX - w, y, size, font, color });
}
function hRule(page, x1, x2, y, thickness = 0.4, color = BORDER_GRAY) {
  page.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness, color });
}
function vRule(page, x, y1, y2, thickness = 0.4, color = BORDER_GRAY) {
  page.drawLine({ start: { x, y: y1 }, end: { x, y: y2 }, thickness, color });
}


/* ─────────────────────────────────────────────────────
      drawPageChrome — shared header + address bar
───────────────────────────────────────────────────── */
function drawPageChrome(page, { width, height, regularFont, boldFont, isBuyersCopy }) {
  page.drawRectangle({ x: 0, y: height - 90, width, height: 90, color: BRAND_NAVY });

  const topLabel  = isBuyersCopy ? "Buyer's Copy" : "Terms & Conditions";
  const topLabelW = regularFont.widthOfTextAtSize(topLabel, 8);
  page.drawText(topLabel, {
    x: (width - topLabelW) / 2, y: height - 11,
    size: 8, font: regularFont, color: rgb(0.878, 0.792, 0.549),
  });

  page.drawCircle({ x: 76, y: height - 45, size: 24, borderColor: BRAND_GOLD, borderWidth: 1.5, color: BRAND_NAVY });
  page.drawText("R", { x: 66, y: height - 53, size: 20, font: boldFont, color: BRAND_GOLD });

  const brandName  = "R. CHOWDHURY & SONS";
  const brandNameW = boldFont.widthOfTextAtSize(brandName, 18);
  page.drawText(brandName, { x: (width - brandNameW) / 2, y: height - 42, size: 18, font: boldFont, color: BRAND_GOLD });

  const bowbazarW = regularFont.widthOfTextAtSize("BOWBAZAR", 8);
  page.drawText("BOWBAZAR", { x: (width - bowbazarW) / 2, y: height - 53, size: 8, font: regularFont, color: BRAND_GOLD });

  const since      = "Since 1949";
  const sinceW     = boldFont.widthOfTextAtSize(since, 7);
  const sinceMidX  = (width - sinceW) / 2;
  page.drawRectangle({ x: sinceMidX - 6, y: height - 67, width: sinceW + 12, height: 11, color: LIGHT_NAVY });
  page.drawText(since, { x: sinceMidX, y: height - 65, size: 7, font: boldFont, color: BRAND_GOLD });

  const tagline  = "NOT JUST JEWELLERY. A PIECE OF PRIDE. AND A LOT OF TRUST";
  const taglineW = regularFont.widthOfTextAtSize(tagline, 6.5);
  page.drawText(tagline, { x: (width - taglineW) / 2, y: height - 76, size: 6.5, font: regularFont, color: rgb(0.784, 0.722, 0.565) });

  const noBranch  = "WE HAVE NO BRANCH";
  const noBranchW = boldFont.widthOfTextAtSize(noBranch, 6.5);
  page.drawText(noBranch, { x: (width - noBranchW) / 2, y: height - 85, size: 6.5, font: boldFont, color: BRAND_GOLD });
  const tx = width - 74, ty = height - 20;
  page.drawLine({ start: { x: tx,      y: ty - 32 }, end: { x: tx + 22, y: ty - 32 }, thickness: 1, color: BRAND_GOLD });
  page.drawLine({ start: { x: tx,      y: ty - 32 }, end: { x: tx + 11, y: ty - 10 }, thickness: 1, color: BRAND_GOLD });
  page.drawLine({ start: { x: tx + 22, y: ty - 32 }, end: { x: tx + 11, y: ty - 10 }, thickness: 1, color: BRAND_GOLD });
  page.drawText("BIS", { x: tx + 5, y: ty - 26, size: 6, font: boldFont, color: BRAND_GOLD });
  const hlW = regularFont.widthOfTextAtSize("HALLMARK GOLD", 5.5);
  page.drawText("HALLMARK GOLD", { x: tx + 11 - hlW / 2, y: ty - 38, size: 5.5, font: regularFont, color: rgb(0.784, 0.722, 0.565) });
  page.drawRectangle({ x: 0, y: height - 106, width, height: 16, color: ADDR_BG });
  hRule(page, 0, width, height - 90,  0.5, GOLD_BORDER);
  hRule(page, 0, width, height - 106, 0.5, GOLD_BORDER);
  const addr  = "91/4, Bipin Behari Ganguly Street, Kolkata - 700 012  |  E-mail: digital.rchowdhuryandsons@gmail.com  |  M.: 9830333852";
  const addrW = regularFont.widthOfTextAtSize(addr, 7);
  page.drawText(addr, { x: Math.max(10, (width - addrW) / 2), y: height - 102, size: 7, font: regularFont, color: DARK_TEXT });
}


/* ─────────────────────────────────────────────────────
   drawWatermark
 ───────────────────────────────────────────────────── */
function drawWatermark(page, { width, font, bodyTop, bodyBottom }) {
  const text = "R. CHOWDHURY & SONS";
  const size = 8;
  const colW = font.widthOfTextAtSize(text, size) + 14;
  const rowH = 16;
  const cols = Math.ceil(width / colW) + 1;
  const rows = Math.ceil((bodyTop - bodyBottom) / rowH) + 1;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      page.drawText(text, { x: c * colW, y: bodyTop - r * rowH, size, font, color: BRAND_NAVY, opacity: 0.04 });
}


/* ─────────────────────────────────────────────────────
   drawFooterBand
───────────────────────────────────────────────────── */
function drawFooterBand(page, { width, regularFont, boldFont, showTurnOver }) {
  const bandH = showTurnOver ? 46 : 36;
  page.drawRectangle({ x: 0, y: 0, width, height: bandH, color: BRAND_NAVY });

  page.drawRectangle({ x: 40, y: bandH - 26, width: 126, height: 16, color: WHITE });
  page.drawText("GSTIN: 19AANFR6698G1ZB", { x: 44, y: bandH - 21, size: 7, font: boldFont, color: BRAND_NAVY });

  const mob  = "Mobile: +91 9830333852  |  9830333952";
  const mobW = regularFont.widthOfTextAtSize(mob, 7.5);
  page.drawText(mob, { x: (width - mobW) / 2, y: bandH - 19, size: 7.5, font: regularFont, color: BRAND_GOLD });

  const wbst  = "W.B.S.T. No. B.W./158";
  const wbstW = regularFont.widthOfTextAtSize(wbst, 7);
  page.drawText(wbst, { x: width - 40 - wbstW, y: bandH - 19, size: 7, font: regularFont, color: BRAND_GOLD });

  if (showTurnOver) {
    const pt  = "Please turn over for Terms & Conditions";
    const ptW = regularFont.widthOfTextAtSize(pt, 7);
    page.drawText(pt, { x: (width - ptW) / 2, y: 6, size: 7, font: regularFont, color: rgb(0.784, 0.722, 0.565) });
  }
}



/* ─────────────────────────────────────────────────────
   PAGE 1 — Tax Invoice
───────────────────────────────────────────────────── */
async function buildPage1(pdfDoc, data) {
  const {
    regularFont, boldFont,
    invoiceNumber, invoiceDate, memoNumber,
    customerName, customerCode, shippingAddress,
    items,
    totalDiscount, grossAmount, invoiceAmount,
    taxAmount, cgstRate, cgstAmount, sgstRate, sgstAmount,
    igstRate, igstAmount, cessAmount, totalTaxValue,
    adjustedAmount, roundOff, netAmount, dueAmount,
    amountInWords,
    paymentDetails   = [],
    adjustmentDetails = [],
    discountAmount, totalAmount,
  } = data;

  const page = pdfDoc.addPage([595, 842]);
  const { width, height } = page.getSize();
  const L  = 28, R = width - 28, BW = R - L;

  drawPageChrome(page, { width, height, regularFont, boldFont, isBuyersCopy: true });
  drawWatermark(page,  { width, font: regularFont, bodyTop: height - 110, bodyBottom: 50 });

  /* ── Title ── */
  let y = height - 118;
  const title  = "TAX INVOICE";
  const titleW = boldFont.widthOfTextAtSize(title, 11);
  page.drawText(title, { x: (width - titleW) / 2, y, size: 11, font: boldFont, color: DARK_TEXT });
  page.drawText("Page 1 of 2", { x: R - regularFont.widthOfTextAtSize("Page 1 of 2", 7), y: height - 109, size: 7, font: regularFont, color: MUTED_TEXT });
  y -= 11;

  /* ── Customer / meta box ── */
  const metaH = 48;
  page.drawRectangle({ x: L, y: y - metaH, width: BW, height: metaH, borderColor: BORDER_GRAY, borderWidth: 0.5, color: WHITE });

  // Left — customer
  const addr = shippingAddress || {};
  page.drawText("Name :",  { x: L + 3, y: y - 10,  size: 7, font: boldFont, color: DARK_TEXT });
  page.drawText(customerName || "", { x: L + 34, y: y - 10, size: 7, font: regularFont, color: DARK_TEXT });
  page.drawText("Address :", { x: L + 3, y: y - 20,  size: 7, font: boldFont,    color: DARK_TEXT });

  const addrLine1 = addr.address || "";
  const addrLine2 = [addr.city, addr.state].filter(Boolean).join(", ") + (addr.pincode ? " - " + addr.pincode : "");
  page.drawText(addrLine1, { x: L + 40, y: y - 20, size: 6.5, font: regularFont, color: DARK_TEXT });
  if (addrLine2.trim()) page.drawText(addrLine2, { x: L + 40, y: y - 29, size: 6.5, font: regularFont, color: DARK_TEXT });
  if (addr.phone) page.drawText(`Mob No : ${addr.phone}`, { x: L + 3, y: y - 40, size: 6.5, font: regularFont, color: DARK_TEXT });

  // Customer code centre
  if (customerCode) page.drawText(`( ${customerCode} )`, { x: L + BW * 0.38, y: y - 10, size: 7, font: regularFont, color: DARK_TEXT });

  // Divider
  vRule(page, L + BW * 0.55, y, y - metaH, 0.4);

  // Right — invoice meta
  const rx = L + BW * 0.56;
  page.drawText("GSTIN/UIN:",      { x: rx,      y: y - 10, size: 6.5, font: boldFont,    color: DARK_TEXT });
  page.drawText("19AANFR6698G1ZB", { x: rx + 45, y: y - 10, size: 6.5, font: regularFont, color: DARK_TEXT });
  page.drawText("Memo No.:",       { x: rx,      y: y - 20, size: 6.5, font: boldFont,    color: DARK_TEXT });
  page.drawText(memoNumber || "",  { x: rx + 40, y: y - 20, size: 6.5, font: regularFont, color: DARK_TEXT });
  page.drawText("Date:",           { x: rx,      y: y - 30, size: 6.5, font: boldFont,    color: DARK_TEXT });
  page.drawText(formatDate(invoiceDate), { x: rx + 24, y: y - 30, size: 6.5, font: regularFont, color: DARK_TEXT });
  page.drawText("Sales Person:",   { x: rx,      y: y - 40, size: 6.5, font: boldFont,    color: DARK_TEXT });
  page.drawText("Digital",         { x: rx + 52, y: y - 40, size: 6.5, font: regularFont, color: DARK_TEXT });

  y -= metaH + 2;

  /* ════════════════════════════════════════════════
     ITEMS TABLE
     Cols: Sl | Description | ID | HSN/SAC | Pcs | Purity |
           Gr.Wt | Nt.Wt | Rate | Value | Making | HM | Other | Amount
  ════════════════════════════════════════════════ */
  const HDR_H  = 18;
  const ITEM_H = 18;

  const COLS = [
    { k: "sl",           h1: "Sl.",    h2: "No.",    w: 14,  a: "center" },
    { k: "product_name", h1: "Item",   h2: "Descr.", w: 65,  a: "left"   },
    { k: "id",           h1: "ID",     h2: "",       w: 44,  a: "center" },
    { k: "hsn_sac",      h1: "HSN /",  h2: "SAC",    w: 26,  a: "center" },
    { k: "pcs",          h1: "Pcs",    h2: "",       w: 14,  a: "center" },
    { k: "purity",       h1: "Purity", h2: "",       w: 22,  a: "center" },
    { k: "gross_weight", h1: "Gr.Wt",  h2: "",       w: 24,  a: "center" },
    { k: "net_weight",   h1: "Nt.Wt",  h2: "",       w: 24,  a: "center" },
    { k: "rate",         h1: "Rate",   h2: "",       w: 30,  a: "right"  },
    { k: "metal_value",  h1: "Value",  h2: "",       w: 36,  a: "right"  },
    { k: "making_value", h1: "Making", h2: "Value",  w: 30,  a: "right"  },
    { k: "hm_charge",    h1: "HM",     h2: "Chrg.",  w: 20,  a: "right"  },
    { k: "other_charge", h1: "Other",  h2: "Charge", w: 22,  a: "right"  },
    { k: "total_price",  h1: "Amount", h2: "",       w: 44,  a: "right"  },
  ];

  // Header band
  page.drawRectangle({ x: L, y: y - HDR_H, width: BW, height: HDR_H, color: BRAND_NAVY });

  // Metal/Stone spanning label
  const metalStartX = L + COLS.slice(0, 6).reduce((s, c) => s + c.w, 0);
  const metalSpanW  = COLS.slice(6, 10).reduce((s, c) => s + c.w, 0);
  const metalLbl    = "Metal / Stone / Service Details";
  const metalLblW   = regularFont.widthOfTextAtSize(metalLbl, 6);
  page.drawText(metalLbl, { x: metalStartX + (metalSpanW - metalLblW) / 2, y: y - 6, size: 6, font: regularFont, color: WHITE });

  let cx = L;
  for (const col of COLS) {
    const h1w = boldFont.widthOfTextAtSize(col.h1, 6);
    const h2w = col.h2 ? boldFont.widthOfTextAtSize(col.h2, 6) : 0;
    const hx1 = col.a === "right" ? cx + col.w - h1w - 2 : col.a === "center" ? cx + (col.w - h1w) / 2 : cx + 2;
    const hx2 = col.a === "right" ? cx + col.w - h2w - 2 : col.a === "center" ? cx + (col.w - h2w) / 2 : cx + 2;
    page.drawText(col.h1, { x: hx1, y: y - 11, size: 6, font: boldFont, color: WHITE });
    if (col.h2) page.drawText(col.h2, { x: hx2, y: y - 16, size: 6, font: boldFont, color: WHITE });
    if (cx > L) vRule(page, cx, y, y - HDR_H, 0.3, rgb(0.5, 0.5, 0.7));
    cx += col.w;
  }
  y -= HDR_H;

  // Item rows
  let altRow = false;
  let totGrWt = 0, totNtWt = 0, totMaking = 0, totPcs = 0;

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    totGrWt   += Number(item.gross_weight  || 0);
    totNtWt   += Number(item.net_weight    || 0);
    totMaking += Number(item.making_value  || 0);
    totPcs    += Number(item.pcs           || 1);

    page.drawRectangle({ x: L, y: y - ITEM_H, width: BW, height: ITEM_H, color: altRow ? ROW_ALT : WHITE });

    const vals = {
      sl:           idx + 1,
      product_name: item.product_name,
      id:           item.id           || "",
      hsn_sac:      item.hsn_sac      || "",
      pcs:          item.pcs          || 1,
      purity:       item.purity        || "",
      gross_weight: Number(item.gross_weight || 0).toFixed(3),
      net_weight:   Number(item.net_weight   || 0).toFixed(3),
      rate:         fmt(item.rate),
      metal_value:  fmt(item.metal_value),
      making_value: fmt(item.making_value),
      hm_charge:    fmt(item.hm_charge),
      other_charge: fmt(item.other_charge || 0),
      total_price:  fmt(item.total_price),
    };

    cx = L;
    for (const col of COLS) {
      const val = String(vals[col.k] ?? "");
      const tw  = regularFont.widthOfTextAtSize(val, 7);
      let tx    = cx + 2;
      if (col.a === "center") tx = cx + (col.w - tw) / 2;
      if (col.a === "right")  tx = cx + col.w - tw - 2;
      page.drawText(val, { x: tx, y: y - ITEM_H + 8, size: 7, font: regularFont, color: DARK_TEXT });
      if ((col.k === "gross_weight" || col.k === "net_weight") && Number(vals[col.k]) > 0) {
        const gmW = regularFont.widthOfTextAtSize("GM", 5.5);
        page.drawText("GM", { x: cx + (col.w - gmW) / 2, y: y - ITEM_H + 2, size: 5.5, font: regularFont, color: MUTED_TEXT });
      }
      cx += col.w;
    }

    hRule(page, L, R, y - ITEM_H, 0.3);
    y -= ITEM_H;
    altRow = !altRow;
  }

  // Blank filler rows
  const blankRows = Math.max(0, 3 - items.length);
  for (let b = 0; b < blankRows; b++) {
    page.drawRectangle({ x: L, y: y - ITEM_H, width: BW, height: ITEM_H, color: altRow ? ROW_ALT : WHITE });
    hRule(page, L, R, y - ITEM_H, 0.3);
    y -= ITEM_H;
    altRow = !altRow;
  }

  // Total row
  const TOT_H = 12;
  page.drawRectangle({ x: L, y: y - TOT_H, width: BW, height: TOT_H, color: rgb(0.92, 0.90, 0.86) });
  page.drawText("Total", { x: L + 3, y: y - TOT_H + 3, size: 7, font: boldFont, color: DARK_TEXT });

  let tcx = L + COLS.slice(0, 4).reduce((s, c) => s + c.w, 0);
  const pcsW = boldFont.widthOfTextAtSize(String(totPcs), 7);
  page.drawText(String(totPcs), { x: tcx + (COLS[4].w - pcsW) / 2, y: y - TOT_H + 3, size: 7, font: boldFont, color: DARK_TEXT });

  tcx = L + COLS.slice(0, 6).reduce((s, c) => s + c.w, 0);
  drawRight(page, totGrWt.toFixed(3), tcx + COLS[6].w - 2, y - TOT_H + 3, 7, boldFont, DARK_TEXT);
  tcx += COLS[6].w;
  drawRight(page, totNtWt.toFixed(3), tcx + COLS[7].w - 2, y - TOT_H + 3, 7, boldFont, DARK_TEXT);

  const mkX = L + COLS.slice(0, 10).reduce((s, c) => s + c.w, 0);
  drawRight(page, fmt(totMaking), mkX + COLS[10].w - 2, y - TOT_H + 3, 7, boldFont, DARK_TEXT);
  drawRight(page, fmt(grossAmount ?? totalAmount), R - 2, y - TOT_H + 3, 7, boldFont, DARK_TEXT);

  hRule(page, L, R, y - TOT_H, 0.5, BRAND_NAVY);
  y -= TOT_H + 3;

  /* ════════════════════════════════════════════════
     BOTTOM SPLIT — left / right
  ════════════════════════════════════════════════ */
  const splitX = L + BW * 0.56;
  const sectionTop = y;

  /* Right — summary totals */
  let ry = y;
  let sumAlt = false;

  function summaryRow(label, value, bold = false, highlight = false) {
    const rowH = 11;
    const bg   = highlight ? BRAND_NAVY : (sumAlt ? ROW_ALT : WHITE);
    page.drawRectangle({ x: splitX, y: ry - rowH, width: R - splitX, height: rowH, color: bg });
    const f   = bold ? boldFont    : regularFont;
    const col = highlight ? WHITE  : DARK_TEXT;
    page.drawText(label, { x: splitX + 3, y: ry - rowH + 3, size: 6.5, font: f, color: col });
    drawRight(page, value, R - 2, ry - rowH + 3, 6.5, f, col);
    hRule(page, splitX, R, ry - rowH, 0.3);
    ry -= rowH;
    sumAlt = !sumAlt;
  }


  summaryRow("Total Wt.",             `${totGrWt.toFixed(3)} GM`);
  summaryRow("Metal Value",           `Rs.${fmt(items.reduce((s, i) => s + Number(i.metal_value   || 0), 0))}`);
  summaryRow("Making Charge",         `Rs.${fmt(totMaking)}`);
  summaryRow("Stone Value (Stud.)",   `Rs.${fmt(items.reduce((s, i) => s + Number(i.stone_value   || 0), 0))}`);
  summaryRow("Diamond Value (Stud.)", `Rs.${fmt(items.reduce((s, i) => s + Number(i.diamond_value || 0), 0))}`);
  summaryRow("Other Charge",          `Rs.${fmt(items.reduce((s, i) => s + Number(i.other_charge  || 0), 0))}`);
  summaryRow("Total Line Discount",   `Rs.${fmt(totalDiscount ?? discountAmount ?? 0)}`);
  summaryRow("Gross Amount",          `Rs.${fmt(grossAmount ?? totalAmount)}`, true);
  summaryRow("Tax Amount",            `Rs.${fmt(taxAmount ?? 0)}`);
  summaryRow("Invoice Amount",        `Rs.${fmt(invoiceAmount ?? totalAmount)}`, true);
  summaryRow("Less: Adjusted+Tax Adjusted", `Rs.${fmt(adjustedAmount ?? 0)}`);
  summaryRow("Less: Round Off",       `(${fmt(Math.abs(roundOff ?? 0))})`);
  summaryRow("Net Amount (Rs.)",      `Rs.${fmt(netAmount ?? totalAmount)}`, true);
  summaryRow("Due Amount (Rs.)",      `Rs.${fmt(dueAmount ?? 0)}`, true, true);

  /* Left — In Words / Payment / Adjustment */
  let ly = y;

  page.drawText("In Words", { x: L + 2, y: ly - 2, size: 7, font: boldFont, color: DARK_TEXT });
  ly -= 11;
  const maxWW = splitX - L - 8;
  const wwords = (amountInWords || "").split(" ");
  let wline = "";
  for (const word of wwords) {
    const test = wline ? `${wline} ${word}` : word;
    if (regularFont.widthOfTextAtSize(test, 7) > maxWW && wline) {
      page.drawText(wline, { x: L + 3, y: ly, size: 7, font: regularFont, color: DARK_TEXT }); ly -= 9; wline = word;
    } else { wline = test; }
  }
  if (wline) { page.drawText(wline, { x: L + 3, y: ly, size: 7, font: regularFont, color: DARK_TEXT }); ly -= 9; }

  hRule(page, L, splitX, ly, 0.4); ly -= 3;

  // Payment Details
  page.drawText("Payment Details", { x: L + 2, y: ly, size: 7, font: boldFont, color: DARK_TEXT }); ly -= 9;
  const pdHdrs = ["PMCode", "Bank", "Card No.", "Cheque No.", "Chq. Date", "Amount"];
  const pdXs   = [L+2, L+40, L+74, L+112, L+158, L+204];
  for (let i = 0; i < pdHdrs.length; i++) page.drawText(pdHdrs[i], { x: pdXs[i], y: ly, size: 6, font: boldFont, color: MUTED_TEXT });
  ly -= 1; hRule(page, L, splitX, ly, 0.3); ly -= 9;
  for (const pd of paymentDetails) {
    const vs = [pd.pmCode||"", pd.bank||"", pd.cardNo||"", pd.chequeNo||"", formatDate(pd.chequeDate)||"", fmt(pd.amount||0)];
    for (let i = 0; i < vs.length; i++) page.drawText(vs[i], { x: pdXs[i], y: ly, size: 6.5, font: regularFont, color: DARK_TEXT });
    ly -= 9;
  }
  if (!paymentDetails.length) ly -= 9;

  hRule(page, L, splitX, ly + 2, 0.4); ly -= 4;

  // Adjustment Details
  page.drawText("Adjustment Details", { x: L + 2, y: ly, size: 7, font: boldFont, color: DARK_TEXT }); ly -= 9;
  const adHdrs = ["Type", "Voucher Date", "Voucher No", "Amount"];
  const adXs   = [L+2, L+38, L+100, L+192];
  for (let i = 0; i < adHdrs.length; i++) page.drawText(adHdrs[i], { x: adXs[i], y: ly, size: 6, font: boldFont, color: MUTED_TEXT });
  ly -= 1; hRule(page, L, splitX, ly, 0.3); ly -= 9;
  for (const ad of adjustmentDetails) {
    const vs = [ad.type||"", formatDate(ad.voucherDate)||"", ad.voucherNo||"", fmt(ad.amount||0)];
    for (let i = 0; i < vs.length; i++) page.drawText(vs[i], { x: adXs[i], y: ly, size: 6.5, font: regularFont, color: DARK_TEXT });
    ly -= 9;
  }
  if (!adjustmentDetails.length) ly -= 9;

  const sectionBottom = Math.min(ly, ry) - 2;
  page.drawRectangle({ x: L, y: sectionBottom, width: BW, height: sectionTop - sectionBottom, borderColor: BORDER_GRAY, borderWidth: 0.5, color: undefined });
  vRule(page, splitX, sectionTop, sectionBottom, 0.4);
  y = sectionBottom - 4;

  /* ── Tax Summary ── */
  page.drawText("Tax Summary", { x: L + 2, y, size: 7, font: boldFont, color: DARK_TEXT }); y -= 2;

  const TAX_COLS = [
    { l: "Sl.",             w: 14  },
    { l: "HSN / SAC",       w: 48  },
    { l: "Taxable Value",   w: 50  },
    { l: "CGST Rate %",     w: 30  },
    { l: "CGST Amount",     w: 36  },
    { l: "SGST Rate %",     w: 30  },
    { l: "SGST Amount",     w: 36  },
    { l: "IGST Rate %",     w: 28  },
    { l: "IGST Amount",     w: 32  },
    { l: "CESS",            w: 22  },
    { l: "Total Tax Value", w: BW - (14+48+50+30+36+30+36+28+32+22) },
  ];

  page.drawRectangle({ x: L, y: y - 10, width: BW, height: 10, color: BRAND_NAVY });
  let tcx2 = L;
  for (const tc of TAX_COLS) {
    page.drawText(tc.l, { x: tcx2 + 2, y: y - 8, size: 5.5, font: boldFont, color: WHITE });
    if (tcx2 > L) vRule(page, tcx2, y, y - 10, 0.3, rgb(0.5, 0.5, 0.7));
    tcx2 += tc.w;
  }
  y -= 10;

  page.drawRectangle({ x: L, y: y - 10, width: BW, height: 10, color: WHITE });
  const taxVals = [
    "1",
    items[0]?.hsn_sac || "711319",
    fmt(grossAmount ?? totalAmount),
    `${cgstRate ?? 1.5}`,
    fmt(cgstAmount ?? 0),
    `${sgstRate ?? 1.5}`,
    fmt(sgstAmount ?? 0),
    `${igstRate ?? 0}`,
    fmt(igstAmount ?? 0),
    fmt(cessAmount ?? 0),
    fmt(totalTaxValue ?? taxAmount ?? 0),
  ];
  tcx2 = L;
  for (let i = 0; i < TAX_COLS.length; i++) {
    page.drawText(taxVals[i], { x: tcx2 + 2, y: y - 8, size: 6.5, font: regularFont, color: DARK_TEXT });
    if (tcx2 > L) vRule(page, tcx2, y, y - 10, 0.3);
    tcx2 += TAX_COLS[i].w;
  }
  page.drawRectangle({ x: L, y: y - 10, width: BW, height: 10, borderColor: BORDER_GRAY, borderWidth: 0.4, color: undefined });
  y -= 16;

  /* ── Received + Signatures ── */
  const recTxt = "**Received the ornaments mentioned above**";
  const recW   = regularFont.widthOfTextAtSize(recTxt, 8);
  page.drawText(recTxt, { x: (width - recW) / 2, y, size: 8, font: regularFont, color: DARK_TEXT });
  y -= 22;

  hRule(page, L, L + 80, y + 2, 0.5, DARK_TEXT);
  page.drawText("Customer Signature", { x: L + 2, y, size: 7, font: regularFont, color: DARK_TEXT });

  const boxCX = width / 2;
  page.drawRectangle({ x: boxCX - 36, y: y - 2, width: 72, height: 18, borderColor: DARK_TEXT, borderWidth: 0.5, color: WHITE });
  const tlblW = regularFont.widthOfTextAtSize("Tender Amount", 7);
  page.drawText("Tender Amount", { x: boxCX - tlblW / 2, y: y - 11, size: 7, font: regularFont, color: DARK_TEXT });

  const sigTxt = "Signature of Salesperson";
  hRule(page, R - 90, R, y + 2, 0.5, DARK_TEXT);
  page.drawText(sigTxt, { x: R - regularFont.widthOfTextAtSize(sigTxt, 7), y, size: 7, font: regularFont, color: DARK_TEXT });

  drawFooterBand(page, { width, regularFont, boldFont, showTurnOver: true });
}


/* ─────────────────────────────────────────────────────
   PAGE 2 — Terms & Conditions
───────────────────────────────────────────────────── */
async function buildPage2(pdfDoc, { regularFont, boldFont }) {
  const page = pdfDoc.addPage([595, 842]);
  const { width, height } = page.getSize();
  const margin = 40;

  drawPageChrome(page, { width, height, regularFont, boldFont, isBuyersCopy: false });
  drawWatermark(page,  { width, font: regularFont, bodyTop: height - 110, bodyBottom: 50 });

  let y = height - 122;
  const tcHead  = "TERMS & CONDITIONS";
  const tcHeadW = boldFont.widthOfTextAtSize(tcHead, 11);
  page.drawText(tcHead, { x: (width - tcHeadW) / 2, y, size: 11, font: boldFont, color: BRAND_NAVY });
  y -= 13;
  const subHead  = "ALL ORNAMENTS OF OUR MAKE ARE HALLMARKED";
  const subHeadW = boldFont.widthOfTextAtSize(subHead, 8);
  page.drawText(subHead, { x: (width - subHeadW) / 2, y, size: 8, font: boldFont, color: RED_TEXT });
  y -= 14;
  const terms = [
    { n: "1.",   t: "We manufacture Gold Ornaments of 22/22 kt. Hallmark and 18/18 kt. Hallmark Purity. All Jewellery items are breakable, please handle with Care." },
    { n: "2a.",  t: "Readymade Ornaments if not approved, can be changed within 1 (one) week of purchase provided it is unused.In such case Tax Invoice must be produced for the above purpose" },
    { n: "2b.",  t: "Ornaments made as per customers order cannot be cancelled and the making charge cannot be refunded." },
    { n: "3.",   t: "The Company is not responsible for any damage / loss of jewellery due to wear and tear or usage of the ornaments purchased by the Customer." },
    { n: "4.",   t: "Before leaving the showroom Customers are requested to kindly check the ornaments alongwith the weight while purchasing them. Once sold, no complaints thereafter will be entertained." },
    {n:"5.", t:"All deliveries will be made strictly against payment of Cash / Credit Cards / Debit Cards. "},
    { n: "6.",   t: "Gems once sold cannot be taken back or exchanged. Caution: Pearl & Coral / Coral are not stones and are subject to natural decay hence may reduce in weight and size and may come out of setting." },
    { n: "7.",   t: "In case of payment made by Cheque, delivery of goods will be made only after realisation of the Cheque." },
    { n: "8.",   t: "No Credit would be allowed under any circumstances." },
    { n: "9.",   t: "In case of Sale / Exchange / Buyback original tax Invoice must be produced with ID proof." },
    { n: "10.",   t: "There is no Buyback value on Colour and Semi-precious stones / Astrological Stones." },
    { n: "11.",  t: "In case of Buyback of R. Chowdhury & Sons Ornaments, buyback rate on the prevalent day will be applicable. Payments will be made by A/c. Payee Cheque only. [Identity Proof, PAN Card / or Address Proof will be required for issuing A/c. Payee Cheque]" },
    { n: "12.",  t: "The Company reserves the right to alter the terms and conditions whenever necessary." },
    { n: "13.",  t: "Any dispute is subject to the jurisdiction of Kolkata High Court." },
    { n: "14.",  t: "Day of Exchange / Repurchase & Repairing: Tuesday and Thursday. Time: Between 1.00 p.m. - 4.00 p.m. This may change at the discretion of the owners.No Exchange of Newly Purchased Ornaments will be entertained during any Discounts Sale.No repurchase of ornaments will be entertained during a discount sale and during year ending month of March. Customers are requested to inform in advance over telephone in case they intend to sell the ornaments previously purchased by them. Without prior intimation request for repurchases of ornaments will not be entertained. The decision of repurchase will depend on the funds available on a particular repurchase date." },
     { n: "15.",  t: " In case BIS 916 Hallmarked ornaments of our make, new ornaments are exchanged for old ornaments at exchange and / or repurchase." },
    { n: "16.",  t: "In case of NON-KDM / NON-CAD ornaments of our make, new ornaments are exchanged for old ornaments at the shortage of 15% (in Grams)." },
    { n: "17.",  t: "TAX INVOICE / CASH MEMO / ORDER MEMO MUST BE PRODUCED AT THE TIME OF ANY ENQUIRY OR REPURCHASE OF OUR ORNAMENTS." },
    { n: "18.",  t: "Tax Invoice once prepared will not be cancelled." },
    { n: "19.",  t: "The company does not guarantee durability of Hallmarked ornaments manufactured by us. The company guarantees the quality of gold only according to the Hallmarked specifications." },
  ];

  const numX = margin, textX = margin + 22;
  const maxW = width - textX - margin;
  const lh = 10, gap = 4;

  for (const { n, t } of terms) {
    if (y < 70) break;
    page.drawText(n, { x: numX, y, size: 7.5, font: boldFont, color: RED_TEXT });
    const words = t.split(" ");
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (regularFont.widthOfTextAtSize(test, 7.5) > maxW && line) {
        page.drawText(line, { x: textX, y, size: 7.5, font: regularFont, color: DARK_TEXT });
        y -= lh; line = word;
      } else { line = test; }
    }
    if (line) page.drawText(line, { x: textX, y, size: 7.5, font: regularFont, color: DARK_TEXT });
    y -= lh + gap;
  }

  const boxY = Math.min(y - 6, 120);
  page.drawRectangle({ x: margin, y: boxY - 18, width: 175, height: 20, color: BRAND_NAVY });
  page.drawText("SHOWROOM HOURS: 11 A.M. TO 7:30 P.M.", { x: margin + 5, y: boxY - 11, size: 6.5, font: boldFont, color: WHITE });

  const sdW = boldFont.widthOfTextAtSize("SUNDAY FULL CLOSED", 7.5);
  page.drawRectangle({ x: margin, y: boxY - 40, width: sdW + 12, height: 16, color: LIGHT_NAVY });
  page.drawText("SUNDAY FULL CLOSED", { x: margin + 6, y: boxY - 33, size: 7.5, font: boldFont, color: WHITE });

  const signW = boldFont.widthOfTextAtSize("R.CHOWDHURY & SONS", 10);
  page.drawText("R.CHOWDHURY & SONS", { x: width - margin - signW, y: boxY - 24, size: 10, font: boldFont, color: BRAND_NAVY });

  drawFooterBand(page, { width, regularFont, boldFont, showTurnOver: false });
}


/* ─────────────────────────────────────────────────────
   buildInvoicePdf — orchestrator
───────────────────────────────────────────────────── */
async function buildInvoicePdf(data) {
  const pdfDoc      = await PDFDocument.create();
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont    = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fonts       = { regularFont, boldFont };
  await buildPage1(pdfDoc, { ...fonts, ...data });
  await buildPage2(pdfDoc, { ...fonts });
  return pdfDoc.save();
}



/* =====================================================
   MAIN EXPORT — createInvoice
   Call signature: createInvoice({ orderId, userId })
   Everything else is fetched from Supabase.
===================================================== */
export async function createInvoice({ orderId, userId }) {

  /* ── 1. Fetch order ─────────────────────────────── */
  const { data: order, error: orderErr } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();
  if (orderErr) throw orderErr;

  /* ── 2. Fetch order_items + joined product fields ── */
  const { data: orderItems, error: itemsErr } = await supabaseAdmin
    .from("order_items")
    .select(`
      id,
      quantity,
      unit_price,
      total_price,
      product_name,
      product_sku,
      product_id,
      products (
        bn,
        purity,
        weight,
        net_weight_grams,
        making_charge_type,
        making_charge_value,
        hallmark_charge,
        stone_value,
        discount,
        material_type
      )
    `)
    .eq("order_id", orderId);
  if (itemsErr) throw itemsErr;

  /* ── 3. Fetch customer profile ──────────────────── */
  const { data: profile, error: profileErr } = await supabaseAdmin
    .from("profiles")
    .select("full_name, phone, address")
    .eq("user_id", userId)
    .single();
  if (profileErr) console.warn("[createInvoice] profile fetch:", profileErr.message);

/* ── 4. Fetch latest metal rate on/before order date */
const orderDate = order.created_at.slice(0, 10); // "YYYY-MM-DD"
const { data: metalRates, error: rateErr } = await supabaseAdmin
  .from("metal_rates")
  .select("rate_per_gram, metal_type")
  .lte("effective_date", orderDate)
  .order("effective_date", { ascending: false })
  .limit(10);
if (rateErr) console.warn("[createInvoice] metal rate fetch:", rateErr.message);


/* ── 4b. Fetch current GST rate ──────────────────── */
const { data: taxSetting } = await supabaseAdmin
  .from("tax_settings")
  .select("rate")
  .eq("is_active", true)
  .eq("name", "GST")
  .maybeSingle();
const GST_RATE = taxSetting?.rate != null ? Number(taxSetting.rate) : 3;

  // Build a map: metal_type → rate_per_gram (latest per type)
  const rateMap = {};
  for (const r of (metalRates || [])) {
    if (!rateMap[r.metal_type]) rateMap[r.metal_type] = Number(r.rate_per_gram);
  }
  // Default fallback key — "gold" or the first available
  const defaultRate = rateMap["gold"] || rateMap["GOLD"] || Object.values(rateMap)[0] || 0;

  /* ── 5. Build invoice items array ──────────────── */
  const items = (orderItems || []).map((oi) => {
    const p            = oi.products || {};
    const grossWeight  = Number(p.weight          || 0);
    const netWeight    = Number(p.net_weight_grams || 0);

    // Pick gold rate by material_type, fallback to defaultRate
    const materialKey = (p.material_type || "gold").toLowerCase();
    const goldRate    = rateMap[materialKey] || rateMap[materialKey.toUpperCase()] || defaultRate;

    const metalValue  = +(netWeight * goldRate).toFixed(2);
    const makingValue = +calcMakingValue(p, metalValue).toFixed(2);
    const hmCharge    = Number(p.hallmark_charge || 0);
    const stoneValue  = Number(p.stone_value     || 0);
    const itemDisc    = Number(p.discount        || 0);

    // total_price: use stored order_items.total_price (confirmed at checkout)
    // This is the source of truth — do not recompute from live rates
    const totalPrice  = Number(oi.total_price);
    return {
      product_name: oi.product_name,
      id:           p.bn        || oi.product_sku || "",   // item code (products.bn)
      hsn_sac:      p.bn        || "711319",               // products.bn confirmed = HSN/SAC
      pcs:          oi.quantity,
      purity:       p.purity    || "",
      gross_weight: grossWeight,
      net_weight:   netWeight,
      rate:         goldRate,
      metal_value:  metalValue,
      making_value: makingValue,
      hm_charge:    hmCharge,
      other_charge: 0,
      stone_value:  stoneValue,
      diamond_value: 0,
      total_price:  totalPrice,
    };
  });

  /* ── 6. Compute invoice-level amounts ───────────── */
    const grossAmount    = Number(order.subtotal        || 0);
    const totalDiscount  = Number(order.discount_amount || 0);
    const shippingAmount = Number(order.shipping_amount || 0);
    const totalAmount    = Number(order.total_amount    || 0);

    // Prices are GST-inclusive, so extract the embedded tax rather than adding it again.
    const taxAmount      = +(grossAmount - grossAmount / (1 + GST_RATE / 100)).toFixed(2);
    const cgstRate       = GST_RATE / 2;
    const sgstRate       = GST_RATE / 2;
    const cgstAmount     = +(taxAmount / 2).toFixed(2);
    const sgstAmount     = +(taxAmount / 2).toFixed(2);
    const totalTaxValue  = +(cgstAmount + sgstAmount).toFixed(2);

    const invoiceAmount  = grossAmount; // already includes tax — do not add taxAmount on top
    const roundOff       = calcRoundOff(invoiceAmount);
    const netAmount      = totalAmount;
    const dueAmount      = order.payment_status === "paid" ? 0 : totalAmount;
    const amountInWords  = numberToWords(netAmount);

  /* ── 7. Build payment details from order ────────── */
  const paymentDetails = order.payment_method
    ? [{
        pmCode:     order.payment_method.toUpperCase(),
        bank:       "",
        cardNo:     "",
        chequeNo:   "",
        chequeDate: null,
        amount:     totalAmount - dueAmount,   // amount already paid
      }]
    : [];

  /* ── 8. Shipping address — merge profile phone ──── */
  const shippingAddress = {
    ...(order.shipping_address || {}),
    // profile phone fills in if shipping_address.phone is missing
    phone: order.shipping_address?.phone || profile?.phone || "",
  };

  /* ── 9. Generate PDF ────────────────────────────── */
  const invoiceId     = uuid();
  const invoiceNumber = generateInvoiceNumber();
  const invoiceDate   = new Date().toISOString();

  const pdfBytes = await buildInvoicePdf({
    invoiceNumber,
    invoiceDate,
    orderNumber:  order.order_number,
    memoNumber:   order.order_number,
    customerName: profile?.full_name  || "—",
    customerCode: "",        // not in profiles — add later if needed
    shippingAddress,
    items,
    subtotal:         grossAmount,
    totalDiscount,
    taxAmount,
    cgstRate,    cgstAmount,
    sgstRate,    sgstAmount,
    igstRate: 0, igstAmount: 0,
    cessAmount: 0,
    totalTaxValue,
    shippingAmount,
    discountAmount:   totalDiscount,
    grossAmount,
    invoiceAmount,
    adjustedAmount:   0,
    roundOff,
    netAmount,
    dueAmount,
    totalAmount,
    amountInWords,
    paymentDetails,
    adjustmentDetails: [],
  });

  /* ── 10. Upload to Supabase Storage ─────────────── */
  const storagePath = `${userId}/${orderId}/${invoiceNumber}.pdf`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from("invoices")
    .upload(storagePath, pdfBytes, { contentType: "application/pdf", upsert: true });

    
  if (uploadError) { console.error("[createInvoice] upload failed:", uploadError); throw uploadError; }

  /* ── 11. Public URL ──────────────────────────────── */
  const supabaseUrl = process.env.SUPABASE_URL.replace(/\/$/, "");
  const pdfUrl      = `${supabaseUrl}/storage/v1/object/public/invoices/${storagePath}`;
  console.log("[createInvoice] pdf_url:", pdfUrl);

  /* ── 12. Upsert invoices row ─────────────────────── */
  const { error: dbError } = await supabaseAdmin
    .from("invoices")
    .upsert(
      {
        id:               invoiceId,
        order_id:         orderId,
        user_id:          userId,
        invoice_number:   invoiceNumber,
        invoice_date:     invoiceDate,
        subtotal:         grossAmount,
        tax_amount:       taxAmount,
        shipping_amount:  shippingAmount,
        discount_amount:  totalDiscount,
        total_amount:     totalAmount,
        billing_address:  order.billing_address || shippingAddress,
        shipping_address: shippingAddress,
        items,
        status:           "issued",
        pdf_url:          pdfUrl,
      },
      { onConflict: "order_id" }
    );
  if (dbError) { console.error("[createInvoice] db upsert failed:", dbError); throw dbError; }
  
  console.log(`[createInvoice] invoice ${invoiceNumber} created for order ${order.order_number}`);
  return { invoiceId, invoiceNumber, pdfUrl };
}
