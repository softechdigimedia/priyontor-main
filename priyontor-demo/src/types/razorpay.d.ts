interface RazorpayPaymentResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
interface RazorpayOptions {
  key: string; order_id: string; amount: number; currency: string; name: string; description?: string;
  prefill?: { name?: string; email?: string; contact?: string }; notes?: Record<string, string>;
  method?: { card?: boolean; upi?: boolean };
  handler: (response: RazorpayPaymentResponse) => void; modal?: { ondismiss?: () => void };
}
interface RazorpayInstance {
  open(): void;
  on(event: string, callback: (event: any) => void): void;
}
interface Window { Razorpay?: new (options: RazorpayOptions) => RazorpayInstance; }
