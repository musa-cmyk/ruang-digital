# Ruang Digital — FT2 authenticated E2E and MFA hardening

FT2 full gate **BLOCKED**. The existing protected Vercel preview was the actual Owner app. Its active session passed the server's canonical OWNER ACTIVE/workspace checks and the Settings security card displayed actual Supabase Auth AAL2. Authenticated positive quotation flows ran against Ruang Digital Dev with disposable tagged fixtures. Latest branch changes have local verification, but have not been deployed or applied to the remote database.

Baseline `main`: `4c2cc1b3309944256f4e3f26f19522fb760298e4`. Work branch: `fix/ft2-owner-mfa-e2e`. Issue [#1](https://github.com/musa-cmyk/ruang-digital/issues/1) remains OPEN. FT3 remains CLOSED.

## Verification

| Check | Status | Evidence |
|---|---|---|
| Dependency installation | PASS | `npm ci --ignore-scripts`, 98 packages; lifecycle scripts disabled |
| Regression | PASS | 155 tests, 36 suites, zero failures; npm and TAP logs |
| UI render | PASS | 3 tests, including the original 2 and archived-client regression |
| Application security | PASS | 13 behavioral tests: real middleware/CRM guards, minimal bootstrap parser, navigation guard; inert Supabase/DOM boundaries |
| PostgreSQL security | PASS (local) | 10 tests against isolated PGlite PostgreSQL; all 13 baseline migrations loaded unmodified plus the new forward migration |
| TypeScript | PASS | All 6 workspace projects |
| Owner production build | PASS | Next.js runtime build, including restricted `/mfa/enroll` |
| Website production build | PASS | Next.js production build; retained after Owner-only follow-up fix |
| Secret/build-artifact audit | PASS | No forbidden tracked/unignored artifacts or scanned secret patterns; no old migration modified |

Logs are in [verification/ft2-hardening-logs](verification/ft2-hardening-logs). Detailed machine-readable results: [FT2_Authenticated_E2E_Evidence.json](verification/FT2_Authenticated_E2E_Evidence.json). The prelogin evidence is an explicitly superseded historical snapshot.

## Browser scenarios

| Scenario | Status | Evidence / limit |
|---|---|---|
| App identity and OWNER ACTIVE + AAL2 | PASS | Actual Owner preview, successful server-gated Settings snapshot and real AAL2 display; dashboard badge alone was not accepted |
| Dashboard/navigation | PASS | Settings, CRM, quotations and detail/list navigation; dashboard metrics remain placeholder UI |
| Quotation list/search | PASS | Initial count 0; two fixture quotes; official number, lead name, unmatched and cleared searches |
| Client draft | PASS | Client fixture -> DRAFT V1 |
| Lead draft | PASS | Unlinked manual lead fixture -> DRAFT V1, contact recipient |
| Scope/timeline/payment/revision terms | PASS | Saved V1, persisted after reload; independent V2 scope update |
| Item add/edit/delete | PASS | Added two items, edited QA quantity/price, added then deleted a temporary third item |
| Subtotal/document discount/total | PASS | 2 × 1,250,000 − 100,000 = 2,400,000; QA 3 × 250,000 = 750,000; subtotal 3,150,000 − 150,000 = total 3,000,000 |
| Issue V1 | PASS | ISSUED `QT-0001`; one ISSUE audit record in read-only remote verification |
| Reload without duplicate number | PASS | `QT-0001`, ISSUED and amounts unchanged |
| Real remote RPC retry/concurrency | NOT_VERIFIED | Browser has no repeat issue action after issuance. Sequential retry/single-audit verified locally, not substituted for remote HTTP testing |
| Clone V2 | PASS | Copied commercial fields/items; DRAFT V2 on same numbered parent |
| V1 immutability | PASS (browser/persistence) | V2 scope changed while V1 retained old scope and disabled editing. Forbidden SQL mutations passed locally; hostile remote mutation not tested |
| Print DRAFT | NOT_VERIFIED | Real button clicked; browser exposed neither print dialog nor resulting PDF |
| Print ISSUED | NOT_VERIFIED | Real print/PDF button clicked; no observable PDF result |
| Unsaved issue and back navigation | PASS | Issue refused unsaved inputs; dismissing back-link confirmation retained draft inputs |
| Unsaved reload | FAIL (current preview) | Reload discarded unsaved timeline without warning; branch fix passes local event test, browser retest pending |
| Archived historical CRM reference | FAIL (current preview) | Archival removed client name from quotation list. Branch fix loads historical references and excludes archived clients from new draft choices; real TSX render test passes, browser retest pending |
| Real anonymous/inactive/non-OWNER/AAL1 browser denial | NOT_VERIFIED | No separate negative browser sessions used; local guards and PostgreSQL negatives pass |
| Real direct RPC/Data API at AAL1 | NOT_VERIFIED | Actual AAL1 HTTP request not performed; remote still lacks new guards |
| Remote MFA hardening | FAIL | Live SECURITY DEFINER issuance function has no explicit AAL guard; new restrictive policy count is zero |
| Full test-data cleanup | NOT_VERIFIED | Client/lead archived; quote/version hard-delete protections prevent complete removal |

Browser proofs contain test data and no authentication inputs:

![Issued V1](verification/screenshots/ft2-issued-v1-browser-20261010.jpg)

![Draft amounts](verification/screenshots/ft2-draft-browser-20261010.jpg)

## Prepared hardening

The app requires both current and next assurance levels to be AAL2, including after factor revocation. AAL1 sessions reach only the exact challenge or restricted enrollment route. Settings and CRM/Sales Server Actions require MFA before business access. Login/middleware now use a caller-bound minimal OWNER bootstrap RPC, avoiding a deadlock when full profile reads require AAL2. No password, TOTP, recovery code or session token is logged or stored in source/evidence.

New forward migration: [20261010060000_owner_mfa_authorization.sql](../supabase/migrations/20261010060000_owner_mfa_authorization.sql), SHA256 `8b4ab6a408f7c95089c48e5f0fa73b9b0a05032b31e90d9b251d6cc424b0768c`.

It adds restrictive AAL2 + verified-factor + active-OWNER policies to 18 tables while retaining their existing workspace policies. The minimal no-argument bootstrap returns only the caller's role/status/workspace. The exact applied FT2 issuance implementation moves to the private schema with API execution revoked; a checked public wrapper retains its original signature and numbering/retry/audit behavior. Invoker draft/clone/conversion RPCs are protected by restrictive RLS. Existing migrations are neither changed nor replayed remotely.

The local PostgreSQL tests cover AAL1/missing-AAL reads and writes, direct issue/draft/clone/conversion RPC rejection, inaccessible private issuance implementation, active AAL2 positive flow, existing workspace scoping, idempotent issue, immutability, clone, factor revocation and disabled OWNER. Auth claims/catalog are local fixtures. These tests do not establish remote HTTP behavior, cryptographic JWT verification, concurrent sessions, or Supabase-hosted behavior.

**Deployment order:** OWNER approval -> apply only the new migration to Ruang Digital Dev -> verify live catalog and actual AAL1/AAL2 requests -> create a protected preview from the tested branch -> user-operated login/MFA -> retest changed browser behaviors and print. The latest app must not be deployed before its bootstrap RPC exists. No production deployment or merge is authorized by this report.

## Fixture retention

Tag: `FT2-E2E-20261010-0447`. Client `5dd06269-e9af-4299-a223-3e7dc4fe3844` is ARCHIVED. Lead `3e40871f-9499-45ff-8a8d-c595e880c66d` is archived. Client quotation `90c52d1a-9c8e-4409-a99b-91041a1807e3` has ISSUED V1 `fcbebc9f-8e4f-4e39-8adb-659ef0b3bc11` and DRAFT V2 `5949fe5c-2a2b-44cc-afb7-5bdbbf7c2822`. Lead quotation `07fb45b8-edca-4699-a3d0-d6c2fbc91f6a` has DRAFT V1 `f49373a7-26d4-4c3b-858a-fca437af2452`.

These two quotation parents, three versions, related items and one issuance audit remain identifiable test records. Applied hard-delete/immutability protections were kept active and the numbering counter was not rewound. No pre-existing business records were edited or deleted. Complete deletion is a remaining cleanup blocker, not a claimed PASS.
