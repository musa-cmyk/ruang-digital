import type { InvitationData, InvitationPlan, PhotoPlace } from '@ruang-digital/business';
import { callDatabase } from './database';

export type PublicInvitation = { state: 'CLOSED' | 'EXPIRED' } | { state: 'LIVE'; kind: string; model: string; plan: InvitationPlan; data: InvitationData; photos: PhotoVersions };
export type PhotoVersions = Partial<Record<PhotoPlace, string>>;
export interface OwnInvitation {
  slug: string; number: number; kind: string; model: string; plan: InvitationPlan | null; wanted: InvitationPlan; /** Kept from the day it was ordered; null: the usual price. */ price: number | null; data: InvitationData; expires_at: string | null;
  photos: PhotoVersions; state: 'OPEN' | 'HIDDEN' | 'EXPIRED'; qris: { payload: string; name: string } | null;
}
export type SaveOutcome = { status: 'RATE_LIMITED' | 'UNKNOWN' | 'HIDDEN' } | { status: 'OK'; token: string; slug: string; number: number; plan: InvitationPlan | null; wanted: InvitationPlan; is_new: boolean };

export const isSlug = (value: string) => /^[a-z0-9]+(-[a-z0-9]+)+$/.test(value) && value.length <= 60;
export const getInvitation = (slug: string) => callDatabase<PublicInvitation | null>('get_invitation', { p_slug: slug });
export const getOwnInvitation = (token: string) => callDatabase<OwnInvitation | null>('get_invitation_form', { p_token: token });
export const saveInvitation = (input: { token: string | null; submission: string | null; kind: string; model: string; wanted: InvitationPlan; slug: string; data: InvitationData; ip: string }) =>
  callDatabase<SaveOutcome>('save_invitation', { p_token: input.token, p_submission: input.submission, p_kind: input.kind, p_model: input.model, p_wanted: input.wanted, p_slug: input.slug, p_data: input.data, p_ip_hash: input.ip });
export const savePhoto = (token: string, place: PhotoPlace, mime: string | null, body: string | null) => callDatabase<{ status: 'OK' | 'UNKNOWN' | 'HIDDEN' | 'NOT_IN_PLAN' | 'FULL'; version?: string | null }>('save_invitation_photo', { p_token: token, p_place: place, p_mime: mime, p_body: body });
export const getPhoto = (slug: string | null, token: string | null, place: PhotoPlace) => callDatabase<{ mime: string; version: string; body: string } | null>('get_invitation_photo', { p_slug: slug, p_token: token, p_place: place });
/** Addresses of the photos on the page of a guest. The version makes a changed photo a new address. */
export const photoLinks = (slug: string, photos: PhotoVersions) => Object.fromEntries(Object.entries(photos).map(([place, version]) => [place, `/undangan/${slug}/foto/${place}?v=${version}`])) as Partial<Record<PhotoPlace, string>>;
