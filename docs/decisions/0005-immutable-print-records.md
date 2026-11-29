# ADR 0005: Immutable shared print records, caller-owned geometry

papers/themes were frozen only at the outer dictionary. Their nested records remained mutable, so an importer could change a shared paper dimension or theme color and silently alter later users of geometry/rendering. Source/caller inspection found no writes to these records, and custom mutable paper/theme definitions are not a supported product contract (the exported option dictionaries already disallow adding/replacing entries).

Freeze each declared record directly. This completes the immutable specification boundary already used for labels and text constraints, without a recursive deep-freeze utility, duplicated copy or new module. Existing values, option IDs/order and rendering formulas remain the same. geometry continues to return a fresh caller-owned object, so downstream edits to a derived layout do not affect the authority.

A regression first failed on the shallowly frozen records. It now verifies every nested record is frozen, writes fail and subsequent geometry is unchanged, while returned geometry remains independent. All 16 Node tests, build and served business/state browser suites pass locally; Linux CI also exercises the standalone offline edition.
