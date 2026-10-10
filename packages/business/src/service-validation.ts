/**
 * @file packages/business/src/service-validation.ts
 * @description Boundary validation and business invariants for Ruang Digital Services & Packages Domain
 * Requirements: MASTER_PRD.md §14 (Service Catalog & Packages)
 *               Database_Schema.md §1.6 (services, service_packages, service_package_features)
 *               Business_Rules.md (BR-SVC-001 through BR-SVC-007)
 */

export type ServicePricingType = 'FIXED' | 'STARTING_FROM' | 'REQUEST_QUOTATION';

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

export interface CreatePackageFeatureInput {
  service_package_id: string;
  feature: string;
  sort_order?: number;
}

export interface UpdatePackageFeatureInput {
  feature?: string;
  sort_order?: number;
}

export interface BusinessValidationError {
  code: 'VALIDATION_ERROR';
  message: string;
  field?: string;
}

export const CANONICAL_SERVICE_PRICING_TYPES: readonly ServicePricingType[] = [
  'FIXED',
  'STARTING_FROM',
  'REQUEST_QUOTATION',
] as const;

export const ALLOWED_CREATE_SERVICE_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'category',
  'pricing_type',
  'internal_description',
  'public_title',
  'public_description',
  'starting_price',
  'estimated_duration_days',
  'default_revision_cycles',
  'is_public',
]);

export const ALLOWED_UPDATE_SERVICE_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'category',
  'pricing_type',
  'internal_description',
  'public_title',
  'public_description',
  'starting_price',
  'estimated_duration_days',
  'default_revision_cycles',
  'is_public',
  'is_active',
]);

export const ALLOWED_CREATE_PACKAGE_FIELDS: ReadonlySet<string> = new Set([
  'service_id',
  'name',
  'pricing_type',
  'internal_description',
  'public_description',
  'price',
  'estimated_duration_days',
  'revision_cycles',
  'is_public',
]);

export const ALLOWED_UPDATE_PACKAGE_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'pricing_type',
  'internal_description',
  'public_description',
  'price',
  'estimated_duration_days',
  'revision_cycles',
  'is_public',
  'is_active',
]);

export const ALLOWED_CREATE_FEATURE_FIELDS: ReadonlySet<string> = new Set([
  'service_package_id',
  'feature',
  'sort_order',
]);

export const ALLOWED_UPDATE_FEATURE_FIELDS: ReadonlySet<string> = new Set([
  'feature',
  'sort_order',
]);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function err(code: 'VALIDATION_ERROR', message: string, field?: string): { success: false; error: BusinessValidationError } {
  return {
    success: false,
    error: {
      code,
      message,
      ...(field ? { field } : {}),
    },
  };
}

export function isCanonicalPricingType(val: unknown): val is ServicePricingType {
  return (
    typeof val === 'string' &&
    CANONICAL_SERVICE_PRICING_TYPES.includes(val as ServicePricingType)
  );
}

export function validateCreateServiceInput(
  raw: Record<string, unknown>
): { success: true; data: CreateServiceInput } | { success: false; error: BusinessValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload data layanan tidak valid.');
  }

  // Reject unallowed / DB-managed fields
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_CREATE_SERVICE_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada pembuatan layanan: ${key}`, key);
    }
  }

  // Required: name
  if (typeof raw.name !== 'string' || !raw.name.trim()) {
    return err('VALIDATION_ERROR', 'Nama layanan wajib diisi.', 'name');
  }

  // Required: category
  if (typeof raw.category !== 'string' || !raw.category.trim()) {
    return err('VALIDATION_ERROR', 'Kategori layanan wajib diisi.', 'category');
  }

  // Required: pricing_type
  if (!isCanonicalPricingType(raw.pricing_type)) {
    return err(
      'VALIDATION_ERROR',
      `Tipe penetapan harga tidak valid. Pilihan yang diizinkan: ${CANONICAL_SERVICE_PRICING_TYPES.join(', ')}.`,
      'pricing_type'
    );
  }

  const pricingType = raw.pricing_type;

  // Pricing rules - finite number check
  let startingPrice: number | null = null;
  if (raw.starting_price !== undefined && raw.starting_price !== null) {
    if (typeof raw.starting_price !== 'number' || !Number.isFinite(raw.starting_price) || raw.starting_price < 0) {
      return err('VALIDATION_ERROR', 'Harga awal layanan harus berupa angka berhingga positif atau nol.', 'starting_price');
    }
    startingPrice = raw.starting_price;
  }

  if (pricingType === 'FIXED' || pricingType === 'STARTING_FROM') {
    if (startingPrice === null) {
      return err(
        'VALIDATION_ERROR',
        `Harga awal wajib diisi untuk layanan bertipe ${pricingType}.`,
        'starting_price'
      );
    }
  }

  // estimated_duration_days - finite integer
  let estDuration: number | null = null;
  if (raw.estimated_duration_days !== undefined && raw.estimated_duration_days !== null) {
    if (
      typeof raw.estimated_duration_days !== 'number' ||
      !Number.isInteger(raw.estimated_duration_days) ||
      raw.estimated_duration_days <= 0
    ) {
      return err('VALIDATION_ERROR', 'Estimasi durasi pengerjaan harus berupa bilangan bulat positif.', 'estimated_duration_days');
    }
    estDuration = raw.estimated_duration_days;
  }

  // default_revision_cycles - finite non-negative integer
  let revisionCycles = 3;
  if (raw.default_revision_cycles !== undefined && raw.default_revision_cycles !== null) {
    if (
      typeof raw.default_revision_cycles !== 'number' ||
      !Number.isInteger(raw.default_revision_cycles) ||
      raw.default_revision_cycles < 0
    ) {
      return err('VALIDATION_ERROR', 'Default siklus revisi harus berupa bilangan bulat non-negatif.', 'default_revision_cycles');
    }
    revisionCycles = raw.default_revision_cycles;
  }

  // Optional string fields - reject non-strings
  if (raw.internal_description !== undefined && raw.internal_description !== null && typeof raw.internal_description !== 'string') {
    return err('VALIDATION_ERROR', 'Deskripsi internal harus berupa teks atau null.', 'internal_description');
  }
  if (raw.public_title !== undefined && raw.public_title !== null && typeof raw.public_title !== 'string') {
    return err('VALIDATION_ERROR', 'Judul publik harus berupa teks atau null.', 'public_title');
  }
  if (raw.public_description !== undefined && raw.public_description !== null && typeof raw.public_description !== 'string') {
    return err('VALIDATION_ERROR', 'Deskripsi publik harus berupa teks atau null.', 'public_description');
  }

  // is_public - real boolean check
  let isPublic = false;
  if (raw.is_public !== undefined && raw.is_public !== null) {
    if (typeof raw.is_public !== 'boolean') {
      return err('VALIDATION_ERROR', 'is_public harus bertipe boolean.', 'is_public');
    }
    isPublic = raw.is_public;
  }

  return {
    success: true,
    data: {
      name: raw.name.trim(),
      category: raw.category.trim(),
      pricing_type: pricingType,
      internal_description: typeof raw.internal_description === 'string' ? raw.internal_description.trim() || null : null,
      public_title: typeof raw.public_title === 'string' ? raw.public_title.trim() || null : null,
      public_description: typeof raw.public_description === 'string' ? raw.public_description.trim() || null : null,
      starting_price: startingPrice,
      estimated_duration_days: estDuration,
      default_revision_cycles: revisionCycles,
      is_public: isPublic,
    },
  };
}

export function validateUpdateServiceInput(
  raw: Record<string, unknown>
): { success: true; data: UpdateServiceInput } | { success: false; error: BusinessValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload update layanan tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_UPDATE_SERVICE_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada pembaruan layanan: ${key}`, key);
    }
  }

  const out: UpdateServiceInput = {};

  if (raw.name !== undefined) {
    if (typeof raw.name !== 'string' || !raw.name.trim()) {
      return err('VALIDATION_ERROR', 'Nama layanan tidak boleh kosong.', 'name');
    }
    out.name = raw.name.trim();
  }

  if (raw.category !== undefined) {
    if (typeof raw.category !== 'string' || !raw.category.trim()) {
      return err('VALIDATION_ERROR', 'Kategori layanan tidak boleh kosong.', 'category');
    }
    out.category = raw.category.trim();
  }

  if (raw.pricing_type !== undefined) {
    if (!isCanonicalPricingType(raw.pricing_type)) {
      return err('VALIDATION_ERROR', 'Tipe harga tidak valid.', 'pricing_type');
    }
    out.pricing_type = raw.pricing_type;
  }

  if (raw.starting_price !== undefined) {
    if (raw.starting_price !== null && (typeof raw.starting_price !== 'number' || !Number.isFinite(raw.starting_price) || raw.starting_price < 0)) {
      return err('VALIDATION_ERROR', 'Harga awal harus berupa angka berhingga >= 0 atau null.', 'starting_price');
    }
    out.starting_price = raw.starting_price;
  }

  if (raw.estimated_duration_days !== undefined) {
    if (
      raw.estimated_duration_days !== null &&
      (typeof raw.estimated_duration_days !== 'number' ||
        !Number.isInteger(raw.estimated_duration_days) ||
        raw.estimated_duration_days <= 0)
    ) {
      return err('VALIDATION_ERROR', 'Estimasi durasi hari harus berupa bilangan bulat positif.', 'estimated_duration_days');
    }
    out.estimated_duration_days = raw.estimated_duration_days;
  }

  if (raw.default_revision_cycles !== undefined) {
    if (
      typeof raw.default_revision_cycles !== 'number' ||
      !Number.isInteger(raw.default_revision_cycles) ||
      raw.default_revision_cycles < 0
    ) {
      return err('VALIDATION_ERROR', 'Default siklus revisi harus berupa angka non-negatif.', 'default_revision_cycles');
    }
    out.default_revision_cycles = raw.default_revision_cycles;
  }

  if (raw.internal_description !== undefined) {
    if (raw.internal_description !== null && typeof raw.internal_description !== 'string') {
      return err('VALIDATION_ERROR', 'Deskripsi internal harus berupa teks atau null.', 'internal_description');
    }
    out.internal_description = typeof raw.internal_description === 'string' ? raw.internal_description.trim() || null : null;
  }
  if (raw.public_title !== undefined) {
    if (raw.public_title !== null && typeof raw.public_title !== 'string') {
      return err('VALIDATION_ERROR', 'Judul publik harus berupa teks atau null.', 'public_title');
    }
    out.public_title = typeof raw.public_title === 'string' ? raw.public_title.trim() || null : null;
  }
  if (raw.public_description !== undefined) {
    if (raw.public_description !== null && typeof raw.public_description !== 'string') {
      return err('VALIDATION_ERROR', 'Deskripsi publik harus berupa teks atau null.', 'public_description');
    }
    out.public_description = typeof raw.public_description === 'string' ? raw.public_description.trim() || null : null;
  }
  if (raw.is_public !== undefined) {
    if (typeof raw.is_public !== 'boolean') {
      return err('VALIDATION_ERROR', 'is_public harus bertipe boolean.', 'is_public');
    }
    out.is_public = raw.is_public;
  }
  if (raw.is_active !== undefined) {
    if (typeof raw.is_active !== 'boolean') {
      return err('VALIDATION_ERROR', 'is_active harus bertipe boolean.', 'is_active');
    }
    out.is_active = raw.is_active;
  }

  return { success: true, data: out };
}

export function validateCreateServicePackageInput(
  raw: Record<string, unknown>
): { success: true; data: CreateServicePackageInput } | { success: false; error: BusinessValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload data paket layanan tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_CREATE_PACKAGE_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada pembuatan paket: ${key}`, key);
    }
  }

  if (typeof raw.service_id !== 'string' || !UUID_REGEX.test(raw.service_id.trim())) {
    return err('VALIDATION_ERROR', 'service_id wajib berupa UUID valid.', 'service_id');
  }

  if (typeof raw.name !== 'string' || !raw.name.trim()) {
    return err('VALIDATION_ERROR', 'Nama paket layanan wajib diisi.', 'name');
  }

  if (!isCanonicalPricingType(raw.pricing_type)) {
    return err('VALIDATION_ERROR', 'Tipe harga paket tidak valid.', 'pricing_type');
  }

  const pricingType = raw.pricing_type;
  let price: number | null = null;
  if (raw.price !== undefined && raw.price !== null) {
    if (typeof raw.price !== 'number' || !Number.isFinite(raw.price) || raw.price < 0) {
      return err('VALIDATION_ERROR', 'Harga paket harus berupa angka berhingga positif atau nol.', 'price');
    }
    price = raw.price;
  }

  if ((pricingType === 'FIXED' || pricingType === 'STARTING_FROM') && price === null) {
    return err('VALIDATION_ERROR', `Harga paket wajib diisi untuk tipe ${pricingType}.`, 'price');
  }

  let estDuration: number | null = null;
  if (raw.estimated_duration_days !== undefined && raw.estimated_duration_days !== null) {
    if (
      typeof raw.estimated_duration_days !== 'number' ||
      !Number.isInteger(raw.estimated_duration_days) ||
      raw.estimated_duration_days <= 0
    ) {
      return err('VALIDATION_ERROR', 'Estimasi durasi harus bilangan bulat positif.', 'estimated_duration_days');
    }
    estDuration = raw.estimated_duration_days;
  }

  let revCycles = 3;
  if (raw.revision_cycles !== undefined && raw.revision_cycles !== null) {
    if (
      typeof raw.revision_cycles !== 'number' ||
      !Number.isInteger(raw.revision_cycles) ||
      raw.revision_cycles < 0
    ) {
      return err('VALIDATION_ERROR', 'Siklus revisi harus bilangan bulat non-negatif.', 'revision_cycles');
    }
    revCycles = raw.revision_cycles;
  }

  if (raw.internal_description !== undefined && raw.internal_description !== null && typeof raw.internal_description !== 'string') {
    return err('VALIDATION_ERROR', 'Deskripsi internal harus teks atau null.', 'internal_description');
  }
  if (raw.public_description !== undefined && raw.public_description !== null && typeof raw.public_description !== 'string') {
    return err('VALIDATION_ERROR', 'Deskripsi publik harus teks atau null.', 'public_description');
  }

  let isPublic = false;
  if (raw.is_public !== undefined && raw.is_public !== null) {
    if (typeof raw.is_public !== 'boolean') {
      return err('VALIDATION_ERROR', 'is_public harus bertipe boolean.', 'is_public');
    }
    isPublic = raw.is_public;
  }

  return {
    success: true,
    data: {
      service_id: raw.service_id.trim(),
      name: raw.name.trim(),
      pricing_type: pricingType,
      internal_description: typeof raw.internal_description === 'string' ? raw.internal_description.trim() || null : null,
      public_description: typeof raw.public_description === 'string' ? raw.public_description.trim() || null : null,
      price,
      estimated_duration_days: estDuration,
      revision_cycles: revCycles,
      is_public: isPublic,
    },
  };
}

export function validateUpdateServicePackageInput(
  raw: Record<string, unknown>
): { success: true; data: UpdateServicePackageInput } | { success: false; error: BusinessValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload update paket layanan tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_UPDATE_PACKAGE_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada pembaruan paket: ${key}`, key);
    }
  }

  const out: UpdateServicePackageInput = {};

  if (raw.name !== undefined) {
    if (typeof raw.name !== 'string' || !raw.name.trim()) {
      return err('VALIDATION_ERROR', 'Nama paket tidak boleh kosong.', 'name');
    }
    out.name = raw.name.trim();
  }

  if (raw.pricing_type !== undefined) {
    if (!isCanonicalPricingType(raw.pricing_type)) {
      return err('VALIDATION_ERROR', 'Tipe harga paket tidak valid.', 'pricing_type');
    }
    out.pricing_type = raw.pricing_type;
  }

  if (raw.price !== undefined) {
    if (raw.price !== null && (typeof raw.price !== 'number' || !Number.isFinite(raw.price) || raw.price < 0)) {
      return err('VALIDATION_ERROR', 'Harga harus angka berhingga >= 0 atau null.', 'price');
    }
    out.price = raw.price;
  }

  if (raw.estimated_duration_days !== undefined) {
    if (
      raw.estimated_duration_days !== null &&
      (typeof raw.estimated_duration_days !== 'number' ||
        !Number.isInteger(raw.estimated_duration_days) ||
        raw.estimated_duration_days <= 0)
    ) {
      return err('VALIDATION_ERROR', 'Estimasi durasi harus bilangan bulat positif.', 'estimated_duration_days');
    }
    out.estimated_duration_days = raw.estimated_duration_days;
  }

  if (raw.revision_cycles !== undefined) {
    if (
      typeof raw.revision_cycles !== 'number' ||
      !Number.isInteger(raw.revision_cycles) ||
      raw.revision_cycles < 0
    ) {
      return err('VALIDATION_ERROR', 'Siklus revisi harus non-negatif.', 'revision_cycles');
    }
    out.revision_cycles = raw.revision_cycles;
  }

  if (raw.internal_description !== undefined) {
    if (raw.internal_description !== null && typeof raw.internal_description !== 'string') {
      return err('VALIDATION_ERROR', 'Deskripsi internal harus teks atau null.', 'internal_description');
    }
    out.internal_description = typeof raw.internal_description === 'string' ? raw.internal_description.trim() || null : null;
  }
  if (raw.public_description !== undefined) {
    if (raw.public_description !== null && typeof raw.public_description !== 'string') {
      return err('VALIDATION_ERROR', 'Deskripsi publik harus teks atau null.', 'public_description');
    }
    out.public_description = typeof raw.public_description === 'string' ? raw.public_description.trim() || null : null;
  }
  if (raw.is_public !== undefined) {
    if (typeof raw.is_public !== 'boolean') {
      return err('VALIDATION_ERROR', 'is_public harus bertipe boolean.', 'is_public');
    }
    out.is_public = raw.is_public;
  }
  if (raw.is_active !== undefined) {
    if (typeof raw.is_active !== 'boolean') {
      return err('VALIDATION_ERROR', 'is_active harus bertipe boolean.', 'is_active');
    }
    out.is_active = raw.is_active;
  }

  return { success: true, data: out };
}

export function validateCreatePackageFeatureInput(
  raw: Record<string, unknown>
): { success: true; data: CreatePackageFeatureInput } | { success: false; error: BusinessValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload fitur paket tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_CREATE_FEATURE_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan: ${key}`, key);
    }
  }

  if (typeof raw.service_package_id !== 'string' || !UUID_REGEX.test(raw.service_package_id.trim())) {
    return err('VALIDATION_ERROR', 'service_package_id wajib berupa UUID valid.', 'service_package_id');
  }

  if (typeof raw.feature !== 'string' || !raw.feature.trim()) {
    return err('VALIDATION_ERROR', 'Deskripsi fitur paket wajib diisi.', 'feature');
  }

  let sortOrder = 0;
  if (raw.sort_order !== undefined && raw.sort_order !== null) {
    if (typeof raw.sort_order !== 'number' || !Number.isInteger(raw.sort_order) || raw.sort_order < 0) {
      return err('VALIDATION_ERROR', 'sort_order harus bilangan bulat non-negatif.', 'sort_order');
    }
    sortOrder = raw.sort_order;
  }

  return {
    success: true,
    data: {
      service_package_id: raw.service_package_id.trim(),
      feature: raw.feature.trim(),
      sort_order: sortOrder,
    },
  };
}

export function validateUpdatePackageFeatureInput(
  raw: Record<string, unknown>
): { success: true; data: UpdatePackageFeatureInput } | { success: false; error: BusinessValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload update fitur tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_UPDATE_FEATURE_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan: ${key}`, key);
    }
  }

  const out: UpdatePackageFeatureInput = {};

  if (raw.feature !== undefined) {
    if (typeof raw.feature !== 'string' || !raw.feature.trim()) {
      return err('VALIDATION_ERROR', 'Fitur tidak boleh kosong.', 'feature');
    }
    out.feature = raw.feature.trim();
  }

  if (raw.sort_order !== undefined) {
    if (typeof raw.sort_order !== 'number' || !Number.isInteger(raw.sort_order) || raw.sort_order < 0) {
      return err('VALIDATION_ERROR', 'sort_order harus bilangan bulat non-negatif.', 'sort_order');
    }
    out.sort_order = raw.sort_order;
  }

  return { success: true, data: out };
}
