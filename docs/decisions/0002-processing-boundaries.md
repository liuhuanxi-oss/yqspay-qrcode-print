# ADR 0002: Image, poster and document processing boundaries

Options: keep all processing in render.js; move only imports through thin forwarding modules; or move full cohesive implementations and migrate the actual app callers. Choose the last.

qr-image.js owns scanning, multiple-code rejection and verified QR reconstruction. render.js owns poster layout/composition, using the image module. document.js owns PDF embedding and PNG byte export. core remains pure specification/validation/geometry and its existing pure PNG metadata API. App owns DOM/session lifecycle and calls each capability directly.

The original render.js named exports are an existing source-module contract and are retained as identity-preserving re-exports. The old algorithm bodies are deleted, not wrapped or copied. App's prior qrCanvas named export remains a direct reference. These compatibility names have one implementation and a test protects their identity.

Deletion test: removing the image or document module would spread decoder/PDF-library details back into poster/UI. Neither module merely forwards a call: each encloses a complete algorithm and platform boundary. No runtime framework is introduced.

Acorn is development-only. AST ownership and allowed imports are the canonical architecture policy; negative fixtures verify rejection and an actual-project check runs under npm test/CI. This is architecture lint, not a security sandbox. Full browser/PNG/PDF and offline tests remain the behavioral acceptance.

Independent review follow-up: explicit domain platform exclusions now include browser image/file/canvas globals such as createImageBitmap, Image, FileReader and OffscreenCanvas. Negative fixtures prevent recognition/canvas work drifting back into core. This is an enforceable development policy, not an exhaustive security sandbox.
