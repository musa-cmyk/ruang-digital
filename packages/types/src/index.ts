/**
 * @file packages/types/src/index.ts
 * @description Foundation shared types for Ruang Digital Developer Business Management System
 */

export * from './database';
import type { Json } from './database';

export type UserRole = 'OWNER' | 'ADMIN' | 'DEVELOPER' | 'FINANCE' | 'CLIENT';


export interface WorkspaceIdentity {
  id: string;
  name: string;
  slug: string;
  currency: 'IDR' | string;
  timezone: 'Asia/Jakarta' | string;
  locale: 'id-ID' | string;
}

export interface UserProfileIdentity {
  id: string;
  workspaceId: string;
  authUserId: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'ACTIVE' | 'DISABLED';
}

export type EntityId = string;

// =============================================================================
// Business Settings Domain Types & Read Models (Batch 1.4C)
// =============================================================================

export interface WorkspaceBusinessSettings {
  name: string;
  currency: string;
  timezone: string;
  locale: string;
}

export interface BusinessProfileRead {
  business_name: string;
  legal_name: string | null;
  email: string;
  phone: string;
  whatsapp_number: string | null;
  address: string;
  logo_url: string | null;
  website_url: string | null;
  tax_id: string | null;
}

export type BankAccountStatus = 'ACTIVE' | 'ARCHIVED';

export interface BankAccountRead {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  branch: string | null;
  is_default: boolean;
  status: BankAccountStatus;
  created_at: string;
  updated_at: string;
}

export const E_WALLET_PROVIDERS = ['DANA', 'OVO', 'GOPAY'] as const;
export type EWalletProvider = (typeof E_WALLET_PROVIDERS)[number];
export const E_WALLET_NAME: Record<EWalletProvider, string> = { DANA: 'DANA', OVO: 'OVO', GOPAY: 'GoPay' };

/** For QRIS, `number` is the text inside the code and `holder_name` the merchant name it carries. */
export type EWalletRead = {
  provider: EWalletProvider | 'QRIS';
  number: string;
  holder_name: string;
  is_active: boolean;
};

export type SaveEWalletInput = EWalletRead;
export const isEWallet = (wallet: EWalletRead): wallet is EWalletRead & { provider: EWalletProvider } => wallet.provider !== 'QRIS';

export interface AppSettingRead {
  id: string;
  key: string;
  value: Json;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface BusinessSettingsSnapshot {
  workspace: WorkspaceBusinessSettings;
  businessProfile: BusinessProfileRead | null;
  bankAccounts: BankAccountRead[];
  appSettings: AppSettingRead[];
}

// =============================================================================
// Business Settings Mutation Inputs
// =============================================================================

export interface SaveBusinessProfileInput {
  business_name: string;
  email: string;
  phone: string;
  address: string;
  legal_name?: string | null;
  whatsapp_number?: string | null;
  logo_url?: string | null;
  website_url?: string | null;
  tax_id?: string | null;
}

export interface UpdateWorkspaceBusinessSettingsInput {
  name: string;
  currency: string;
  timezone: string;
  locale: string;
}

export interface CreateBankAccountInput {
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  branch?: string | null;
  is_default?: boolean;
}

export interface UpdateBankAccountInput {
  bank_name?: string;
  account_number?: string;
  account_holder_name?: string;
  branch?: string | null;
}


// =============================================================================
// Business Settings Typed Error Model
// =============================================================================

export type BusinessSettingsErrorCode =
  | 'UNAUTHENTICATED'
  | 'UNAUTHORIZED'
  | 'MFA_REQUIRED'
  | 'VALIDATION_ERROR'
  | 'BUSINESS_PROFILE_CONFLICT'
  | 'BANK_DEFAULT_INVARIANT'
  | 'NOT_FOUND'
  | 'DATABASE_ERROR';

export interface BusinessSettingsError {
  code: BusinessSettingsErrorCode;
  message: string;
  field?: string;
}

export type BusinessSettingsResult<T> =
  | { success: true; data: T }
  | { success: false; error: BusinessSettingsError };

// =============================================================================
// Lead Domain Types (Batch 2.FT1)
// =============================================================================

export type LeadSource =
  | 'WEBSITE'
  | 'RFQ'
  | 'WHATSAPP'
  | 'REFERRAL'
  | 'INSTAGRAM'
  | 'PHONE'
  | 'MEETING'
  | 'MANUAL';

export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'DISCUSSION'
  | 'QUALIFIED'
  | 'QUOTATION'
  | 'CONVERTED'
  | 'NOT_QUALIFIED'
  | 'LOST';

export interface LeadRead {
  id: string;
  workspace_id: string;
  inbound_request_id: string | null;
  client_id: string | null;
  title: string;
  contact_name: string;
  contact_email: string | null;
  contact_phone: string | null;
  company_name: string | null;
  source: LeadSource;
  status: LeadStatus;
  estimated_value: number | null;
  follow_up_date: string | null;
  lost_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
}

export interface CreateLeadInput {
  title: string;
  contact_name: string;
  source: LeadSource;
  client_id?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  company_name?: string | null;
  estimated_value?: number | null;
  follow_up_date?: string | null;
  notes?: string | null;
}

export interface UpdateLeadInput {
  title?: string;
  contact_name?: string;
  source?: LeadSource;
  client_id?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  company_name?: string | null;
  estimated_value?: number | null;
  follow_up_date?: string | null;
  lost_reason?: string | null;
  notes?: string | null;
}

// =============================================================================
// Client Domain Types (Batch 2.FT2)
// =============================================================================

export type ClientType = 'INDIVIDUAL' | 'COMPANY' | 'ORGANIZATION';
export type ClientStatus = 'ACTIVE' | 'ARCHIVED';

export interface ClientRead {
  id: string;
  workspace_id: string;
  name: string;
  type: ClientType;
  email: string | null;
  phone: string | null;
  address: string | null;
  tax_id: string | null;
  status: ClientStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
}

export type Client = ClientRead;

export interface CreateClientInput {
  name: string;
  type: ClientType;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  tax_id?: string | null;
  notes?: string | null;
}

export interface UpdateClientInput {
  name?: string;
  type?: ClientType;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  tax_id?: string | null;
  notes?: string | null;
}

// =============================================================================
// Client Contact Domain Types (Batch 2.FT2)
// =============================================================================

export interface ClientContactRead {
  id: string;
  client_id: string;
  name: string;
  position: string | null;
  email: string | null;
  phone: string | null;
  is_primary: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type ClientContact = ClientContactRead;

export interface CreateClientContactInput {
  name: string;
  position?: string | null;
  email?: string | null;
  phone?: string | null;
  is_primary?: boolean;
  notes?: string | null;
}

export interface UpdateClientContactInput {
  name?: string;
  position?: string | null;
  email?: string | null;
  phone?: string | null;
  is_primary?: boolean;
  notes?: string | null;
}

// =============================================================================
// Client Communication Domain Types (Batch 2.FT2)
// =============================================================================

export type CommunicationType = 'INBOUND' | 'OUTBOUND';

export interface ClientCommunicationRead {
  id: string;
  client_id: string;
  project_id: string | null;
  lead_id: string | null;
  channel: string;
  type: CommunicationType;
  summary: string;
  follow_up_date: string | null;
  communication_at: string;
  created_at: string;
  created_by: string;
}

export type ClientCommunication = ClientCommunicationRead;

export interface CreateClientCommunicationInput {
  channel: string;
  type: CommunicationType;
  summary: string;
  follow_up_date?: string | null;
  communication_at?: string;
  project_id?: string | null;
  lead_id?: string | null;
}

export interface UpdateClientCommunicationInput {
  channel?: string;
  type?: CommunicationType;
  summary?: string;
  follow_up_date?: string | null;
  communication_at?: string;
  project_id?: string | null;
  lead_id?: string | null;
}

// =============================================================================
// Inbound Request Domain Types (Batch 2.FT2)
// =============================================================================

export type InboundRequestSource =
  | 'WEBSITE'
  | 'RFQ'
  | 'WHATSAPP'
  | 'INSTAGRAM'
  | 'REFERRAL'
  | 'PHONE'
  | 'MEETING'
  | 'MANUAL';

export type InboundRequestStatus =
  | 'NEW'
  | 'REVIEWED'
  | 'CONVERTED'
  | 'REJECTED'
  | 'ARCHIVED';

export interface InboundRequestRead {
  id: string;
  workspace_id: string;
  source: InboundRequestSource;
  sender_name: string;
  sender_email: string | null;
  sender_phone: string | null;
  company_name: string | null;
  service_id: string | null;
  service_package_id: string | null;
  budget_range: string | null;
  message: string;
  raw_payload: Json | null;
  status: InboundRequestStatus;
  converted_client_id: string | null;
  converted_lead_id: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
  /** The link the sender follows the order with. */
  tracking_token: string;
}

export type InboundRequest = InboundRequestRead;

export interface CreateInboundRequestInput {
  source: InboundRequestSource;
  sender_name: string;
  message: string;
  sender_email?: string | null;
  sender_phone?: string | null;
  company_name?: string | null;
  service_id?: string | null;
  service_package_id?: string | null;
  budget_range?: string | null;
  raw_payload?: Json | null;
}

export interface UpdateInboundRequestInput {
  sender_name?: string;
  sender_email?: string | null;
  sender_phone?: string | null;
  company_name?: string | null;
  service_id?: string | null;
  service_package_id?: string | null;
  budget_range?: string | null;
  message?: string;
  raw_payload?: Json | null;
}

export interface ConvertInboundToLeadInput {
  inboundRequestId: string;
  title: string;
  clientId?: string | null;
  estimatedValue?: number | null;
  followUpDate?: string | null;
  notes?: string | null;
}

// =============================================================================
// CRM Typed Error & Result Models (Batch 2.FT2)
// =============================================================================

export type CrmErrorCode =
  | 'UNAUTHENTICATED'
  | 'UNAUTHORIZED'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'DATABASE_ERROR'
  | 'ATOMIC_OPERATION_REQUIRED';

export interface CrmError {
  code: CrmErrorCode;
  message: string;
  field?: string;
}

export type CrmResult<T> =
  | { success: true; data: T }
  | { success: false; error: CrmError };

// =============================================================================
// Services & Catalog Domain Types (Batch 3.FT1)
// =============================================================================

export type ServicePricingType = 'FIXED' | 'STARTING_FROM' | 'REQUEST_QUOTATION';

export interface NumberSequenceRead {
  id: string;
  workspace_id: string;
  sequence_key: string;
  prefix: string;
  next_value: number;
  padding: number;
  created_at: string;
  updated_at: string;
}

export type NumberSequence = NumberSequenceRead;

export interface ServiceRead {
  id: string;
  workspace_id: string;
  name: string;
  category: string;
  internal_description: string | null;
  public_title: string | null;
  public_description: string | null;
  pricing_type: ServicePricingType;
  starting_price: number | null;
  estimated_duration_days: number | null;
  default_revision_cycles: number;
  is_public: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
}

export type Service = ServiceRead;

export interface CreateServiceInput {
  name: string;
  category: string;
  pricing_type: ServicePricingType;
  internal_description?: string | null;
  public_title?: string | null;
  public_description?: string | null;
  starting_price?: number | null;
  estimated_duration_days?: number | null;
  default_revision_cycles?: number;
  is_public?: boolean;
}

export interface UpdateServiceInput {
  name?: string;
  category?: string;
  pricing_type?: ServicePricingType;
  internal_description?: string | null;
  public_title?: string | null;
  public_description?: string | null;
  starting_price?: number | null;
  estimated_duration_days?: number | null;
  default_revision_cycles?: number;
  is_public?: boolean;
  is_active?: boolean;
}

export interface ServicePackageRead {
  id: string;
  workspace_id: string;
  service_id: string;
  name: string;
  internal_description: string | null;
  public_description: string | null;
  pricing_type: ServicePricingType;
  price: number | null;
  estimated_duration_days: number | null;
  revision_cycles: number;
  is_public: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
}

export type ServicePackage = ServicePackageRead;

export interface CreateServicePackageInput {
  service_id: string;
  name: string;
  pricing_type: ServicePricingType;
  internal_description?: string | null;
  public_description?: string | null;
  price?: number | null;
  estimated_duration_days?: number | null;
  revision_cycles?: number;
  is_public?: boolean;
}

export interface UpdateServicePackageInput {
  name?: string;
  pricing_type?: ServicePricingType;
  internal_description?: string | null;
  public_description?: string | null;
  price?: number | null;
  estimated_duration_days?: number | null;
  revision_cycles?: number;
  is_public?: boolean;
  is_active?: boolean;
}

export interface ServicePackageFeatureRead {
  id: string;
  service_package_id: string;
  feature: string;
  sort_order: number;
  created_at: string;
}

export type ServicePackageFeature = ServicePackageFeatureRead;

export interface CreatePackageFeatureInput {
  service_package_id: string;
  feature: string;
  sort_order?: number;
}

export interface UpdatePackageFeatureInput {
  feature?: string;
  sort_order?: number;
}

// =============================================================================
// Quotations Domain Types (Batch 3.FT1)
// =============================================================================

export type QuotationStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'SENT'
  | 'NEGOTIATION'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'SUPERSEDED';

export interface QuotationRead {
  id: string;
  workspace_id: string;
  client_id: string | null;
  lead_id: string | null;
  quotation_number: string | null;
  /** Practice document: own number series, left out of every total. */
  is_practice: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
}

export type Quotation = QuotationRead;

export interface CreateQuotationInput {
  client_id?: string | null;
  lead_id?: string | null;
}

export interface QuotationVersionRead {
  id: string;
  quotation_id: string;
  version_number: number;
  status: QuotationStatus;
  scope: string | null;
  timeline: string | null;
  payment_terms: string | null;
  revision_terms: string | null;
  valid_until: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  created_at: string;
  created_by: string | null;
  public_token: string;
  accepted_name: string | null;
  accepted_at: string | null;
}

export type QuotationVersion = QuotationVersionRead;

export interface CreateQuotationVersionDraftInput {
  scope?: string | null;
  timeline?: string | null;
  payment_terms?: string | null;
  revision_terms?: string | null;
  valid_until?: string | null;
  discount?: number;
  tax?: number;
}

export interface UpdateDraftQuotationVersionInput {
  scope?: string | null;
  timeline?: string | null;
  payment_terms?: string | null;
  revision_terms?: string | null;
  valid_until?: string | null;
  discount?: number;
  tax?: number;
}

export interface QuotationItemRead {
  id: string;
  quotation_version_id: string;
  service_id: string | null;
  service_package_id: string | null;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  discount: number;
  total: number;
  sort_order: number;
  created_at: string;
}

export type QuotationItem = QuotationItemRead;

export interface CreateQuotationItemInput {
  description: string;
  quantity?: number;
  unit?: string;
  unit_price: number;
  discount?: number;
  sort_order?: number;
  service_id?: string | null;
  service_package_id?: string | null;
}

export interface UpdateQuotationItemInput {
  description?: string;
  quantity?: number;
  unit?: string;
  unit_price?: number;
  discount?: number;
  sort_order?: number;
  service_id?: string | null;
  service_package_id?: string | null;
}

// =============================================================================
// Finance: invoices, payments and gateway settlement
// =============================================================================

export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'VOID';
export type InvoicePaymentStatus = 'DRAFT' | 'ISSUED' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'VOID';
export type PaymentMethod = 'BANK_TRANSFER' | 'E_WALLET' | 'CASH' | 'OTHER' | 'GATEWAY';

export type InvoiceRead = {
  id: string;
  workspace_id: string;
  client_id: string;
  quotation_version_id: string | null;
  invoice_number: string | null;
  /** Practice document: own number series, left out of every total. */
  is_practice: boolean;
  status: InvoiceStatus;
  due_date: string | null;
  notes: string | null;
  total: number;
  public_token: string;
  issued_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
};

/** Invoice with its derived payment state (view invoice_overview). */
export type InvoiceOverview = InvoiceRead & {
  client_name: string;
  client_phone: string | null;
  paid: number;
  /** Lowered by credit notes; not money received. */
  credited: number;
  /** Already taken off total. */
  discount: number;
  client_email: string | null;
  client_address: string | null;
  balance: number;
  payment_status: InvoicePaymentStatus;
};

export type InvoiceItemRead = {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total: number;
  sort_order: number;
};

export type PaymentRead = {
  id: string;
  workspace_id: string;
  client_id: string;
  amount: number;
  method: PaymentMethod;
  paid_at: string;
  reference: string | null;
  is_test: boolean;
  status: 'VALID' | 'REVERSED';
  reversed_at: string | null;
  reversal_reason: string | null;
  gateway_order_id: string | null;
  request_id: string | null;
  created_at: string;
  created_by: string | null;
};

export type PaymentAllocationRead = { id: string; payment_id: string; invoice_id: string; amount: number; created_at: string };

export interface InvoiceItemInput {
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
}

// =============================================================================
// Projects, milestones and tasks
// =============================================================================

export type ProjectStatus = 'PLANNED' | 'IN_PROGRESS' | 'WAITING_CLIENT' | 'BLOCKED' | 'REVIEW' | 'REVISION' | 'READY_TO_DEPLOY' | 'DEPLOYED' | 'HANDOVER' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE' | 'CANCELLED';
export type TaskPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export type ProjectRead = {
  id: string;
  workspace_id: string;
  client_id: string;
  quotation_version_id: string | null;
  name: string;
  description: string | null;
  status: ProjectStatus;
  status_note: string | null;
  status_changed_at: string;
  start_date: string | null;
  deadline: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  /** The client's own link, and what the client reads there. */
  /** PRJ-0001, given by the database. */
  project_number: string;
  tracking_token: string;
  inbound_request_id: string | null;
  client_note: string | null;
  client_note_at: string | null;
};

/** Project with calculated progress and lateness (view project_overview). */
export type ProjectOverview = Omit<ProjectRead, 'tracking_token' | 'inbound_request_id' | 'client_note' | 'client_note_at'> & { client_name: string; client_email: string | null; progress: number; open_tasks: number; total_tasks: number; is_overdue: boolean };
export type MilestoneRead = { id: string; project_id: string; name: string; weight: number; is_done: boolean; sort_order: number; created_at: string };
export type TaskRead = {
  id: string;
  project_id: string;
  milestone_id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  blocker_reason: string | null;
  completed_at: string | null;
  created_at: string;
};

/** What a client says about the work. Written through a secret link, or typed in by the owner. */
export type TestimonialRead = {
  id: string;
  workspace_id: string;
  recipient_name: string;
  public_token: string;
  source: 'OWNER' | 'CLIENT' | 'VISITOR';
  about: string | null;
  portfolio_item_id: string | null;
  project_id: string | null;
  author_name: string | null;
  author_role: string | null;
  quote: string | null;
  avatar: 'pria' | 'wanita' | 'hijab' | 'peci' | 'kacamata' | 'topi';
  allowed: boolean;
  is_published: boolean;
  submitted_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Work shown on the public website once published. */
export type PortfolioCategory = 'website' | 'kasir' | 'sekolah' | 'template' | 'android';
export type PortfolioItemRead = {
  id: string;
  workspace_id: string;
  project_id: string | null;
  title: string;
  category: PortfolioCategory;
  summary: string;
  live_url: string | null;
  image_path: string | null;
  phone_image_path: string | null;
  story_problem: string | null;
  story_built: string | null;
  story_result: string | null;
  client_allowed: boolean;
  is_published: boolean;
  is_featured: boolean;
  /** Free for anyone, so it also stands on the storefront's free shelf. */
  is_free: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

/** What a visitor's browser thinks of a work. The website shows stars and likes, never dislikes. */
export type WorkRatingRead = { portfolio_item_id: string; visitor: string; workspace_id: string; stars: number | null; vote: number | null; ip_hash: string; created_at: string; updated_at: string };
/** A visitor's wish or problem with a free work. */
/** Columns the OWNER may read. The edit link and the visitor code stay out. */
export type InvitationRead = { id: string; workspace_id: string; number: number; slug: string; kind: string; model: string; plan: string | null; wanted: string; price: number | null; data: Json; is_hidden: boolean; created_at: string; updated_at: string; activated_at: string | null; expires_at: string | null };
export type WorkFeedbackRead = { id: string; workspace_id: string; portfolio_item_id: string; submission_id: string; name: string | null; message: string; status: 'NEW' | 'DONE'; ip_hash: string; created_at: string };

/** Money that does not pass through an invoice. */
export type CashDirection = 'IN' | 'OUT';
export type CashEntryRead = {
  id: string;
  workspace_id: string;
  direction: CashDirection;
  entry_date: string;
  description: string;
  category: string;
  amount: number;
  project_id: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
};

/** Digital product on the storefront, sold through the owner's Lynk.id page. */
export type StoreAudience = 'sekolah' | 'usaha' | 'umum';
export type StoreCoverArt = 'tabel' | 'web' | 'hp' | 'hitung' | 'buku';
export type StoreCoverColor = 'hijau' | 'jingga' | 'lime' | 'navy' | 'biru';
export type StoreProductRead = {
  id: string;
  workspace_id: string;
  slug: string;
  name: string;
  tagline: string;
  audience: StoreAudience;
  cover_art: StoreCoverArt;
  cover_color: StoreCoverColor;
  /** The product's own cover. Null: drawn from cover_art and cover_color. */
  cover_path: string | null;
  image_path: string | null;
  price: number;
  promo_price: number | null;
  promo_from: string | null;
  promo_until: string | null;
  buy_url: string | null;
  sample_url: string | null;
  receives: string;
  needs: string | null;
  limits: string | null;
  sort_order: number;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type RecordKind = 'REQUEST' | 'PRODUCT' | 'CONTRACT' | 'MAINTENANCE' | 'DEPLOYMENT' | 'INCIDENT' | 'HANDOVER' | 'DOCUMENT';
export type ChecklistItem = { text: string; done: boolean };
/** One row of the lists around a project. What each field means differs per kind; see the owner app's records/kinds.ts. */
export type WorkRecordRead = {
  id: string;
  workspace_id: string;
  kind: RecordKind;
  title: string;
  client_id: string | null;
  project_id: string | null;
  product_id: string | null;
  category: string | null;
  status: string;
  amount: number | null;
  start_date: string | null;
  end_date: string | null;
  link: string | null;
  note: string | null;
  checklist: ChecklistItem[];
  created_at: string;
  updated_at: string;
  created_by: string | null;
};
export type WorkRecordValues = Pick<WorkRecordRead, 'title' | 'client_id' | 'project_id' | 'product_id' | 'category' | 'status' | 'amount' | 'start_date' | 'end_date' | 'link' | 'note' | 'checklist'>;

export type BriefStatus = 'NEW' | 'DISCUSS' | 'READY' | 'OFFERED' | 'DROPPED';
/** What a client wants: their story, the answers so far, and the outline agreed on. */
export type BriefRead = {
  id: string;
  workspace_id: string;
  number: number;
  title: string;
  service: string;
  status: BriefStatus;
  inbound_request_id: string | null;
  lead_id: string | null;
  client_id: string | null;
  answers: Record<string, string>;
  /** What the client sent last through the complete form; null when they never did. */
  client_form: { service: string; answers: Record<string, string>; files_by: 'upload' | 'whatsapp' | 'none'; terms: string; sent_at: string } | null;
  outline: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
};

export type CreditNoteRead = {
  id: string;
  workspace_id: string;
  invoice_id: string;
  credit_number: string;
  amount: number;
  reason: string;
  created_at: string;
  created_by: string | null;
};
export type BoxItemRead = { id: string; workspace_id: string; code: string; kind: 'TEMPLATE' | 'UNDANGAN' | 'JURNAL' | 'APLIKASI' | 'LAINNYA'; title: string; summary: string | null; picture_path: string | null; link: string | null; price: number | null; file_path: string | null; file_name: string | null; file_size: number | null; is_published: boolean; created_at: string; updated_at: string };
export type PriceListRead = { workspace_id: string; code: string; price: number; promo_price: number | null; promo_from: string | null; promo_until: string | null; updated_at: string };
export type PushDeviceRead = { id: string; workspace_id: string; endpoint: string; p256dh: string; auth: string; label: string; created_at: string };
export type PurchaseRead = { id: string; workspace_id: string; number: number; token: string; buyer_name: string; buyer_phone: string | null; buyer_email: string | null; title: string; codes: string[]; all_templates: boolean; price: number; cut: number; amount: number; status: 'WAITING' | 'CLAIMED' | 'PAID' | 'CANCELLED'; method: 'QRIS' | 'DANA' | 'OVO' | 'GOPAY' | 'BANK' | null; claimed_at: string | null; paid_at: string | null; invoice_id: string | null; key_id: string | null; created_at: string };
export type BoxKeyRead = { id: string; workspace_id: string; number: number; token: string; holder: string; codes: string[]; all_templates: boolean; is_closed: boolean; downloads: number; created_at: string; last_used_at: string | null };

/** `page`, a whole page made by hand, is large and only read when needed. */
export type DemoRead = { id: string; workspace_id: string; number: number; token: string; kind: 'AUTO' | 'CUSTOM'; status: 'WAITING' | 'READY' | 'CLOSED'; model: string | null; business: string; town: string; headline: string | null; phone: string; email: string; story: string | null; refs: string | null; page: string | null; may_show: boolean; shown_as: string | null; choice: 'FREE' | 'PAID' | null; chosen_at: string | null; handled_at: string | null; visits: number; created_at: string; ready_at: string | null; expires_at: string | null };
/** One email to a client. `ref_id` is the request, receipt, invoice or purchase it is about. */
export type ClientMailKind = 'ORDER' | 'RECEIPT' | 'BILL' | 'PAID' | 'PURCHASE' | 'DEMO' | 'TEST';
export type ClientMailRead = { id: string; workspace_id: string; kind: ClientMailKind; ref_id: string; to_email: string; status: 'PENDING' | 'SENT' | 'FAILED'; problem: 'LOGIN' | 'ADDRESS' | 'LIMIT' | 'CONNECTION' | 'CONTENT' | null; taken_at: string | null; sent_at: string | null; created_at: string };
/** `sheet` is what the client was given that day. */
export type ProjectReceiptRead = { id: string; workspace_id: string; project_id: string; receipt_number: string; is_practice: boolean; sheet: unknown; issued_at: string };
