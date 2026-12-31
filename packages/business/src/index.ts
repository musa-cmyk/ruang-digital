/**
 * @file packages/business/src/index.ts
 * @description Foundation business boundary definitions for Ruang Digital
 */

export const BUSINESS_MODULE_NAMES = [
  'auth',
  'inbox',
  'crm',
  'sales',
  'projects',
  'finance',
  'operations',
  'documents',
  'notifications',
  'reports',
] as const;

export type BusinessModuleName = (typeof BUSINESS_MODULE_NAMES)[number];

export * from './settings-validation';
export * from './qris';
export * from './boxqu';
export * from './lead-validation';
export {
  CANONICAL_CLIENT_TYPES,
  CANONICAL_COMMUNICATION_TYPES,
  ALLOWED_CREATE_CLIENT_FIELDS,
  ALLOWED_UPDATE_CLIENT_FIELDS,
  ALLOWED_CREATE_CONTACT_FIELDS,
  ALLOWED_UPDATE_CONTACT_FIELDS,
  ALLOWED_CREATE_COMMUNICATION_FIELDS,
  ALLOWED_UPDATE_COMMUNICATION_FIELDS,
  isCanonicalClientType,
  isCanonicalCommunicationType,
  validateCreateClientInput,
  validateUpdateClientInput,
  validateCreateContactInput,
  validateUpdateContactInput,
  validateCreateCommunicationInput,
  validateUpdateCommunicationInput,
  type ClientType,
  type ClientStatus,
  type CommunicationType,
  type ClientValidationResult,
} from './client-validation';
export {
  CANONICAL_INBOUND_SOURCES,
  CANONICAL_INBOUND_STATUSES,
  ALLOWED_CREATE_INBOUND_FIELDS,
  ALLOWED_UPDATE_INBOUND_FIELDS,
  ALLOWED_CONVERT_INBOUND_FIELDS,
  isCanonicalInboundSource,
  isCanonicalInboundStatus,
  validateCreateInboundRequestInput,
  validateUpdateInboundRequestInput,
  validateConvertInboundToLeadInput,
  type InboundRequestSource,
  type InboundRequestStatus,
  type InboundValidationResult,
  type ConvertInboundToLeadValidationInput,
} from './inbound-validation';
export * from './service-validation';
export * from './quotation-validation';

export * from './website-inquiry';
export * from './testimonial';
export * from './store';
export * from './owner-digest';
export * from './order-status';
export * from './brief-questions';
export * from './models';
export * from './pricing';
export * from './prices';
export * from './purchase';
export * from './web-push';
export * from './invoice-pdf';
export * from './invitation';
export * from './order-form';
export * from './project-sheet';
export * from './mail';
export * from './demo-models';
export * from './tags';
export * from './search';
