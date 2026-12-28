import type { InvitationData, InvitationPlan } from '@ruang-digital/business';
import { callDatabase } from './database';

export type PublicInvitation = { state: 'CLOSED' | 'EXPIRED' } | { state: 'LIVE'; kind: string; model: string; plan: InvitationPlan; data: InvitationData };
export interface OwnInvitation {
  slug: string; number: number; kind: string; model: string; plan: InvitationPlan | null; wanted: InvitationPlan; data: InvitationData; expires_at: string | null;
  state: 'OPEN' | 'HIDDEN' | 'EXPIRED'; qris: { payload: string; name: string } | null;
}
export type SaveOutcome = { status: 'RATE_LIMITED' | 'UNKNOWN' | 'HIDDEN' } | { status: 'OK'; token: string; slug: string; number: number; plan: InvitationPlan | null; wanted: InvitationPlan; is_new: boolean };

export const isSlug = (value: string) => /^[a-z0-9]+(-[a-z0-9]+)+$/.test(value) && value.length <= 60;
export const getInvitation = (slug: string) => callDatabase<PublicInvitation | null>('get_invitation', { p_slug: slug });
export const getOwnInvitation = (token: string) => callDatabase<OwnInvitation | null>('get_invitation_form', { p_token: token });
export const saveInvitation = (input: { token: string | null; submission: string | null; model: string; wanted: InvitationPlan; slug: string; data: InvitationData; ip: string }) =>
  callDatabase<SaveOutcome>('save_invitation', { p_token: input.token, p_submission: input.submission, p_kind: 'NIKAH', p_model: input.model, p_wanted: input.wanted, p_slug: input.slug, p_data: input.data, p_ip_hash: input.ip });
