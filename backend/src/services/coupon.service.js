import { supabaseAdmin } from "../lib/supabaseAdmin.js";

export async function calculateCouponDiscount(code, items, subtotal) {
  const normalizedCode = String(code || "").trim().toUpperCase();
  if (!normalizedCode) throw new Error("Enter a coupon code");

  const { data: coupon, error } = await supabaseAdmin
    .from("coupons")
    .select("id, code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, used_count, is_active, starts_at, expires_at")
    .eq("code", normalizedCode)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  if (!coupon) throw new Error("This coupon is invalid or inactive");

  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) throw new Error("This coupon is not active yet");
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) throw new Error("This coupon has expired");
  if (coupon.usage_limit != null && Number(coupon.used_count || 0) >= Number(coupon.usage_limit)) throw new Error("This coupon has reached its usage limit");
  if (coupon.min_order_amount != null && subtotal < Number(coupon.min_order_amount)) throw new Error(`Minimum order value is ₹${Number(coupon.min_order_amount).toLocaleString("en-IN")}`);

  const ids = [...new Set(items.map(item => item.productId))];
  const { data: products, error: productError } = await supabaseAdmin
    .from("products")
    .select("id, material_type, net_weight_grams, making_charge_type, making_charge_value, discount")
    .in("id", ids);
  if (productError) throw productError;

  const { data: rates } = await supabaseAdmin
    .from("metal_rates")
    .select("metal_type, rate_per_gram, effective_date")
    .lte("effective_date", new Date().toISOString().slice(0, 10))
    .order("effective_date", { ascending: false });
  const rateByMetal = {};
  for (const row of rates || []) if (rateByMetal[row.metal_type] == null) rateByMetal[row.metal_type] = Number(row.rate_per_gram);
  const { data: tax } = await supabaseAdmin.from("tax_settings").select("rate").eq("is_active", true).eq("name", "GST").maybeSingle();
  const gstMultiplier = 1 + Number(tax?.rate ?? 3) / 100;
  const productMap = new Map((products || []).map(product => [product.id, product]));

  let eligibleMakingTotal = 0;
  const makingByItem = [];
  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) throw new Error("A product in your cart is no longer available");
    const value = Number(product.making_charge_value || 0);
    const weight = Number(product.net_weight_grams || 0);
    const goldValue = Number(rateByMetal[product.material_type] || 0) * weight;
    let making = product.making_charge_type === "fixed" ? value
      : product.making_charge_type === "per_gram" ? value * weight
      : product.making_charge_type === "percentage" ? goldValue * value / 100
      : 0;
    making *= 1 - Math.min(100, Math.max(0, Number(product.discount || 0))) / 100;
    making *= gstMultiplier * Number(item.quantity);
    makingByItem.push(making);
    eligibleMakingTotal += making;
  }

  const rawDiscount = coupon.discount_type === "percentage"
    ? eligibleMakingTotal * Number(coupon.discount_value) / 100
    : Number(coupon.discount_value);
  const discountAmount = Math.min(eligibleMakingTotal, rawDiscount, coupon.max_discount_amount == null ? Infinity : Number(coupon.max_discount_amount));
  if (discountAmount <= 0) throw new Error("This coupon does not apply to the items in your cart");

  return { coupon, discountAmount: Math.round(discountAmount * 100) / 100, eligibleMakingTotal, makingByItem };
}
