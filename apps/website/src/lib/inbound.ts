import { createHmac } from 'node:crypto';
import { callDatabase } from './database';
import { serviceLabel, type WebsiteInquiry } from '@ruang-digital/business';

export type InboundOutcome = 'accepted' | 'rate_limited' | 'unavailable';

/** Saves an inquiry through the service_role-only intake function. Never log inquiry contents. */
export async function saveInquiry(inquiry: WebsiteInquiry, ip: string): Promise<InboundOutcome> {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return 'unavailable';
  try {
    const result = await callDatabase<unknown>('submit_website_inbound_request', {
      p_submission_id: inquiry.submissionId,
      p_sender_name: inquiry.name,
      p_sender_phone: inquiry.phone,
      p_sender_email: inquiry.email,
      p_company_name: inquiry.company,
      p_budget_range: inquiry.budget,
      p_message: `Kebutuhan: ${serviceLabel(inquiry.service)}\n\n${inquiry.message}`,
      p_service_interest: inquiry.service,
      p_ip_hash: createHmac('sha256', key).update(ip).digest('hex'),
    });
    return result === 'ACCEPTED' ? 'accepted' : result === 'RATE_LIMITED' ? 'rate_limited' : 'unavailable';
  } catch (error) {
    console.error('website_intake_failed', error instanceof Error ? error.message : 'unknown');
    return 'unavailable';
  }
}
