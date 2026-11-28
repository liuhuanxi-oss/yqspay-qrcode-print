# QR architecture governance progress

Full goal covers QR print, reconciliation and split calculator; it remains active and incomplete. This repository uses an isolated linked checkout on refactor/print-specification, based on c69a2a9. Reconciliation governance is tracked in its own worktree and draft PR #1.

## B02: canonical print specification

Before: HTML maintained option lists and maxlength/required flags separately from domain validation; rendering repeated supported QR labels; DPI was repeated in geometry, PNG defaults and UI dimensions.

After: src/core.js owns print DPI, supported layout choices, paper geometry, themes, supported QR labels and immutable text constraints. Browser controls/options derive from these definitions. Renderer validates labels against the same source. Both original consumers were migrated and the duplicated HTML/renderer lists deleted. Public paper IDs, label order/defaults, strict numeric count contract and validation priority are retained.

Baseline: 4 existing Node tests and full browser acceptance passed before modification; A4 export pixels were saved outside Git. Initial migrated result: 5 tests and browser acceptance passed, and exported A4 image pixels matched the pre-refactor image exactly. Review identified a possible multi-error priority change; validation was adjusted to retain the original order and a regression added. Final verification: 6 Node tests pass, served and single-file offline browser acceptance pass, and A4 output pixels exactly match the pre-refactor baseline. DOM checks cover the original paper/layout/label choices and all text maxlength/required properties.

No original main checkout, release or production page is modified. Peer review/integration remain pending. B03 responsibility separation and runtime architecture guards are the next independent batch.
