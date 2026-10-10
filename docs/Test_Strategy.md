# RUANG DIGITAL
## TEST STRATEGY v1.0

**Product:** Ruang Digital Developer Business Management System  
**Document Type:** Controlled Test Strategy / Verification Plan  
**Status:** PRE-BUILD BASELINE  
**Primary User:** OWNER — Ruang Digital  
**Primary Timezone:** Asia/Jakarta  
**Prepared:** 26 September 2026  

> This document defines **how the already-approved Ruang Digital design will be verified**. It does not introduce new product behavior. Product scope remains governed by `MASTER_PRD.md`, business behavior by `Business_Rules.md`, persistence by `Database_Schema.md`, and expected PASS/FAIL behavior by `Acceptance_Criteria.md`.

---

# 0. Controlled Documentation and Non-Expansion Rule

| Document | Authority |
|---|---|
| `MASTER_PRD.md` | Product scope, modules, UX, architecture, implementation boundaries |
| `Business_Rules.md` | Detailed business behavior, invariants, transitions, allowed/prohibited actions |
| `Database_Schema.md` | Tables, fields, keys, constraints, indexes, RLS, persistence |
| `Acceptance_Criteria.md` | Objective PASS/FAIL expected behavior |
| `Test_Strategy.md` | **Verification method, test layers, evidence, gates, and execution discipline** |
| `Ruang_Digital_Project_Blueprint_Report_v0.1.md` | Planning rationale and design history |

## 0.1 Non-Expansion Rule

- This strategy must not create a new feature, entity, field, table, status, state transition, role, workflow, automation, integration, or commercial rule.
- A test may only verify behavior already approved by the controlled documentation set.
- If a test requires expected behavior that is absent or contradictory in the controlled documents, the result is **BLOCKED FOR DOCUMENT RECONCILIATION**. The tester must not invent the expected behavior.
- Test tooling may be selected or refined during implementation, but tooling choices must not change product behavior.
- `Acceptance_Criteria.md` remains the authoritative expected-result catalog. This file determines **where, how, and with what evidence** those criteria are tested.

## 0.2 Traceability Baseline

- Business rules in the controlled baseline: **280**.
- Acceptance criteria in the controlled baseline: **280**.
- Required acceptance traceability: **100%**.
- Every implemented batch must identify which `AC-*` items it covers.
- No acceptance item may be marked `PASS` solely because a page, button, or table exists.
