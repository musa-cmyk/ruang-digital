# RUANG DIGITAL
## BUSINESS RULES v1.0

**Product:** Ruang Digital Developer Business Management System  
**Document Type:** Controlled Detailed Business Rules Specification  
**Status:** PRE-BUILD BASELINE  
**Primary User:** OWNER — Ruang Digital  
**Primary Timezone:** Asia/Jakarta  
**Primary Currency:** IDR  
**Prepared:** 25 September 2026  

> This document defines detailed business rules, state transitions, validation rules, calculation formulas, and cross-module invariants for the Ruang Digital system.
> Every rule has a unique `BR-*` identifier matching `AC-*` in `Acceptance_Criteria.md`.

---

# 1. Traceability Summary

The 280 business rules correspond 1:1 with `Acceptance_Criteria.md` (AC-GEN-001 through AC-CTRL-004):
- GEN (Global Principles): BR-GEN-001 through BR-GEN-010
- AUTH (Authentication & Owner Controls): BR-AUTH-001 through BR-AUTH-007
- PUB (Public Website Boundary): BR-PUB-001 through BR-PUB-005
- INB (Inbound Requests & Intake): BR-INB-001 through BR-INB-007
- CLI (Clients & Contacts): BR-CLI-001 through BR-CLI-006
- COM (Client Communications): BR-COM-001 through BR-COM-004
- LEAD (Leads & Follow-Up): BR-LEAD-001 through BR-LEAD-005
- SVC (Service Catalog & Packages): BR-SVC-001 through BR-SVC-007
- QT (Quotations & Versioning): BR-QT-001 through BR-QT-010
- ORD (Orders): BR-ORD-001 through BR-ORD-010
- AMD (Order Amendments): BR-AMD-001 through BR-AMD-005
- PRJ (Projects): BR-PRJ-001 through BR-PRJ-006
- MILE (Milestones): BR-MILE-001 through BR-MILE-003
- TASK (Tasks): BR-TASK-001 through BR-TASK-003
- REV (Revisions): BR-REV-001 through BR-REV-005
- BUG (Bugs): BR-BUG-001 through BR-BUG-003
- CR (Change Requests): BR-CR-001 through BR-CR-005
- TIME (Timeline Changes): BR-TIME-001 through BR-TIME-004
- BCP (Business Continuity / Owner Availability): BR-BCP-001 through BR-BCP-005
- INV (Invoices): BR-INV-001 through BR-INV-012
- PAY (Payments & Allocations): BR-PAY-001 through BR-PAY-012
- CN (Credit Notes): BR-CN-001 through BR-CN-005
- EXP (Expenses): BR-EXP-001 through BR-EXP-004
- FIN (Finance, Revenue & Profitability): BR-FIN-001 through BR-FIN-010
- DEP (Deployments): BR-DEP-001 through BR-DEP-002
- HO (Handover): BR-HO-001 through BR-HO-005
- PROD (Product Registry): BR-PROD-001 through BR-PROD-004
- PORT (Portfolio Publication): BR-PORT-001 through BR-PORT-003
- AST (Asset Registry): BR-AST-001 through BR-AST-004
- CTR (Contracts): BR-CTR-001 through BR-CTR-008
- LIC (License / Entitlement): BR-LIC-001 through BR-LIC-018
- MNT (Maintenance): BR-MNT-001 through BR-MNT-007
- INC (Incidents): BR-INC-001 through BR-INC-005
- DOC (Documents & Storage): BR-DOC-001 through BR-DOC-006
- ACT (Activities): BR-ACT-001 through BR-ACT-002
- AUD (Audit Logs): BR-AUD-001 through BR-AUD-004
- NUM (Numbering): BR-NUM-001 through BR-NUM-003
- NOT (Notifications): BR-NOT-001 through BR-NOT-005
- TG (Telegram): BR-TG-001 through BR-TG-007
- AUTO (Automation): BR-AUTO-001 through BR-AUTO-009
- RPT (Reports): BR-RPT-001 through BR-RPT-005
- DATA (Data Integrity & Persistence): BR-DATA-001 through BR-DATA-005
- SEC (Security): BR-SEC-001 through BR-SEC-007
- ERR (Errors & Resilience): BR-ERR-001 through BR-ERR-004
- XMOD (Cross-Module Invariants): BR-XMOD-001 through BR-XMOD-010
- CTRL (Critical Action Controls): BR-CTRL-001 through BR-CTRL-004
