import { unstable_cache } from 'next/cache';
import { callDatabase } from './database';
import { openPlace, type Place } from './order-form';

export type DemoChoice = 'FREE' | 'PAID';
export type Demo = { state: 'WAITING'; business: string; number: number; files: Array<{ path: string; size: number }> } | { state: 'ENDED'; business: string; model: string | null }
  | { state: 'READY'; business: string; number: number; kind: 'AUTO' | 'CUSTOM'; model: string | null; has_page: boolean; town: string; headline: string | null; phone: string; until: string; choice: DemoChoice | null };
export interface ShownDemo { id: string; name: string; model: string | null; town: string; headline: string | null; has_page: boolean; own_name: boolean }
export interface DemoInput { submission: string; kind: 'AUTO' | 'CUSTOM'; model: string | null; business: string; town: string; headline: string | null; phone: string; email: string; story: string | null; refs: string | null; mayShow: boolean; ip: string }
type Made = { status: 'OK'; token: string; number: number; is_new: boolean } | { status: 'LIMIT'; again: string } | { status: 'RATE_LIMITED' };

export const createDemo = (demo: DemoInput) => callDatabase<Made>('create_demo', { p_submission: demo.submission, p_kind: demo.kind, p_model: demo.model, p_business: demo.business, p_town: demo.town, p_headline: demo.headline, p_phone: demo.phone, p_email: demo.email, p_story: demo.story, p_refs: demo.refs, p_may_show: demo.mayShow, p_ip_hash: demo.ip });
export const getDemo = (token: string) => callDatabase<Demo | null>('get_demo', { p_token: token });
export const getDemoPage = (token: string) => callDatabase<string | null>('get_demo_page', { p_token: token });
export const countDemoVisit = (token: string) => callDatabase<null>('count_demo_visit', { p_token: token });
export const chooseDemo = (token: string, choice: DemoChoice) => callDatabase<{ is_new: boolean; business: string; model: string | null; number: number } | null>('choose_demo', { p_token: token, p_choice: choice });
export const openDemoUpload = (token: string, name: string, size: number) => openPlace(() => callDatabase<Place | null>('get_demo_upload', { p_token: token }), name, size);
export const getShownDemos = unstable_cache(() => callDatabase<ShownDemo[]>('get_shown_demos', {}), ['demo-pajangan-1'], { revalidate: 120 });
export const getShownDemoPage = (id: string) => callDatabase<string | null>('get_shown_demo_page', { p_id: id });
