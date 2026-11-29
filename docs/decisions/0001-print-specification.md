# ADR 0001: Derive UI and rendering constraints from the domain specification

Considered retaining independent HTML/domain declarations with sync tests, adding a schema/UI framework, and deriving existing controls from the existing core module. Choose the last: it removes duplicate authority without adding a runtime library or generic component framework.

The existing public core exports remain. New specification exports are additive. DOM option construction belongs to app.js; the domain contains plain immutable data and existing pure validation/geometry. PDF, recognition and canvas I/O remain unchanged in this batch.

Deletion test: deleting the specification would require reintroducing parallel UI/domain/renderer lists. No new forwarding module exists. Display formatting (short paper name vs long selector label) stays in the UI adapter while dimensions remain domain-owned.

Validation uses independent paper-size/choice/text-limit contracts, DOM property checks, synthetic QR round trips, exact A4 pre/post pixel comparison and both served/offline browser acceptance. No real payment transaction or physical printer test is claimed.
