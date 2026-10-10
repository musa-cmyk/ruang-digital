# RUANG DIGITAL
## BUILD PLAN v1.0

**Product:** Ruang Digital Developer Business Management System  
**Document Type:** Controlled Implementation / Batch Execution Plan  
**Status:** PRE-BUILD BASELINE  
**Primary User:** OWNER — Ruang Digital  
**Primary Timezone:** Asia/Jakarta  
**Primary Currency:** IDR  
**Prepared:** 26 September 2026  

> This document converts the approved product baseline into a controlled implementation sequence. It does **not** introduce new product scope, business rules, statuses, database entities, workflows, or acceptance requirements. Every batch must implement only behavior already defined in the controlled documentation set.

---

# 0. Controlled Documentation and Non-Expansion Rule

## 0.1 Controlled source documents

Implementation must read the following controlled documents together:

| Document | Authority |
|---|---|
| `MASTER_PRD.md` | Product scope, module responsibilities, UX, architecture, implementation boundaries |
| `Business_Rules.md` | Detailed business behavior, invariants, transitions, allowed/prohibited actions |
| `Database_Schema.md` | Tables, columns, constraints, indexes, RLS, persistence and storage rules |
| `Acceptance_Criteria.md` | Objective PASS/FAIL verification |
| `Test_Strategy.md` | Approved testing layers, evidence requirements, quality gates and release verification |
| `Ruang_Digital_Project_Blueprint_Report_v0.1.md` | Planning rationale and pre-build design context |
| `Build_Plan.md` | **Implementation sequence and batch execution control — THIS DOCUMENT** |
| `Development_Log.md` | Evidence recorded during implementation |
| `Final_Build_Report.md` | Mandatory planned-vs-built and production-readiness audit |

## 0.2 Conflict rule

`Build_Plan.md` does not override product requirements.

If implementation exposes a conflict between controlled documents:

1. stop implementation of the affected behavior;
2. do not guess;
3. identify the conflicting requirements;
4. reconcile the controlled documentation;
5. resume only after the source-of-truth documents agree.

A developer or AI implementation tool must never solve a documentation conflict by silently inventing a new workflow, field, status, or business rule.

## 0.3 Non-expansion rule

During a batch, the implementation agent must not:

- add an unapproved module;
- add a new business status;
- add a new database entity merely for convenience;
- change an approved state transition;
- change finance formulas;
- introduce an automatic destructive action;
- expand Telegram from read-only/notification behavior into sensitive writes;
- make public website requests create final business records directly;
- weaken RLS, MFA, audit, backup, or financial safeguards;
- replace versioning/reversal/history with destructive overwrites;
- implement P2/deferred features without a separate approved scope change.

Refactoring is allowed only when it preserves approved behavior and remains inside the active batch boundary.
