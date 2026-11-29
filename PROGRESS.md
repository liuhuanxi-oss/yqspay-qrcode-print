# QR architecture governance progress

Full goal covers QR print, reconciliation and split calculator; it remains active and incomplete. This repository uses an isolated linked checkout on refactor/print-specification, based on c69a2a9. Reconciliation governance is tracked in its own worktree and draft PR #1.

## B02: canonical print specification

Before: HTML maintained option lists and maxlength/required flags separately from domain validation; rendering repeated supported QR labels; DPI was repeated in geometry, PNG defaults and UI dimensions.

After: src/core.js owns print DPI, supported layout choices, paper geometry, themes, supported QR labels and immutable text constraints. Browser controls/options derive from these definitions. Renderer validates labels against the same source. Both original consumers were migrated and the duplicated HTML/renderer lists deleted. Public paper IDs, label order/defaults, strict numeric count contract and validation priority are retained.

Baseline: 4 existing Node tests and full browser acceptance passed before modification; A4 export pixels were saved outside Git. Initial migrated result: 5 tests and browser acceptance passed, and exported A4 image pixels matched the pre-refactor image exactly. Review identified a possible multi-error priority change; validation was adjusted to retain the original order and a regression added. Final verification: 6 Node tests pass, served and single-file offline browser acceptance pass, and A4 output pixels exactly match the pre-refactor baseline. DOM checks cover the original paper/layout/label choices and all text maxlength/required properties.

No original main checkout, release or production page is modified. Peer review/integration remain pending. B03 responsibility separation and runtime architecture guards are the next independent batch.

## B03: responsibility boundaries

App now calls qr-image.js for recognition, render.js for poster composition and document.js for PNG/PDF bytes. Old implementations were removed from render.js; its existing named exports remain references to the canonical functions, verified by an identity contract test. No parallel algorithm or data cache was introduced.

An AST audit assigns every runtime file an owner, limits third-party imports to image/document adapters, forbids platform globals in domain, and checks missing/computed imports and cycles. Legacy render exports explain the poster-to-document re-export edge; no reverse edge is allowed. Final evidence: 14 Node tests, architecture audit and build pass. Served and standalone-offline browser acceptance pass; A4 output pixels match the original baseline exactly. Both QR codes decoded from the rendered PDF match the uploaded synthetic payloads. A specific guard permits legacy poster re-exports but rejects document I/O imports inside poster logic. Independent peer review/integration remain pending.

## Reviewable delivery

- 81a9647: canonical print specification and all UI/render consumers migrated.
- 5dc758c: full image/poster/document implementation migration, named-export identity contract and AST guards.
- Draft PR: https://github.com/liuhuanxi-oss/yqspay-qrcode-print/pull/1
- Linux CI for 5dc758c passed: core tests, build, served browser acceptance and standalone offline acceptance. Deployment is intentionally skipped for a PR. Evidence: https://github.com/liuhuanxi-oss/yqspay-qrcode-print/actions/runs/46165220627

Independent peer review and integration remain pending; CI is not counted as peer review. The split calculator isolated checkout is now attached at C:/Users/MLTZ/.codex/worktrees/split-calculator-architecture/yqspay-split-calculator, branch refactor/site-and-style; its existing 15 Node tests pass before migration.

## B07: QR session and export lifecycle

Browser audit confirmed real uploaded payloads and demo-derived previews remain separate; per-slot request counters and preview versions serve different cancellation scopes. A real Edge reproduction showed an obsolete PNG encoding failure overwrote a newer preview message. Export error handling now verifies captured version/card identity, preserving current failures and export-lock recovery. All 14 Node tests, build, seven deterministic state scenarios and full business browser acceptance pass in both served and single-file offline versions. Both browser suites are included in CI. No new runtime abstraction, payload rewrite, layout or public API change. ADR 0003 records ownership and alternatives. Independent peer review/integration remain pending.

## B08: reproducible and clean QR distribution

A regression seeded obsolete.js and synthetic .env and reproduced both surviving the old build. Build now verifies/cleans the exact project dist and validates outputs against one manifest shared with the HTTP adapter. The old server path list/MIME extension map/port default are removed. The four original server routes and standalone offline artifact contract are retained. A new independent real-build/HTTP test proves stale exclusion, identical bytes across two builds, public bytes/MIME/security headers and private/unlisted 404s. All 15 Node tests pass. CI includes served and standalone business/state checks. Independent peer review/integration remain pending.

## Shared specification follow-up

Caller audit found no paper/theme record writers. Both exported dictionaries had only shallow freezes, leaving a shared mutable path that could affect later renders. Nested records are now frozen directly (ADR 0005), retaining all values and caller-owned returned geometry. A regression reproduced the missing freeze before implementation. All 16 Node tests, build and served business/state browser suites pass locally; the new CI head still needs validation of served/offline paths. This is an enforcement of fixed supported print choices, not a new customization API.

## Independent review remediation

Read-only review verified a domain image/file/canvas API guard gap and a pre-existing pending-upload failure overwriting a newer demo status. Guard exclusions and negative fixtures now cover those APIs in all tools. QR retains current slot error details but updates shared preview status only for a currently required real slot. Two deterministic cases reproduce/protect demo and hidden-second-slot previews; all nine controlled state scenarios pass in served and standalone offline versions. All 17 Node tests, build and original served business acceptance pass locally. Independent follow-up and complete new Linux CI are pending; no payload/layout/schema change.

## Final isolated delivery

Independent reviewer follow-up confirmed both QR findings closed with no further concrete issue: image/file/canvas API ownership is guarded and unrelated pending upload failures preserve the active preview's status. Reviewer independently passed 8 architecture tests and syntax checks. Final code 3773e4e passed Linux CI 46263152997: 17 Node tests, build, served and standalone-offline full business acceptance and all nine deterministic state scenarios. Windows served business/state and offline state rechecks also passed. No code changed after that review/CI; this final batch updates documentation only.

The full three-repository acceptance matrix and completed task pool are maintained in reconciliation draft PR #1 under docs/governance-acceptance.md, docs/governance-review.md and docs/governance-backlog.md. All five cross-repository independent review findings are closed; 70 Node tests pass across the tools. Current high-value governance is converged. Original main remains clean at c69a2a9. Per user instruction, this draft remains unmerged and no publication/deployment is performed. Independent sub-agent review is not human GitHub approval.
