import { CurrencyCode, OrderRecord, OrderShippingAddress, PaymentMethodId, ShippingMethodId } from '../types/archive';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(/\/$/, '');

type CheckoutPayload = {
  currency: CurrencyCode;
  shippingAddress: OrderShippingAddress;
  shippingMethod: ShippingMethodId;
  paymentMethod: PaymentMethodId;
  paymentMeta?: { cardBrand?: string; cardLast4?: string; upiId?: string };
  promoCode?: string;
  dedicationNote?: string;
  items: { productId: string; title: string; archiveRef: string; originBadge: string; artworkId: string; selectedSize: string; colorway: string; pleatArchitecture: 'traditional' | 'pre-pleated'; fallPico: boolean; blouseTailoring: boolean; quantity: number; unitPriceINR: number; }[];
};

async function json<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || 'The request could not be completed.');
  return data as T;
}

function authHeaders(token: string | null, contentType = false): HeadersInit {
  return {
    ...(contentType ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load secure payment. Please check your connection and try again.'));
    document.body.appendChild(script);
  });
}

export async function createOrder(token: string | null, payload: CheckoutPayload): Promise<OrderRecord> {
  if (!token) throw new Error('Please sign in before placing your order.');
  const address = payload.shippingAddress;
  const items = payload.items.map((item) => {
    const unitPrice = Number(item.unitPriceINR || 0);
    if (!unitPrice) throw new Error('Your bag has an invalid item price. Please add the item again.');
    return { productId: item.productId, quantity: item.quantity, unitPrice, selectedSize: item.selectedSize,
      colorway: item.colorway, pleatArchitecture: item.pleatArchitecture, fallPico: item.fallPico,
      blouseTailoring: item.blouseTailoring };
  });

  const created = await json<{
    orderId: string; orderNumber: string; totalAmount: number; subtotal: number; shippingAmount: number; discountAmount?: number;
    razorpayOrder: { id: string; amount: number; currency: string };
  }>(await fetch(`${API_BASE}/api/orders`, {
    method: 'POST', headers: authHeaders(token, true),
    body: JSON.stringify({ paymentMethod: 'razorpay', shippingMethod: payload.shippingMethod, couponCode: payload.promoCode, items, shippingAddress: {
      name: address.fullName, email: address.email, phone: address.phone,
      address: [address.addressLine1, address.addressLine2].filter(Boolean).join(', '),
      city: address.city, state: address.state, pincode: address.postalCode, country: address.country,
    } }),
  }));

  await loadRazorpay();
  const config = await json<{ razorpayKeyId: string | null }>(await fetch(`${API_BASE}/api/config/checkout`));
  if (!config.razorpayKeyId) throw new Error('Online payments are not configured yet. Please contact the store.');

  await new Promise<void>((resolve, reject) => {
    const RazorpayCtor = window.Razorpay;
    if (!RazorpayCtor) { reject(new Error('Razorpay checkout is unavailable.')); return; }
    const checkout = new RazorpayCtor({
      key: config.razorpayKeyId!, order_id: created.razorpayOrder.id,
      amount: created.razorpayOrder.amount, currency: created.razorpayOrder.currency,
      method: payload.paymentMethod === 'card' ? { card: true, upi: false } : { card: false, upi: true },
      name: 'Priyontor', description: `Order ${created.orderNumber}`,
      prefill: { name: address.fullName, email: address.email, contact: address.phone },
      notes: { order_id: created.orderId },
      handler: async (payment: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
        try {
          await json(await fetch(`${API_BASE}/api/payments/verify`, {
            method: 'POST', headers: authHeaders(token, true),
            body: JSON.stringify({ orderId: created.orderId, ...payment }),
          }));
          resolve();
        } catch (error) { reject(error); }
      },
      modal: { ondismiss: () => reject(new Error('Payment was cancelled. Your order has not been confirmed.')) },
    });
    checkout.on('payment.failed', (event: any) => reject(new Error(event?.error?.description || 'Payment failed. Please try again.')));
    checkout.open();
  });

  const grossSubtotal = payload.items.reduce((sum, item) => sum + Number(item.unitPriceINR) * item.quantity, 0);
  const discountFactor = grossSubtotal > 0 ? (grossSubtotal - Number(created.discountAmount || 0)) / grossSubtotal : 1;
  return {
    id: created.orderId, orderNumber: created.orderNumber, userId: null, status: 'confirmed',
    createdAt: new Date().toISOString(), estimatedDispatch: 'We will share dispatch updates by email.',
    currency: payload.currency, shippingAddress: address, shippingMethod: payload.shippingMethod,
    shippingLabel: payload.shippingMethod, shippingFeeINR: created.shippingAmount,
    paymentMethod: payload.paymentMethod, paymentSummary: 'Paid securely via Razorpay',
    promoCode: payload.promoCode, discountAmountINR: Number((created as any).discountAmount || 0),
    items: payload.items.map((item) => ({ productId: item.productId, title: item.title,
      archiveRef: item.archiveRef, originBadge: item.originBadge, artworkId: item.artworkId as any, selectedSize: item.selectedSize,
      colorway: item.colorway, pleatArchitecture: item.pleatArchitecture, fallPico: item.fallPico,
      blouseTailoring: item.blouseTailoring, quantity: item.quantity,
      unitPriceINR: Math.round(Number(item.unitPriceINR || 0) * discountFactor * 100) / 100,
      lineTotalINR: Math.round(Number(item.unitPriceINR) * discountFactor * item.quantity * 100) / 100 })),
    subtotalINR: created.subtotal, totalINR: created.totalAmount,
  };
}

export async function fetchPatronOrders(token: string | null): Promise<OrderRecord[]> {
  if (!token) return [];
  const data = await json<{ orders: any[] }>(await fetch(`${API_BASE}/api/orders`, { headers: authHeaders(token) }));
  return (data.orders || []).map((order) => ({
    id: order.id, orderNumber: order.order_number, userId: order.user_id, status: order.status,
    createdAt: order.created_at, estimatedDispatch: 'Dispatch updates will be shared by email.',
    currency: 'INR', shippingAddress: {
      fullName: order.shipping_address?.name || '', email: order.shipping_address?.email || '',
      phone: order.shipping_address?.phone || '', addressLine1: order.shipping_address?.address || '',
      city: order.shipping_address?.city || '', state: order.shipping_address?.state || '',
      postalCode: order.shipping_address?.pincode || '', country: order.shipping_address?.country || 'India',
    }, shippingMethod: order.shipping_method || 'india-courier',
    shippingLabel: order.shipping_method || 'India courier', shippingFeeINR: Number(order.shipping_amount || 0),
    paymentMethod: 'card', paymentSummary: order.payment_status === 'paid' ? 'Paid via Razorpay' : 'Payment pending',
    discountAmountINR: Number(order.discount_amount || 0),
    items: (order.order_items || []).map((item: any) => ({
      productId: item.product_id || '', title: item.product_name, archiveRef: '', originBadge: '',
      artworkId: 'empress-varanasi', selectedSize: item.variant_name || 'FREE SIZE', colorway: '',
      pleatArchitecture: 'traditional', fallPico: false, blouseTailoring: false,
      quantity: item.quantity, unitPriceINR: Number(item.unit_price), lineTotalINR: Number(item.total_price),
    })),
    subtotalINR: Number(order.subtotal), totalINR: Number(order.total_amount),
  })) as OrderRecord[];
}
