import { createHmac } from 'node:crypto';
import { serviceLabel, type WebsiteInquiry } from '@ruang-digital/business';

export type InboundOutcome = 'accepted' | 'rate_limited' | 'unavailable';

/** Saves an inquiry through the service_role-only intake function. Never log inquiry contents. */
export async function saveInquiry(inquiry: WebsiteInquiry, ip: string): Promise<InboundOutcome> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return 'unavailable';
  try {
    const response = await fetch(`${url}/rest/v1/rpc/submit_website_inbound_request`, {
      method: 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
      // Legacy keys are JWTs and also need the Authorization header; sb_secret_ keys do not.
      headers: { 'Content-Type': 'application/json', apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({
        p_submission_id: inquiry.submissionId,
        p_sender_name: inquiry.name,
        p_sender_phone: inquiry.phone,
        p_sender_email: inquiry.email,
        p_company_name: inquiry.company,
        p_budget_range: inquiry.budget,
        p_message: `Kebutuhan: ${serviceLabel(inquiry.service)}\n\n${inquiry.message}`,
        p_service_interest: inquiry.service,
        p_ip_hash: createHmac('sha256', key).update(ip).digest('hex'),
      }),
    });
    if (!response.ok) { console.error('website_intake_failed', response.status); return 'unavailable'; }
    const result: unknown = await response.json();
    return result === 'ACCEPTED' ? 'accepted' : result === 'RATE_LIMITED' ? 'rate_limited' : 'unavailable';
  } catch (error) {
    console.error('website_intake_failed', error instanceof Error ? error.name : 'unknown');
    return 'unavailable';
  }
}
