import { supabase } from '../integrations/supabase/client';

export interface ContactInquiryPayload {
  fullName: string;
  email: string;
  phone: string;
  topic: string;
  visitDate?: string;
  message: string;
}
export interface ContactInquiryReceipt {
  id: string;
  referenceNumber: string;
  topic: string;
  visitDate?: string;
  createdAt: string;
}

export async function submitContactInquiry(
  _token: string | null,
  payload: ContactInquiryPayload,
): Promise<ContactInquiryReceipt> {
  const { data: { user } } = await supabase.auth.getUser();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const { error } = await supabase.from('contact_inquiries').insert({
    id, user_id: user?.id || null,
    full_name: payload.fullName.trim(), email: payload.email.trim().toLowerCase(),
    phone: payload.phone.trim(), topic: payload.topic,
    visit_date: payload.visitDate || null, message: payload.message.trim(),
  });
  if (error) throw new Error(error.message || 'Unable to submit your enquiry right now.');
  const referenceNumber = `PRY-${new Date(createdAt).getFullYear()}-${id.slice(0, 8).toUpperCase()}`;
  return { id, referenceNumber, topic: payload.topic, visitDate: payload.visitDate, createdAt };
}
