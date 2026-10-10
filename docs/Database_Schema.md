# RUANG DIGITAL
## DATABASE SCHEMA v1.0

**Product:** Ruang Digital Developer Business Management System  
**Document Type:** Controlled PostgreSQL / Supabase Persistence Specification  
**Status:** PRE-BUILD BASELINE  
**Primary Database:** PostgreSQL (Supabase)  
**Primary Timezone:** Asia/Jakarta  
**Primary Currency:** IDR  
**Prepared:** 25 September 2026  

> This document is the authoritative persistence specification for the Ruang Digital system. It defines tables, columns, types, keys, constraints, indexes, derived views/read models, RLS boundaries, storage mapping, retention rules, and migration expectations. Product scope is defined in `MASTER_PRD.md`; business behavior is defined in `Business_Rules.md`; objective PASS/FAIL scenarios belong in `Acceptance_Criteria.md`.

---

# 0. Controlled Documentation and Precedence

| Document | Authority |
|---|---|
| `MASTER_PRD.md` | Product scope, modules, UX, architecture, implementation boundaries |
| `Business_Rules.md` | Detailed business behavior, invariants, transitions, allowed/prohibited actions |
| `Database_Schema.md` | **Persistence model, keys, constraints, indexes, RLS, views, storage mapping** |
| `Acceptance_Criteria.md` | Objective PASS/FAIL verification |
| `Ruang_Digital_Project_Blueprint_Report_v0.1.md` | Planning rationale and design history |
| `Development_Log.md` | Implementation evidence per batch |
| `Final_Build_Report.md` | Planned-vs-built audit and production readiness |

## 0.1 Conflict Rule

- This schema must implement, not reinterpret, approved business rules.
- If a requested database constraint would contradict an approved business rule, the controlled documents must be reconciled before implementation.
- A database constraint may be stricter than UI validation when the stricter rule protects integrity without changing approved behavior.
- Derived values must not be persisted merely for UI convenience unless this document explicitly defines a cache/materialized representation.

## 0.2 Naming Convention

- Database objects use `snake_case`.
- Tables use plural nouns.
- Primary key is always `id` unless a Supabase/Auth table is external.
- Foreign keys use `<entity>_id`.
- Human/business references such as `invoice_number` remain separate from UUID primary keys.
- Status/type codes are uppercase logical codes stored as constrained text.

---

# 1. Database-Wide Standards

## 1.1 PostgreSQL / Supabase Baseline

- PostgreSQL is the source of truth.
- Supabase provides hosted PostgreSQL, Auth, Storage, and platform integrations.
- Schema changes are made through version-controlled migrations.
- Production schema must not depend on undocumented dashboard edits.
- RLS is enabled on every application table in an exposed schema.
- Public website traffic is routed through validated server endpoints by default rather than being given broad anonymous table grants.

## 1.2 Core Types

| Concern | Standard |
|---|---|
| Primary key | `uuid DEFAULT gen_random_uuid()` |
| Foreign key | `uuid` |
| Money | `numeric(18,2)` |
| Percentage | `numeric(7,4)` |
| Quantity | `numeric(12,3)` |
| Currency | `char(3)` |
| Date | `date` |
| Timestamp | `timestamptz` |
| Status / type | `text` + `CHECK` |
| Flexible structured data | `jsonb` only when intentionally flexible |
| Long text | `text` |
| Boolean | `boolean` |

### 1.2.1 Status representation

Version 1 uses constrained `text` rather than many PostgreSQL ENUM types. This keeps migrations manageable while still preventing arbitrary status strings. The application is not allowed to bypass the CHECK constraints with free-form values.

## 1.3 Money

- Monetary source-of-truth fields must never use floating-point types.
- Transaction amounts such as `payments.amount` must be `> 0`.
- Signed commercial adjustments such as `order_amendments.amount_adjustment` may be positive or negative.
- All calculations must use decimal-safe arithmetic end-to-end.

## 1.4 Time

- Timestamps use `timestamptz`.
- Business scheduling is interpreted in `Asia/Jakarta` unless a record explicitly says otherwise.
- Contractual date-only fields remain `date`.
- Mutable records normally have `created_at` and `updated_at`.

## 1.5 Standard Mutable Columns

Most mutable business tables use some subset of:

```text
id uuid primary key
workspace_id uuid not null
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
created_by uuid null
updated_by uuid null
archived_at timestamptz null
```

Event/history tables intentionally omit `updated_at` or archival fields when immutability matters.

## 1.6 Soft Delete vs Hard Delete

### Archive candidates

- clients
- client_contacts
- leads
- services
- service_packages
- tasks
- products
- selected operational configuration

### No hard delete after officialization through normal UI

- issued quotation versions
- confirmed orders and approved amendments
- issued invoices
- payments
- issued credit notes
- contract history
- entitlement events
- audit logs

Correction uses versioning, void, reversal, cancellation, superseding, or archival as defined in `Business_Rules.md`.

## 1.7 Foreign-Key Delete Policy

- Prefer `ON DELETE RESTRICT` for financial, commercial, audit-relevant, and cross-module relationships.
- `ON DELETE CASCADE` is acceptable for purely dependent child rows such as draft line items/checklists when the parent itself is legally deletable.
- Application workflows favor archive/void/reversal rather than delete.

## 1.8 Official Numbering

Official numbers use `number_sequences` and are allocated atomically. Browser-side `MAX()+1`, reusing cancelled numbers, or deriving official numbers from row counts is prohibited.

## 1.9 JSONB

JSONB is intentionally limited to:

- flexible app settings;
- requirement form schema snapshots and answers;
- audit before/after snapshots;
- restriction policy configuration;
- narrow automation configuration where relational fields would be unnecessarily rigid.

Core money, statuses, relationships, official numbers, dates, searchable names, and business ownership remain relational.

---

# 2. Schema Map

```text
FOUNDATION
  workspaces
  user_profiles
  business_profiles
  bank_accounts
  app_settings
  number_sequences

CATALOG
  services
  service_packages
  service_package_features

INBOUND
  inbound_requests
  requirement_forms
  requirement_responses

CRM
  clients
  client_contacts
  client_communications
  leads

SALES
  quotations
  quotation_versions
  quotation_items
  orders
  order_items
  order_amendments
  payment_schedules

PROJECT
  projects
  milestones
  tasks
  task_checklist_items
  project_requests
  project_timeline_changes
  owner_availability_periods

FINANCE
  invoices
  invoice_items
  payments
  payment_allocations
  credit_notes
  credit_note_items
  expenses

DELIVERY & OPERATIONS
  deployments
  handovers
  handover_items
  products
  asset_registries
  contracts
  restriction_policies
  entitlements
  entitlement_events
  license_check_logs
  maintenance_contracts
  incidents
  incident_updates

DOCUMENTS
  documents
  document_versions
  document_links

SYSTEM
  activities
  audit_logs
  notifications
  notification_deliveries
  notification_preferences
  telegram_connections
  telegram_pairing_tokens
  automation_runs
  scheduled_reports
  idempotency_keys
```

Baseline footprint: **63 focused tables plus derived views/read models**.

---

# 3. Foundation, Catalog, CRM, Sales, Projects, Finance, Operations, Documents, System Tables Specification
(Detailed column structures match Database Schema v1.0 specifications)
