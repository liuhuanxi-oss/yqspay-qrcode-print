# ADR 0004: Reproducible QR distribution with one output authority

## Problem and decision

The build overwrote known outputs without removing older files. A regression that seeded obsolete.js and a synthetic .env reproduced both remaining in dist after a build. Pages publishes that whole directory, so a development-server allowlist alone did not protect the release artifact.

Clean only the resolved project dist directory before building. scripts/site-config.mjs is the single expected generated-file/MIME/default-port authority, consumed by build verification and the HTTP adapter. The old server allowlist/extension MIME map and duplicated port default are removed. Fail the build if its final output set deviates from the declared distribution. Keep the existing bundled web app, standalone offline edition and license notices; no bundler/framework rewrite or shared package is required.

## Compatibility and alternatives

Preserve the four original locally served paths, exact content types and headers. The offline artifact remains a file opened directly and remains excluded from the local server, as before. Existing Pages artifact naming is unchanged. The server now reports its actual bound port so ephemeral-port acceptance can verify the real process.

Cleaning arbitrary configured directories would add risk; only the project-generated dist is a supported target. Keeping separate build/serve lists would recreate the drift. Merely adding a .env denylist would leave all other stale files publishable. A new build abstraction is unnecessary: generation stays in the current build script.

## Evidence

An independent test asserts all five distribution paths, seeds obsolete/private files, builds twice and compares every output byte, verifies source HTML/CSS identity, license inclusion and offline inlining/CSP hashes. It starts the actual HTTP server on an ephemeral port and checks four public paths, root alias, bytes, MIME/security/cache headers and private/unlisted 404s. All 15 Node tests pass. Existing served/offline business and state suites remain in CI.
