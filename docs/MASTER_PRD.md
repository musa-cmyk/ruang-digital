# RUANG DIGITAL
## MASTER PRODUCT REQUIREMENTS DOCUMENT (MASTER PRD) v1.0

**Product:** Ruang Digital Developer Business Management System  
**Document Type:** Master Product Requirements Document / Pre-Build Implementation Specification  
**Status:** PRE-BUILD BASELINE  
**Owner / Primary User:** OWNER — Ruang Digital  
**Primary Timezone:** Asia/Jakarta  
**Primary Currency:** IDR  
**Prepared:** 25 September 2026  

> This MASTER PRD is the primary product-level source of truth for implementation scope, module behavior, architecture constraints, user experience requirements, security expectations, and delivery sequencing. Detailed transactional rules, exact database schema, and complete acceptance scenarios are maintained in separate controlled documents.

---

## Controlled Documentation Set

| Document | Purpose | Status |
|---|---|---|
| `Ruang_Digital_Project_Blueprint_Report_v0.1.md` | Pre-build blueprint and planning baseline | COMPLETE |
| `MASTER_PRD.md` | Master implementation requirements | **THIS DOCUMENT** |
| `Business_Rules.md` | Detailed cross-module and transactional business rules | TO BE CREATED |
| `Database_Schema.md` | Exact logical/physical database schema, constraints, indexes, policies | TO BE CREATED |
| `Acceptance_Criteria.md` | Complete testable PASS/FAIL acceptance catalog | TO BE CREATED |
| `Development_Log.md` | Evidence per implementation batch | CREATED DURING BUILD |
| `Final_Build_Report.md` | Planned-vs-built audit and production readiness | MANDATORY POST-BUILD |

## Document Precedence and Conflict Rule

The documentation set is intentionally separated to avoid one enormous file becoming inconsistent.

1. `MASTER_PRD.md` governs **product scope, module responsibilities, user experience, architecture direction, and implementation boundaries**.
2. `Business_Rules.md` governs **detailed business behavior and valid/invalid state changes**.
3. `Database_Schema.md` governs **database structure, constraints, keys, indexes, RLS, and persistence rules**.
4. `Acceptance_Criteria.md` governs **objective verification of whether requirements pass or fail**.
5. The Project Blueprint provides planning rationale and historical design context.

If two controlled documents conflict, implementation must **not guess**. The conflict must be reconciled in the documentation before the affected feature is considered complete.

---

## 1. Executive Summary

Ruang Digital will build a professional internal **Developer Business Management System** that acts as the operational control center for the full lifecycle of digital-service work.

The application manages:

- inbound requests from website and non-website channels;
- clients, contacts, leads, quotations, orders, and amendments;
- projects, milestones, tasks, revisions, bugs, and change requests;
- invoices, payments, credit notes, expenses, cash flow, and profitability;
- deployments, handovers, delivered-product registry, assets, incidents, maintenance, and contracts;
- licensing/entitlement for products explicitly sold or operated under a managed-service or license model;
- documents, notifications, Telegram reporting, automation, activity, audit history, backup, and operational continuity.

Version 1 is optimized for a single authenticated `OWNER`. The implementation must remain structurally future-ready for additional roles without introducing unnecessary team-management complexity.

The system is **not** a full accounting ERP, payroll system, multi-tenant SaaS product, or client portal in version 1.

## 2. Product Vision and Goals

### 2.1 Vision

Build one trustworthy internal operating system where Ruang Digital can answer, from a single application:

- What requires attention today?
- Which leads, orders, and projects are active?
- Which projects are blocked, waiting on clients, or overdue?
- How much revenue has actually been received?
- What remains outstanding?
- Which projects and services are profitable?
- Which products have already been delivered?
- Which contracts, maintenance agreements, domains, licenses, or other assets are nearing expiry?
- Which client applications are active, in grace period, or restricted?
- What changed, when, and why?
- Can operations recover from outage, illness, or infrastructure failure?

### 2.2 Product Goals

1. Create a reliable source of truth for client-to-after-sales operations.
2. Preserve commercial and financial history instead of silently overwriting records.
3. Separate **order value**, **billed value**, **cash received**, **outstanding**, **project profit**, and **business net profit**.
4. Make important deadlines and risks visible before they become emergencies.
5. Keep client-facing public access isolated from private business data.
6. Make critical financial and licensing actions auditable.
7. Support business continuity for a solo developer.
8. Provide a modern, premium, responsive control-center experience.
9. Keep architecture simple enough for a newer developer while retaining strong structure.
10. Produce sufficient evidence during development to support a rigorous Final Build Report.

## 3. Non-Goals / Deferred Scope

The following are deliberately excluded from version 1 unless later promoted through a controlled scope change:

- complex team management and role administration UI;
- full client portal;
- full double-entry bookkeeping / general ledger;
- payroll and HR;
- advanced tax accounting;
- native mobile application;
- autonomous AI agent allowed to mutate sensitive business data;
- WhatsApp automation;
- automatic GitHub/Vercel synchronization;
- payment gateway;
- SaaS subscription billing for Ruang Digital itself;
- public multi-company / multi-workspace product UI;
- enterprise observability for every client product;
- automated punitive/destructive client lock mechanisms.

The data model may remain future-ready where doing so has low cost, but version 1 UI and workflows must not be bloated by deferred features.

## 4. Primary User, Roles, and Access Model

### 4.1 Version 1 User

`OWNER`

The OWNER has full internal operational access, subject to:

- authentication;
- production MFA;
- application-level business validation;
- database authorization/RLS;
- sensitive-action confirmation;
- critical-action re-authentication where required;
- immutable audit recording for critical actions.

### 4.2 Future-Ready Roles

The architecture may later support:

- `ADMIN`
- `DEVELOPER`
- `FINANCE`
- `CLIENT`

These roles are **not required to be implemented in version 1**.

### 4.3 Authentication Requirements

- Production OWNER access requires MFA/2FA.
- Local development may relax MFA.
- Session handling must use the selected authentication platform, not custom password/session code.
- Critical actions such as payment reversal, app restriction, contract termination, and security-setting changes should support step-up re-authentication.

## 5. Product Surfaces

The ecosystem contains distinct surfaces with distinct permissions.

### 5.1 Owner App

Private application for Ruang Digital OWNER. It provides the complete internal operating system.

### 5.2 Public Website

Public front office for:

- public services and packages;
- portfolio items explicitly approved for publication;
- request quotation;
- order request;
- general inquiry;
- requirement forms when a secure token is supplied.

The public website must **not** directly create a final order or project.

### 5.3 Client Product / License Consumer

Eligible managed client apps may call a narrowly scoped licensing endpoint to retrieve entitlement status. They must never receive access to internal business tables.

### 5.4 Telegram

Telegram is an alert/report/read-only companion. It is not a privileged remote administration console in version 1.

## 6. Core Business Lifecycle

```text
PROSPECT / CLIENT
      ↓
INBOUND REQUEST / DISCUSSION
      ↓
LEAD
      ↓
QUOTATION
      ↓
ACCEPTED
      ↓
ORDER
      ↓
PAYMENT SCHEDULE / DP
      ↓
PROJECT
      ├── MILESTONES / TASKS
      ├── REVISION
      ├── BUG
      └── CHANGE REQUEST
      ↓
FINAL INVOICE / FINAL PAYMENT
      ↓
DEPLOYMENT
      ↓
HANDOVER
      ↓
COMPLETED
      ↓
PRODUCT REGISTRY
      ├── CONTRACT / LICENSE
      ├── MAINTENANCE
      ├── ASSET REGISTRY
      └── INCIDENT HISTORY
```

The lifecycle is intentionally auditable. Commercial scope, financial history, and status transitions must not be silently rewritten.

## 7. Multi-Channel Intake Requirements

### Supported Sources

- WEBSITE
- WHATSAPP
- TELEGRAM
- INSTAGRAM
- REFERRAL
- PHONE
- MEETING
- MARKETPLACE
- MANUAL
- OTHER

### Rules

- A client contacting Ruang Digital outside the website must **not** be forced to re-enter basic information on the website.
- OWNER may create an inbound request or lead manually.
- A Requirement Form is used when structured requirements are needed, not as mandatory bureaucracy.
- Requirement submission should attach to an existing lead/client/project where applicable and must not silently duplicate client records.
- Public `ORDER_REQUEST` is still only a request until OWNER review.

## 8. Information Architecture / Primary Navigation

```text
Dashboard

Inbox

CRM
├── Clients
└── Leads

Sales
├── Services
├── Quotations
└── Orders

Projects
├── All Projects
├── Tasks
└── Requests
    ├── Revisions
    ├── Bugs
    └── Change Requests

Finance
├── Overview
├── Revenue
├── Invoices
├── Payments
├── Expenses
├── Credit Notes
├── Cash Flow
└── Profitability

Operations
├── Products
├── Contracts
├── Maintenance
├── Deployments
├── Incidents
├── Handovers
└── Documents

Reports
Notifications
Activity
Settings
```

Global shell requirements:

- global search;
- quick create;
- notification bell;
- breadcrumbs;
- profile/logout;
- responsive navigation;
- consistent semantic status system.

## 9. Dashboard Requirements

The dashboard must answer **what needs attention**, not merely display decorative charts.

### Required High-Level Metrics

- Revenue Received
- Realized Profit
- Projected Profit
- Outstanding Invoice
- Active Projects
- Overdue Projects
- New Requests
- Expiring Contracts
- Upcoming Maintenance

### Needs Attention

Must surface actionable records such as:

- overdue projects;
- overdue invoices;
- follow-ups due;
- projects waiting on clients too long;
- contracts nearing expiry;
- grace-period products;
- maintenance due;
- handover blocked by final payment;
- active critical incidents.

### Today

Should summarize current-day:

- follow-ups;
- task deadlines;
- invoice due dates;
- project deadlines;
- maintenance reminders;
- contract events.

Charts must only be added where they answer a real business question.

## 10. Module Specification — Authentication & Owner Profile

### Objective

Provide secure OWNER access and basic personal profile management without introducing team-management complexity.

### Primary Records / Dependencies

Primary: authenticated user identity, `user_profiles`, workspace membership/profile association.

Related: security settings, session information, audit logs.

### Required User Actions

- Sign in.
- Sign out.
- View/edit own profile.
- Configure/verify MFA in production.
- Review/revoke sessions where supported.
- Re-authenticate for critical actions where required.

### Required Behavior

- Production access must enforce MFA.
- Authentication must be provided by the selected auth platform.
- Authorization must not rely solely on hidden UI.
- OWNER must not be able to bypass critical business validation merely because they have full role access.

### Required Views / UX

Login page must be minimal, premium, dark-first, and brand-consistent.
Security settings should expose MFA, sessions, Telegram connection, and critical security history where supported.

### Security / Audit

Never store passwords in application tables. Authorization claims must use trusted server-side data, not user-editable metadata.

### Acceptance Reference

`AC-AUTH-*`, `AC-SEC-*` in `Acceptance_Criteria.md`.

## 11. Module Specification — Business Profile, Bank Accounts & Settings

### Objective

Maintain Ruang Digital identity and defaults used by quotations, invoices, reports, documents, and application behavior.

### Primary Records / Dependencies

`business_profiles`, `bank_accounts`, `app_settings`, document templates, numbering settings.

### Required User Actions

- Edit business identity.
- Manage bank accounts.
- Select one default bank account.
- Configure currency/timezone.
- Configure default revision cycles.
- Configure reminder schedules.
- Configure notification/report preferences.

### Required Behavior

- Only one bank account may be default at a time.
- Application timezone defaults to Asia/Jakarta.
- Currency defaults to IDR.
- Sensitive settings changes must be audited.
- Settings should configure policy defaults rather than require code changes.

### Security / Audit

Bank-account and security-setting changes are sensitive actions and require audit history.

### Acceptance Reference

Settings-related criteria will be defined in `Acceptance_Criteria.md`.

## 12. Module Specification — Inbox / Inbound Requests

### Objective

Centralize all incoming prospects and service requests regardless of channel.

### Primary Records / Dependencies

`inbound_requests`; optional linkage to service/package, client, lead, source channel.

### Required User Actions

- Create manual request.
- Review request.
- Convert to lead.
- Create/find client.
- Create order draft where business rules permit.
- Reject/archive request.

### Required Behavior

- Public website submission creates `NEW` inbound request only.
- No public request may directly become final order/project.
- Conversion must preserve source history.
- Duplicate client creation should be avoided when matching an existing client.

### Required Views / UX

List with source, type, received time, status, service/package, and quick review.
Detail view must show original message and conversion history.

### Events / Automation

New valid public request creates in-app notification and optional Telegram alert.

### Security / Audit

Public writes go through validated/rate-limited server endpoint. Public callers do not receive internal inbound records.

### Acceptance Reference

`AC-INB-*`, `AC-PUB-*`.

## 13. Module Specification — Clients & Contacts

### Objective

Provide a 360-degree view of each client and preserve their complete business relationship history.

### Primary Records / Dependencies

`clients`, `client_contacts`, related leads, quotations, orders, projects, invoices, payments, products, contracts, maintenance, documents, communications, activities.

### Required User Actions

- Create/update/archive client.
- Add/update contacts/PIC.
- Mark primary contact.
- Record internal notes.
- Open related business records.

### Required Behavior

- Client is a master entity; one client can have many downstream records.
- Clients with transaction history must be archived rather than hard-deleted.
- Multiple contacts are supported.
- Cross-client financial or project linkage must be prevented.

### Required Views / UX

Client detail tabs:
Overview, Contacts, Communication, Leads, Quotations, Orders, Projects, Finance, Products, Contracts, Maintenance, Documents, Activity.

### Security / Audit

Client records are private business data and unavailable to anonymous/public users.

### Acceptance Reference

`AC-CLI-*`, cross-client isolation criteria.

## 14. Module Specification — Client Communications

### Objective

Store important client communication summaries without attempting to clone every WhatsApp/Telegram message.

### Primary Records / Dependencies

`client_communications`, linked client plus optional project/lead.

### Required User Actions

- Record inbound/outbound communication.
- Record channel, type, summary, date.
- Mark follow-up requirement/date.

### Required Behavior

- Communication records are concise business history.
- Project delay/client-notification events should be recordable.
- Full personal chat history is not required.

### Required Views / UX

Timeline/list integrated into Client detail and relevant Project/Lead context.

### Acceptance Reference

Communication and business-continuity criteria.

## 15. Module Specification — Leads & Follow-Up

### Objective

Track opportunities from initial qualification through quotation or loss.

### Primary Records / Dependencies

`leads`; linked inbound request, client, service/package.

### Required User Actions

- Create/edit lead.
- Move through pipeline.
- Schedule follow-up.
- Mark lost/not qualified.
- Convert to quotation.

### Required Behavior

Statuses:
NEW → CONTACTED → DISCUSSION → QUALIFIED → QUOTATION → CONVERTED.
Branches: NOT_QUALIFIED, LOST.

`LOST` requires a reason. Follow-up due dates feed dashboard/notifications.

### Required Views / UX

List and pipeline/kanban view. Filters by status, source, service, follow-up date.

### Events / Automation

Follow-up due notification on configured date.

### Acceptance Reference

`AC-LEAD-*`.

## 16. Module Specification — Service Catalog & Packages

### Objective

Maintain internal/public service definitions and reusable packages used by website, quotation, and reporting.

### Primary Records / Dependencies

`services`, `service_packages`, package features.

### Required User Actions

- Create/update/archive service.
- Create/update/archive package.
- Toggle public visibility.
- Configure pricing type, estimated delivery, revision defaults.

### Required Behavior

Supported pricing types:
FIXED, STARTING_FROM, REQUEST_QUOTATION.

Internal fields must be separated from public fields. Public website may only receive approved public fields.

### Required Views / UX

Internal catalog management plus public-preview capability where useful.

### Security / Audit

Internal cost, margin, internal descriptions/notes must never be serialized to the public API.

### Acceptance Reference

`AC-PUB-*` plus service-catalog criteria.

## 17. Module Specification — Quotations

### Objective

Create professional commercial proposals while preserving historical versions.

### Primary Records / Dependencies

`quotations`, `quotation_versions`, `quotation_items`; links to client/lead/service/package.

### Required User Actions

- Create draft.
- Edit draft.
- Preview/generate PDF.
- Issue/send.
- Mark negotiation/accepted/rejected/expired/cancelled.
- Create new version.
- Convert accepted version to order.

### Required Behavior

Quotation lifecycle:
DRAFT, ISSUED, SENT, NEGOTIATION, ACCEPTED, REJECTED, EXPIRED, CANCELLED; old versions may become SUPERSEDED.

An issued/accepted quotation must be changed through a new version rather than overwriting its historical commercial content.

An existing order created from V1 must not silently change when V2 is created.

### Required Views / UX

Quotation builder with client/service/items, scope, timeline, payment terms, revision terms, totals, preview PDF, and version history.

### Security / Audit

Official issued quotations and their versions are auditable commercial records.

### Acceptance Reference

`AC-QT-*`.

## 18. Module Specification — Orders & Payment Schedules

### Objective

Represent confirmed commercial work separately from mutable quotations.

### Primary Records / Dependencies

`orders`, `order_items`, `payment_schedules`, `order_amendments`; optional source quotation version/inbound request.

### Required User Actions

- Create manual order or from accepted quotation.
- Confirm/activate/complete order.
- Cancel/reactivate with reason.
- Create/approve amendment.
- Configure payment schedule.
- Create one or more projects from order.

### Required Behavior

Order states:
DRAFT → CONFIRMED → ACTIVE → COMPLETED.
ACTIVE may become CANCELLED; cancelled orders may be reactivated with explicit history.

Base contract value is preserved. Approved amendments change calculated final contract value rather than overwriting the base value.

Payment schedules support percentage or fixed amount and identify final payment where relevant.

### Events / Automation

Order confirmation may generate notification/Telegram alert.

### Security / Audit

Cancellation/reactivation/amendment approval are audited.

### Acceptance Reference

`AC-ORD-*`.

## 19. Module Specification — Projects

### Objective

Manage delivery work from planning to completion while exposing objective progress, blockers, and financial context.

### Primary Records / Dependencies

`projects`; dependencies on order/client/service, milestones, tasks, requests, timeline changes, finance, deployment, handover.

### Required User Actions

- Create/start project.
- Change valid status.
- Manage milestones/tasks.
- View derived progress.
- Mark waiting client, blocked, on hold.
- Propose/apply timeline changes.
- Complete/cancel subject to business rules.

### Required Behavior

Project statuses:
PLANNED, IN_PROGRESS, WAITING_CLIENT, BLOCKED, REVIEW, REVISION, READY_TO_DEPLOY, DEPLOYED, HANDOVER, COMPLETED, ON_HOLD, CANCELLED.

`OVERDUE` is derived from deadline + current state, not stored as manually editable truth.

Progress is calculated from milestone/task structure and must not be a free-form percentage input.

### Required Views / UX

Project workspace tabs:
Overview, Milestones, Tasks, Requests, Finance, Timeline, Deployment, Assets, Documents, Incidents, Handover, Activity.

### Events / Automation

Overdue, waiting-client-duration, task deadline, and handover-blocked notifications.

### Acceptance Reference

`AC-PRJ-*`, `AC-TIM-*`.

## 20. Module Specification — Milestones, Tasks & Progress

### Objective

Break project execution into measurable work and calculate progress consistently.

### Primary Records / Dependencies

`milestones`, `tasks`, `task_checklist_items`.

### Required User Actions

- Create/update milestones.
- Assign milestone weight.
- Create/update/complete tasks.
- Manage checklist items.
- Mark blocker reason.

### Required Behavior

Milestone weights for active project planning should total 100%.
Task statuses: TODO, IN_PROGRESS, BLOCKED, DONE, CANCELLED.
Priority: LOW, NORMAL, HIGH, URGENT.

Progress must be derived from task/milestone completion; exact calculation rule is defined in Business Rules.

### Acceptance Reference

Project-progress acceptance criteria.

## 21. Module Specification — Revision, Bug & Change Request

### Objective

Differentiate included revisions, developer-caused defects, and new billable scope.

### Primary Records / Dependencies

`project_requests` with type REVISION, BUG, CHANGE_REQUEST.

### Required User Actions

- Create request.
- Classify type.
- Track status.
- Approve billable change.
- Complete request.
- Link change request to quotation/amendment when required.

### Required Behavior

Revision:
- default 3 included cycles;
- one cycle can include multiple grouped notes;
- included revision consumes cycle count.

Bug:
- developer implementation defect;
- default non-billable;
- does not consume revision cycle;
- severity LOW/MEDIUM/HIGH/CRITICAL.

Change Request:
- new scope;
- does not consume revision cycle;
- may be billable;
- may affect deadline;
- may generate additional quotation/order amendment/invoice.

### Events / Automation

Warn OWNER when included revision quota is exhausted.

### Acceptance Reference

`AC-REV-*`, `AC-BUG-*`, `AC-CR-*`.

## 22. Module Specification — Timeline Change & Business Continuity

### Objective

Preserve original deadlines and document why delivery dates change, including owner unavailability and client dependency.

### Primary Records / Dependencies

`project_timeline_changes`, `owner_availability_periods`, client communication linkage.

### Required User Actions

- Propose timeline adjustment.
- Record reason and proposed date.
- Record client notification/agreement.
- Apply approved deadline.
- Record owner availability status.

### Required Behavior

Timeline changes may result from OWNER_UNAVAILABLE, WAITING_CLIENT, SCOPE_CHANGE, SERVER_INCIDENT, THIRD_PARTY, FORCE_MAJEURE, CLIENT_REQUEST, OTHER.

Owner availability statuses:
AVAILABLE, LIMITED, UNAVAILABLE, EMERGENCY.

A timeline proposal must not overwrite the active deadline until applied. Original deadline history remains visible.

No automatic refund/discount is triggered merely because owner is unavailable; compensation is case-by-case where justified.

### Acceptance Reference

`AC-BCP-*`, `AC-TIM-*`.

## 23. Module Specification — Invoices

### Objective

Create formal billing documents tied to client/order/project/payment schedule/maintenance where relevant.

### Primary Records / Dependencies

`invoices`, `invoice_items`, related credit notes and payment allocations.

### Required User Actions

- Create/edit draft.
- Issue invoice.
- Mark sent.
- Generate PDF.
- View balance/status.
- Void only when permitted.

### Required Behavior

Statuses:
DRAFT, ISSUED, SENT, PARTIALLY_PAID, PAID, OVERDUE, VOID.

PARTIALLY_PAID, PAID, and OVERDUE should be derived from adjusted total, valid payment allocation, due date, and void state where practical.

Issued invoice numbers are unique and not reused.

Invoice with valid payment must not be voided directly.

### Security / Audit

Invoice mutation is a sensitive financial action. Issuance/void must be audited.

### Acceptance Reference

`AC-INV-*`.

## 24. Module Specification — Payments, Allocations & Reversal

### Objective

Record actual money received and safely correct mistakes without erasing financial history.

### Primary Records / Dependencies

`payments`, `payment_allocations`; links to client/invoices.

### Required User Actions

- Record payment.
- Allocate payment.
- View payment history.
- Reverse incorrect payment with reason.

### Required Behavior

Payment status: VALID or REVERSED.

Valid payment is never hard-deleted. Wrong payment is corrected through reversal plus a new correct payment if needed.

Payment allocation supports one payment to one or more invoices even if v1 UI commonly defaults to one invoice.

Financial operations must be atomic and idempotent where appropriate.

Cross-client allocations are forbidden.

### Events / Automation

Valid payment may create in-app/optional Telegram notification and update invoice-derived state.

### Security / Audit

Reversal is a critical action requiring reason, audit, and re-authentication policy.

### Acceptance Reference

`AC-PAY-*`, cross-client finance criteria.

## 25. Module Specification — Credit Notes

### Objective

Reduce or adjust an issued invoice amount without misusing payment reversal.

### Primary Records / Dependencies

`credit_notes`, `credit_note_items`, linked invoice/client.

### Required User Actions

- Create draft.
- Issue credit note.
- Cancel draft where permitted.

### Required Behavior

Credit note adjusts invoice amount; it is not the correction mechanism for an incorrectly recorded payment.
Adjusted Invoice Total = Invoice Total - issued credit notes according to detailed rules.

### Acceptance Reference

`AC-CN-*`.

## 26. Module Specification — Expenses, Revenue, Cash Flow & Profitability

### Objective

Provide truthful financial visibility from real transactions and separate project economics from whole-business economics.

### Primary Records / Dependencies

`expenses`; derived financial views from invoices, payments, allocations, credit notes, orders/amendments.

### Required User Actions

- Record project expense.
- Record business expense.
- View revenue received.
- View transaction history.
- View cash flow.
- View project profitability.
- View business profitability.
- Filter by period/client/project/service/category.

### Required Behavior

Expense scope:
PROJECT or BUSINESS.

Project expense categories include infrastructure, resource/developer, domain, hosting, API, plugin, etc.
Business expenses include Ruang Digital domain/hosting, AI tools, software subscriptions, marketing, and general operating costs.

Do not store manually typed profit as source of truth.

Final Project Value = base order value + approved commercial amendments.
Projected Project Profit = final project value - project expenses.
Realized Project Profit = valid revenue actually received - project expenses.
Net Business Profit = realized business revenue - project expenses - business expenses (subject to finalized detailed rule).

Unpaid order value is not cash received.

### Required Views / UX

Finance Overview, Revenue, Invoices, Payments, Expenses, Credit Notes, Cash Flow, Profitability, Transaction History.

### Security / Audit

Financial reports are private. Money calculations use decimal/numeric semantics, never binary floating-point truth.

### Acceptance Reference

`AC-FIN-*`, `AC-EXP-*`.

## 27. Module Specification — Deployment & Handover

### Objective

Track technical deployment and enforce commercial readiness before official final handover.

### Primary Records / Dependencies

`deployments`, `handovers`, `handover_items`; related project/invoice/payment.

### Required User Actions

- Record deployment environment/provider/version/URL.
- Start handover.
- Complete handover checklist.
- Record client approval.
- Complete handover when eligible.

### Required Behavior

Deployment/testing may happen before final payment.
Official handover must be blocked while required final payment remains outstanding.
Required handover items must be completed before handover completion.

Secrets/passwords are not stored in deployment metadata.

### Acceptance Reference

`AC-HO-*`.

## 28. Module Specification — Product Registry / Internal Showcase

### Objective

Preserve delivered websites, apps, web apps, Google Apps Script systems, automations, and other products after project completion.

### Primary Records / Dependencies

`products`; links to client/project plus technical metadata, contracts, entitlements, maintenance, assets, incidents, documents.

### Required User Actions

- Create product from completed project.
- Update product metadata.
- Archive product.
- Set portfolio visibility/consent.
- Open product technical/contract/license/maintenance history.

### Required Behavior

Project represents delivery process; Product represents delivered operational result.

Product types:
WEBSITE, WEB_APP, MOBILE_APP, GOOGLE_APPS_SCRIPT, AUTOMATION, OTHER.

Default portfolio visibility is PRIVATE.

### Required Views / UX

Card/list filters by product type, client, status, maintenance, contract, grace, and entitlement state.

Product detail tabs:
Overview, Technical, Contract, License, Maintenance, Assets, Incidents, Documents, Activity.

### Acceptance Reference

`AC-PROD-*`.

## 29. Module Specification — Public Portfolio

### Objective

Expose only explicitly approved portfolio records to the future Ruang Digital public website.

### Primary Records / Dependencies

Public projection of `products` with portfolio fields/consent.

### Required User Actions

- Set PRIVATE/PUBLIC.
- Record portfolio consent APPROVED/DECLINED/NOT_REQUESTED.

### Required Behavior

Public portfolio requires:
`portfolio_visibility = PUBLIC`
AND
`portfolio_consent = APPROVED`.

Public response must exclude financial, contract, repository-private, licensing, audit, and internal-note fields.

### Acceptance Reference

Public portfolio criteria.

## 30. Module Specification — Contracts

### Objective

Manage project, license, maintenance, hosting, support, and managed-service agreements across time.

### Primary Records / Dependencies

`contracts`; links to client/project/product/maintenance where relevant.

### Required User Actions

- Create draft.
- Activate.
- Extend/renew.
- Suspend/terminate where permitted.
- Review expiring contracts.

### Required Behavior

Contract types:
PROJECT, LICENSE, MAINTENANCE, HOSTING, SUPPORT, MANAGED_SERVICE, OTHER.

Lifecycle includes DRAFT, ACTIVE, EXPIRING_SOON, GRACE_PERIOD, EXPIRED, SUSPENDED, TERMINATED, RENEWED according to detailed rules.

Renewal creates a new contract linked to the previous contract rather than overwriting historical dates.

### Events / Automation

Expiry reminders at configurable stages; default H-30, H-14, H-7, H-3, H-1.

### Security / Audit

Termination/suspension are sensitive and auditable.

### Acceptance Reference

`AC-CTR-*`.

## 31. Module Specification — License / Entitlement & Restriction

### Objective

Control access only for client products that are contractually and technically operated under a managed-service/license model.

### Primary Records / Dependencies

`entitlements`, `entitlement_events`, restriction policy/config, license-check logs as appropriate.

### Required User Actions

- View entitlement.
- Enter grace period.
- Restrict.
- Unlock.
- Revoke where contractually justified.
- Review license checks/history.

### Required Behavior

Entitlement statuses:
ACTIVE, GRACE_PERIOD, RESTRICTED, EXPIRED, REVOKED.

Default restriction policy is READ_ONLY unless a specific contract permits otherwise.

Restriction must never delete/corrupt client data.
Restriction requires reason, valid contractual basis, critical confirmation/re-authentication, entitlement event, and audit log.

Server outage must not equal immediate restriction. Client products use last-known valid entitlement/offline tolerance.

A fully transferred client-owned product without contractual managed-service rights must not contain a hidden lock backdoor.

### Events / Automation

Grace expiry creates action-required alert in v1. V1 does not automatically restrict without OWNER review.

### Security / Audit

License endpoint returns only minimum entitlement data; no client finance/internal notes. No destructive remote commands.

### Acceptance Reference

`AC-LIC-*`.

## 32. Module Specification — Maintenance

### Objective

Manage recurring post-delivery support/maintenance with fixed or project-percentage pricing.

### Primary Records / Dependencies

`maintenance_contracts`; links to client/product/project/service; invoice draft automation.

### Required User Actions

- Create/activate maintenance.
- Configure fixed amount or project percentage.
- Set monthly/annual billing.
- Renew/cancel.
- Review due/expiry.
- Generate/review recurring invoice drafts.

### Required Behavior

Pricing models:
FIXED_AMOUNT, PROJECT_PERCENTAGE.

Billing:
MONTHLY, ANNUALLY.

Percentage model snapshots base project value at contract creation so historical maintenance does not silently change later.

Automation may create DRAFT invoice but must not auto-issue in v1.

### Events / Automation

Default reminders H-30, H-14, H-7, H-3, H-1.

### Acceptance Reference

`AC-MNT-*`.

## 33. Module Specification — Asset Registry

### Objective

Track operational assets and ownership without becoming a password vault.

### Primary Records / Dependencies

Asset registry for DOMAIN, HOSTING, VPS, DATABASE, REPOSITORY, EMAIL, API, CLOUD_PROJECT, LICENSE, OTHER.

### Required User Actions

- Add/update/archive asset.
- Track provider, ownership, reference URL, start/expiry date.
- Filter expiring assets.

### Required Behavior

Ownership:
CLIENT_OWNED, RUANG_DIGITAL_MANAGED, THIRD_PARTY.

Credential fields only reference a secure vault/location; no plain passwords/API secrets.

### Events / Automation

Asset expiry reminders using configurable schedule.

### Acceptance Reference

`AC-AST-*`.

## 34. Module Specification — Incidents

### Objective

Record operational outages and major service issues separately from software bugs.

### Primary Records / Dependencies

`incidents`, `incident_updates`; linked to client/product/project/maintenance.

### Required User Actions

- Create incident.
- Set severity/status.
- Add timeline update.
- Record client notification.
- Resolve/close.
- Record root cause/resolution summary.

### Required Behavior

Incident types include SERVER_OUTAGE, DATABASE_OUTAGE, DOMAIN_DNS, SSL, THIRD_PARTY_API, DEPLOYMENT, SECURITY, DATA, OTHER.

Severity:
LOW, MEDIUM, HIGH, CRITICAL.

Lifecycle:
OPEN → INVESTIGATING → MONITORING → RESOLVED → CLOSED.

### Events / Automation

HIGH/CRITICAL incidents may trigger Telegram according to notification policy.

### Acceptance Reference

`AC-INC-*`.

## 35. Module Specification — Documents

### Objective

Provide structured document storage and versioning linked to business entities.

### Primary Records / Dependencies

`documents`, `document_versions`, `document_links`; Supabase Storage/private/public buckets.

### Required User Actions

- Create metadata.
- Upload version.
- Link document to entity.
- Archive.
- Request private download.

### Required Behavior

Document types include quotation, contract, invoice, payment proof, receipt, credit note, requirement, design, asset, documentation, handover, maintenance, other.

Private financial/commercial documents require authenticated access or temporary signed URL.
Public portfolio media is stored separately.

### Security / Audit

No private document may be exposed through a permanent public URL. Storage permissions must be tested.

### Acceptance Reference

`AC-DOC-*`.

## 36. Module Specification — Activity & Audit

### Objective

Separate human-readable business timeline from immutable technical/business audit evidence.

### Primary Records / Dependencies

`activities`, `audit_logs`.

### Required User Actions

- View activity timeline.
- View audit history where needed.
- No edit/delete audit action from normal application UI.

### Required Behavior

Activities summarize events for humans.
Audit logs capture actor, entity, action, before/after context, timestamp, and reason where relevant.

Critical records include invoice void, payment reversal, order cancel/reactivation, contract changes, license restrict/unlock, timeline changes, security/bank settings.

### Security / Audit

Audit logs are append-only/immutable from normal app workflows.

### Acceptance Reference

`AC-AUD-*`.

## 37. Module Specification — Notifications

### Objective

Centralize in-app attention items and multi-channel delivery state.

### Primary Records / Dependencies

`notifications`, `notification_deliveries`, preferences, event keys.

### Required User Actions

- View unread/all.
- Mark read.
- Archive.
- Open related entity.
- Configure selected delivery preferences.

### Required Behavior

Priorities:
LOW, NORMAL, HIGH, CRITICAL.

Notification delivery channel failures must not delete the core notification.
Duplicate scheduled reminders must be prevented.
Resolved business conditions should be removable from Needs Attention without deleting historical evidence.

### Events / Automation

In-app always where configured; Telegram/email according to preferences and severity.

### Acceptance Reference

`AC-NOTIF-*`.

## 38. Module Specification — Telegram

### Objective

Provide secure OWNER alerts, scheduled reports, and optional read-only queries.

### Primary Records / Dependencies

`telegram_connections`, notification deliveries, pairing tokens/config.

### Required User Actions

- Pair via short-lived single-use code.
- Receive alerts/reports.
- Optional read-only commands such as `/today`, `/projects`, `/finance`, `/contracts` after notification flow is stable.

### Required Behavior

V1 must not expose sensitive write commands such as restrict, reverse payment, void invoice, or delete.

Default reports:
Daily 20:00,
Weekly Monday 08:00,
Monthly day 1 at 08:00,
Yearly Jan 1 at 09:00,
all Asia/Jakarta and configurable.

Quiet hours default 22:00–07:00; CRITICAL may bypass.

### Security / Audit

Unregistered chats are rejected. Bot/webhook verification is mandatory. Bot tokens live only in secrets.

### Acceptance Reference

`AC-TG-*`.

## 39. Module Specification — Automation Engine

### Objective

Execute reminders, draft preparation, and scheduled reporting without making unsafe autonomous decisions.

### Primary Records / Dependencies

Cron/scheduler, automation services, `automation_runs`, scheduled report settings, notifications.

### Required User Actions

- Check project/invoice/contract/maintenance/asset deadlines.
- Detect lead follow-up.
- Detect waiting-client duration.
- Create configured notifications.
- Create maintenance invoice drafts.
- Send scheduled business reports.

### Required Behavior

Two automation styles:
event-driven and scheduled.

V1 automation may DETECT, NOTIFY, CREATE DRAFT, and SUGGEST.
It must not autonomously reverse payment, issue a final invoice, terminate a contract, grant refund, or restrict a client app.

Jobs must be idempotent/deduplicated and must write execution history.

### Acceptance Reference

`AC-AUTO-*`.

## 40. Module Specification — Reports

### Objective

Provide actionable operational and financial reporting from transactional source data.

### Primary Records / Dependencies

Derived queries/views over CRM, projects, finance, products, contracts, maintenance.

### Required User Actions

Required report families:
- Revenue
- Profit
- Expenses
- Outstanding
- Projects
- Clients
- Services
- Contracts
- Maintenance
- Leads

Period filters:
daily, weekly, monthly, quarterly, yearly, custom.

### Required Behavior

Reports must derive from source-of-truth transactions. They must not maintain separate manually editable totals.

Exports may include CSV/PDF where useful.

### Security / Audit

Reports containing client/finance/internal metrics are OWNER-only.

### Acceptance Reference

Reporting and finance consistency criteria.

## 41. Module Specification — Global Search & Quick Create

### Objective

Reduce navigation cost across a dense business application.

### Primary Records / Dependencies

Indexed searchable projections across clients, leads, quotations, orders, projects, products, invoices, payments, contracts.

### Required User Actions

- Search globally by name/number.
- Navigate directly to result.
- Quick-create common records.

### Required Behavior

Global search must respect authorization and must not leak private records through suggestion text.

Quick Create includes common actions such as Client, Lead, Quotation, Order, Project, Invoice, Payment, Expense.

### Acceptance Reference

`AC-SRCH-*`.

## 42. UX and Design System Requirements

### 42.1 Technology Direction

Frontend baseline:

- TypeScript
- React
- Next.js App Router
- Tailwind CSS
- customized shadcn/ui foundation
- Motion for restrained micro-interactions

### 42.2 Visual Direction

Working identity: **Ruang Digital — Neo Control System**

Characteristics:

- dark-first;
- deep navy / graphite surfaces;
- electric-lime brand accent;
- precise spacing;
- clean geometry;
- subtle borders;
- limited glass/gradient;
- high information density without visual clutter;
- premium developer/business-control-center feel.

### 42.3 Required Design Tokens

Centralized tokens for:

- colors;
- typography;
- spacing;
- radius;
- shadow/elevation;
- motion;
- breakpoints;
- semantic statuses.

### 42.4 Typography

Preferred direction:

- Geist Sans or equivalent modern UI sans;
- Geist Mono or equivalent for technical identifiers/numbers where appropriate.

### 42.5 Component Rules

Reusable components must be built rather than repeating ad-hoc markup:

- buttons;
- inputs/selects;
- badges/status;
- tables;
- drawers;
- dialogs;
- metric cards;
- money input/display;
- date controls;
- notifications;
- empty states;
- skeletons;
- confirmation patterns.

### 42.6 Explicit UI Restrictions

Do not:

- use generic admin-template styling without customization;
- use excessive neon/glow;
- use excessive glassmorphism;
- use random gradients;
- use giant rounded cards everywhere;
- animate every element;
- use emoji as primary application icons;
- use inconsistent spacing/status colors;
- add charts with no business question;
- sacrifice contrast/readability for a futuristic aesthetic.

### 42.7 Destructive / Critical UX

Normal action: direct save where safe.

Sensitive action: confirmation + reason where required.

Critical action: confirmation + reason + re-authentication/step-up where defined.

Examples: reverse payment, restrict entitlement, terminate contract, critical security settings.

## 43. Responsive Requirements

### Desktop

- Collapsible left sidebar.
- Top bar with breadcrumbs, search, quick create, notifications, profile.
- Tables optimized for business density.
- Optional secondary panel where it adds value.

### Mobile

Primary bottom navigation:

- Home
- Projects
- Clients
- Finance
- More

Complex desktop tables should transform into readable cards/lists or responsive data patterns rather than becoming unusable miniature tables.

Critical workflows that must remain practical on mobile:

- Dashboard / Needs Attention
- Client view
- Project view
- Record payment
- Add expense
- View invoice
- Contract/maintenance status
- Notifications

### Accessibility

Implementation must support:

- keyboard navigation;
- visible focus state;
- semantic form labels;
- meaningful errors;
- adequate contrast;
- reduced-motion behavior.

## 44. Technical Architecture Requirements

### 44.1 Primary Stack

- Frontend / Owner App: Next.js + React + TypeScript
- Styling: Tailwind CSS + customized shadcn/ui
- Backend application layer: Next.js server-side actions/route handlers/services where appropriate
- Database/Auth/Storage: Supabase + PostgreSQL
- Integration compute: Supabase Edge Functions where appropriate
- Scheduler: Supabase Cron or equivalent platform scheduler
- Source repository: GitHub
- Deployment candidate: Vercel for Next.js + Supabase backend

No separate NestJS backend is required for version 1.

### 44.2 Repository Direction

Preferred monorepo:

```text
/apps
  /owner
  /website

/packages
  /ui
  /business
  /validation
  /types
  /config

/supabase
  /migrations
  /functions
  /tests

/docs
```

Exact structure may be adjusted during implementation without violating architectural separation.

### 44.3 Application Layers

```text
UI
↓
Application Action / API
↓
Business Service
↓
Repository / Data Access
↓
PostgreSQL
```

Business rules must not be scattered directly inside UI buttons/components.

### 44.4 Environments

At minimum:

- LOCAL
- STAGING
- PRODUCTION

Production secrets/data must not be reused casually in local development.

### 44.5 Source of Truth

| Domain | Source of Truth |
|---|---|
| Client/Project/Order/Finance/Contract | PostgreSQL |
| Authentication | Supabase Auth |
| Private/Public files | Storage |
| Profit/balance/overdue/progress | Derived from transactional data |
| PDF | Generated representation |
| Telegram | Delivery channel only |
| License status | Entitlement + contract rules |

## 45. Database Requirements — Product-Level

The exact SQL schema belongs in `Database_Schema.md`. This MASTER PRD defines the required logical domains.

### Required Logical Domains

**Foundation**
- workspaces
- user profiles
- business profile
- bank accounts
- settings
- numbering

**Catalog**
- services
- service packages/features

**Inbound / CRM**
- inbound requests
- requirement forms/responses
- clients
- contacts
- communications
- leads

**Sales**
- quotations
- quotation versions/items
- orders/items
- amendments
- payment schedules

**Projects**
- projects
- milestones
- tasks/checklists
- project requests
- timeline changes
- owner availability

**Finance**
- invoices/items
- payments
- payment allocations
- credit notes/items
- expenses
- derived financial reporting views

**Operations**
- products
- contracts
- entitlements/events
- maintenance
- deployments
- handovers/items
- incidents/updates
- assets

**Documents/System**
- documents/versions/links
- activities
- audit logs
- notifications/deliveries
- Telegram connections
- automation runs

### Database Standards

- UUID primary identifiers.
- `NUMERIC/DECIMAL` for money.
- timezone-aware timestamps.
- ISO currency codes.
- archive/soft-delete where appropriate.
- no hard delete for issued/confirmed financial/commercial/audit history.
- foreign-key integrity.
- unique official numbering.
- indexes on high-use filters/search.
- RLS on exposed data.
- secrets are not stored in ordinary business tables.

### Derived Values

At minimum, these must not be treated as manually typed truth:

- project overdue;
- project progress;
- invoice balance;
- invoice payment-derived status;
- final contract/project value;
- projected profit;
- realized profit;
- business net profit;
- revision remaining;
- contract-expiry warning state where practical.

## 46. API and Integration Requirements

The exact endpoint contract belongs in the API documentation/build implementation, but the following boundaries are mandatory.

### 46.1 Owner App

Sensitive mutations must execute through server-side application/business services rather than trusting browser-only validation.

Examples:

- issue invoice;
- record/reverse payment;
- create credit note;
- confirm/cancel/reactivate order;
- approve amendment;
- complete handover;
- restrict/unlock entitlement;
- renew/terminate contract.

### 46.2 Public Website

Public API may:

- read approved public services/packages;
- read approved public portfolio;
- submit inbound request;
- submit secure-token requirement response.

Public API may not read clients, invoices, payments, expenses, profit, communications, audit logs, or internal contract/license data.

### 46.3 License API

License client receives only minimal entitlement result such as:

- status;
- restriction mode;
- expiry;
- grace period;
- server time;
- next/offline-valid check metadata where implemented.

Do not disclose client finance or internal reason detail.

### 46.4 Standard API Behavior

- structured success/error response;
- stable domain error codes;
- request IDs for diagnostics;
- server-side validation;
- idempotency for critical/retry-prone commands;
- ISO timestamps;
- precise monetary representation;
- pagination/filtering for large lists.

## 47. Security Requirements

Security is a release gate, not an optional enhancement.

### Required Layers

- Auth
- MFA for production OWNER
- server authorization
- database RLS
- private storage policies
- input validation
- rate limiting/anti-abuse for public endpoints
- secure webhook verification
- secret management
- audit
- monitoring
- backup/recovery

### Critical Security Rules

- Never expose privileged Supabase/server secrets to the browser.
- Never store passwords or API secrets in ordinary business tables.
- Public UI hiding is not authorization.
- Anonymous/public users cannot read private CRM/finance/project data.
- Private invoices/contracts/payment proof require authenticated/signed access.
- Critical license/finance actions require strong confirmation and audit.
- Audit logs cannot be edited/deleted through normal UI.
- Test RLS negative cases, not only happy paths.
- Production owner uses MFA.
- Public forms are validated, rate-limited, and protected against spam/abuse.

## 48. Notification and Automation Requirements

### Notification Priorities

- LOW
- NORMAL
- HIGH
- CRITICAL

### Default Alert Families

- New Request
- Order Confirmed
- Project Overdue
- Project Waiting Client
- Invoice Overdue
- Payment Received (configurable)
- Contract Expiring
- Grace Period
- Maintenance Due
- Asset Expiring
- Incident
- Lead Follow-Up
- Security Event

### Default Reminder Cadence

- Project overdue: +1, +3, +7 days, then weekly
- Invoice overdue: +1, +3, +7 days, then weekly
- Contract: H-30, H-14, H-7, H-3, H-1
- Maintenance: H-30, H-14, H-7, H-3, H-1
- Asset expiry: H-30, H-14, H-7, H-3, H-1
- Waiting Client: 3, 7, 14 days

### Automation Safety

V1 automation may detect, notify, create drafts, and suggest.

V1 automation must not autonomously:

- reverse payment;
- grant refund;
- issue final invoice;
- terminate contract;
- restrict client app;
- perform destructive data operations.

### Reliability

- scheduled/event jobs are idempotent;
- duplicate reminders are prevented;
- delivery failure does not erase business notification;
- automation runs are logged;
- retries are bounded.

## 49. Telegram Requirements

### Version 1 Functions

- alert delivery;
- scheduled business reports;
- optional read-only commands after core delivery is stable.

### Forbidden Sensitive Commands

Telegram must not provide direct version-1 commands to:

- reverse/edit/delete payment;
- void financial records;
- restrict/unlock client application;
- terminate contract;
- delete business data.

### Pairing

Connection requires:

- OWNER-generated pairing code;
- short expiry;
- one-time use;
- mapping to authorized Telegram user/chat.

### Scheduled Reports

Default:

- Daily: 20:00
- Weekly: Monday 08:00
- Monthly: day 1 at 08:00
- Yearly: January 1 at 09:00

Timezone: Asia/Jakarta.

Daily/weekly/monthly/yearly profit reports use **realized financial data**, not unpaid order values.

### Quiet Hours

Default 22:00–07:00. CRITICAL events may bypass.

## 50. PDF and Document Generation Requirements

Server-side generation is required for formal documents such as:

- quotation;
- invoice;
- receipt;
- credit note;
- relevant completion/handover reports.

Database records remain source of truth; PDF is a generated representation.

PDF generation must use:

- Ruang Digital business identity;
- correct client;
- correct official number;
- correct dates;
- precise totals;
- selected bank information;
- document-specific terms.

Generated private documents must be stored privately.

## 51. Error Handling and Observability

### User-Facing Errors

Must be understandable business messages, for example:

- `Invoice tidak dapat di-void karena sudah memiliki pembayaran.`
- `Final payment harus lunas sebelum handover diselesaikan.`

Do not expose database error codes/stack traces directly to users.

### Technical Diagnostics

Logs should include:

- request ID;
- domain error code;
- application context;
- stack/error details where appropriate;
- automation/Telegram/license failure context.

Separate:

- activity timeline;
- audit log;
- technical application logs.

Monitoring should cover at minimum:

- application errors;
- database errors;
- cron failures;
- Telegram failures;
- public API failures;
- license endpoint failures.

## 52. Testing Strategy Requirements

Detailed scenarios are maintained in `Acceptance_Criteria.md`, but implementation must include these test layers:

1. Unit tests
2. Database tests
3. RLS/security tests
4. Integration tests
5. API tests
6. UI/component tests where valuable
7. End-to-end tests
8. Failure/resilience tests
9. Responsive/accessibility tests
10. Backup/restore tests
11. Production smoke tests

### Critical Test Families

**Finance**
- invoice balance/status;
- partial/full payment;
- reversal;
- credit note;
- cross-client isolation;
- atomic transaction;
- idempotency;
- profit calculations.

**Project**
- valid status flow;
- overdue;
- progress;
- revisions;
- bugs;
- change request;
- handover payment gate.

**License**
- active/grace/restrict/unlock;
- audit/event history;
- read-only restriction;
- server-outage/offline tolerance;
- no data deletion.

**Security**
- anonymous denial;
- RLS;
- private storage;
- public API boundaries;
- webhook verification;
- critical-action authorization.

**Recovery**
- backup;
- restore into isolated environment;
- verify critical records.

## 53. Golden Path End-to-End Workflow

The primary business E2E workflow must be demonstrably functional:

```text
Inbound Request
↓
Client
↓
Lead
↓
Quotation
↓
Accepted
↓
Order
↓
Payment Schedule / DP
↓
Project
↓
Milestones / Tasks
↓
Invoice
↓
Payment
↓
Development / Revision / Change
↓
Final Invoice
↓
Final Payment
↓
Deployment
↓
Handover
↓
Completed
↓
Product Registry
↓
Contract / Maintenance
```

Additional mandatory E2E paths:

1. Billable Change Request → additional quotation/amendment → invoice/payment.
2. Wrong Payment → reversal → corrected payment.
3. Contract expiry → reminder → renewal.
4. Managed app → grace → restriction → unlock.
5. License server unavailable → valid offline tolerance continues service.
6. Owner unavailable → timeline change → client communication history.

## 54. Feature Priority

### P0 — Core Build

- Authentication/MFA production
- Business settings/bank
- Dashboard
- Inbox
- Clients/contacts/communications
- Leads
- Services/packages
- Quotations/versioning
- Orders/amendments/payment schedules
- Projects/milestones/tasks
- Revision/bug/change request
- Timeline/business continuity
- Invoices/payments/reversal/credit notes
- Expenses/revenue/cash flow/profit
- Deployments/handover
- Product Registry
- Contracts
- License/entitlement
- Maintenance
- Assets
- Incidents
- Documents
- Activity/audit
- Notifications
- Security/RLS
- Backup/recovery
- Reports

### P1

- Telegram integration
- advanced scheduled reports
- public website Inbox integration before website launch
- expanded read-only Telegram commands
- product health checks if justified

### P2

- Client Portal
- GitHub/Vercel integrations
- AI assistant/agent
- payment gateway
- deeper automation
- expanded team roles

## 55. Implementation Batch Plan

The exact boundaries may be refined before coding, but the baseline sequence is:

| Batch | Scope |
|---|---|
| 0 | Project Foundation / monorepo / quality tooling / base design system |
| 1 | Authentication + OWNER profile + business settings |
| 2 | Inbox + Clients + Contacts + Communications + Leads |
| 3 | Services + Packages + Quotations |
| 4 | Orders + Amendments + Payment Schedules |
| 5 | Projects + Milestones + Tasks + Timeline |
| 6 | Revision + Bug + Change Request |
| 7 | Invoices + Payments + Allocations + Reversal + Credit Notes |
| 8 | Expenses + Revenue + Cash Flow + Profitability |
| 9 | Deployment + Handover + Product Registry + Assets |
| 10 | Contracts + License/Entitlement |
| 11 | Maintenance + Incidents + Documents |
| 12 | Notifications + Automation |
| 13 | Telegram |
| 14 | Dashboard + Reports + Global Search refinement |
| 15 | Public website integration boundaries / request flow as needed |
| 16 | Security Hardening + RLS comprehensive audit |
| 17 | Integration, regression, recovery, production readiness |

Do not instruct AI Studio to build the entire system in a single uncontrolled prompt.

## 56. Definition of Done Per Batch

A batch is not complete merely because AI Studio says implementation is finished.

A batch is `DONE` only when:

- planned scope is implemented;
- database migration exists where required;
- code compiles/builds;
- lint/typecheck passes;
- relevant unit/database/RLS/integration tests pass;
- relevant acceptance criteria are verified;
- critical negative cases are tested;
- no unresolved blocker/critical defect remains;
- Development Log is updated;
- known issues are separated from technical debt;
- security impact is reviewed;
- regression suite remains green.

## 57. CI/CD Quality Gates

Expected pipeline concept:

```text
PUSH / PULL REQUEST
    ↓
Lint
    ↓
Type Check
    ↓
Unit Tests
    ↓
Database / RLS Tests
    ↓
Integration Tests
    ↓
Build
    ↓
Preview / Staging
```

Production deploy must be blocked by failures in critical gates.

Database migrations are version-controlled. Production schema must not rely on undocumented manual dashboard edits.

## 58. Data Import, Export, Backup and Recovery

### Export

Expected export capability for useful business data such as:

- Clients
- Projects
- Invoices
- Payments
- Expenses
- Reports

Formats may include CSV/PDF according to domain.

### Import

Import flow must be safe:

```text
Upload
→ Validate
→ Preview
→ Detect conflicts
→ Confirm
→ Import
```

No blind raw overwrite.

### Backup

Protect:

- database;
- storage/files;
- source code.

### Recovery

A backup is not considered proven until restore is tested in an isolated environment.

Recovery documentation must identify:

- repository location;
- deployment provider;
- database/storage recovery;
- critical external-service configuration;
- emergency access procedure without embedding secrets in documentation.

## 59. Business Continuity Requirements

Ruang Digital is initially a solo-developer operation, creating key-person risk.

The system must support:

- OWNER availability status;
- project timeline adjustment;
- client notification record;
- incident history;
- asset ownership;
- documented recovery procedure.

Operational principles:

1. Notify client proactively when meaningful impact is expected.
2. Preserve original deadline and adjustment history.
3. Do not automatically compensate every delay; assess case by case.
4. Client should not lose ownership/access to assets that contractually belong to them merely because Ruang Digital is unavailable.
5. Critical project credentials remain in a proper secret/password manager, not this application.

## 60. Production Readiness Gates

Before production classification, the following must be verified:

- production database ready;
- migrations verified;
- OWNER MFA enabled;
- RLS policies tested;
- public/private storage reviewed;
- secrets absent from client bundle/repository;
- financial integrity tests pass;
- idempotency/reversal pass;
- license restrict/unlock pass;
- license fail-safe pass;
- backup enabled;
- restore test pass;
- Telegram/automation pass if included in release;
- PDF generation pass;
- responsive core workflows pass;
- audit records pass;
- error monitoring active;
- production deployment works;
- production smoke test passes.

A blocker/critical security, finance, data-integrity, or recovery failure prevents `READY FOR PRODUCTION`.

## 61. Known Issues vs Technical Debt

These must be tracked separately.

### Known Issue

A concrete problem in behavior or usability that exists in the build.

Example:
- a specific mobile animation occasionally stutters while function remains usable.

### Technical Debt

A consciously accepted implementation compromise that is currently functionally correct but should be improved.

Example:
- a report query produces correct results but needs performance optimization before significantly larger scale.

### Acceptance Failure

A requirement that does not work as specified.

Example:
- payment can be duplicated or profit is calculated incorrectly.

Acceptance failures, especially high/critical ones, cannot be relabeled as technical debt merely to pass a release.

## 62. Final Build Report — Mandatory Post-Build Deliverable

The post-build **Final Build Report** must remain mandatory and is separate from the pre-build Project Blueprint Report.

It must include:

1. Executive build summary
2. Planned vs Built matrix
3. Module completion
4. Feature completion
5. Acceptance scorecard
6. Database/migration verification
7. RLS/security audit
8. Financial integrity verification
9. Product/contract/license verification
10. Telegram/automation verification
11. PDF/document verification
12. Responsive/accessibility verification
13. Backup/restore verification
14. Performance/observability status
15. Public website/API readiness
16. Known Issues
17. Technical Debt
18. Deferred Scope
19. Production checklist
20. Final release classification
21. Next development roadmap

Final classification:

- `READY FOR PRODUCTION`
- `READY WITH ACCEPTED LIMITATIONS`
- `NOT READY FOR PRODUCTION`

The report must use evidence from Development Logs, tests, migrations, builds, staging, security checks, and smoke tests — not AI implementation claims alone.

## 63. Required Development Evidence

Each implementation batch must contribute evidence for the Final Build Report.

Recommended `Development_Log.md` batch structure:

```text
Batch
Date
Planned Scope
Implemented Scope
Files Created / Modified
Database Migrations
Business Rules Implemented
Tests Run
Acceptance Results
Security Notes
Known Issues
Technical Debt
Final Status: PASS / FAIL / BLOCKED
```

This evidence becomes the basis for planned-vs-built auditing.

## 64. Controlled Future Documents

After this file, the documentation process continues **one document at a time**, in this order unless intentionally changed:

1. `Business_Rules.md`
2. `Database_Schema.md`
3. `Acceptance_Criteria.md`

These documents are not embedded wholesale in MASTER PRD because they need to remain independently reviewable and maintainable.

After the controlled documentation set is complete:

1. finalize implementation/build plan;
2. prepare AI Studio prompt template;
3. build Batch 0;
4. audit/test/fix;
5. update Development Log;
6. continue batch-by-batch.

## 65. Pre-Build Implementation Constraints

AI-assisted implementation must follow these constraints:

- Do not silently remove or simplify business rules because implementation is difficult.
- Do not invent additional business workflow without documentation.
- Do not hardcode calculated financial/project values that should be derived.
- Do not bypass RLS merely to make a query work.
- Do not expose server secrets.
- Do not build destructive licensing backdoors.
- Do not hard-delete financial/audit history.
- Do not change unrelated modules during a batch without documented reason.
- Do not declare a batch complete without tests/evidence.
- Do not use placeholder/mock data in production paths unless clearly isolated.
- Do not rely on UI-only authorization.
- Do not use floating-point arithmetic as financial truth.
- Do not let public forms create final orders/projects automatically.

## 66. MASTER PRD Sign-Off Baseline

This version is considered the **MASTER PRD v1.0 pre-build baseline** for Ruang Digital.

It may be revised before or during implementation only through explicit documentation updates. If implementation discovers a missing rule, the controlled documents must be updated before the behavior is treated as final.

### Current Readiness

- Product Discovery: COMPLETE
- Business Design: COMPLETE
- Feature Matrix: COMPLETE
- Data Model / ERD: BASELINED
- UX Architecture: COMPLETE
- Design Direction: COMPLETE
- Technical Architecture: COMPLETE
- Security Architecture: COMPLETE
- API Boundary: COMPLETE
- Telegram / Automation: COMPLETE
- Acceptance Strategy: COMPLETE
- Test Strategy: COMPLETE
- Project Blueprint Report: COMPLETE
- MASTER PRD: **COMPLETE — v1.0**
- Detailed Business Rules: NEXT DOCUMENT
- Exact Database Schema: PENDING
- Full Acceptance Criteria Catalog: PENDING
- Development: NOT STARTED

**Next controlled deliverable:** `Business_Rules.md`
