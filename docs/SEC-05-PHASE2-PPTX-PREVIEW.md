# SEC-05 Phase 2 — Secure PowerPoint preview (planned)

Phase 1 removes Google Docs Viewer and blocks unsafe stream delivery for view-only / preview-only PowerPoint access. Phase 2 adds first-party preview.

## Architecture

1. **Dedicated document preview worker** (separate from video transcode queue).
2. **LibreOffice headless** (or maintained equivalent) converts `PPT/PPTX` → **PDF**.
3. Worker reads source object from **R2/B2** using object keys from transfer metadata (never client-only extensions).
4. Writes **private preview artifact** under a scoped prefix, e.g. `sbc-v2/previews/{transferShortId}/{fileKeyHash}/preview.pdf`.
5. **Mongo job record**: status, errors, source key version, artifact key, timestamps.
6. Frontend reuses **PdfViewer / SecurePdfViewer** against a preview-only stream route (`enforceTransferAccess` preview scope).

## Security

- Worker **network isolation** (no outbound HTTP; no user-supplied URLs).
- **Resource limits**: max input size, conversion timeout, concurrent jobs per node.
- **Sandbox** conversion user, temp directory cleanup on success/failure.
- **Malicious documents**: macro stripping policy, reject external OLE where possible, scan timeouts.
- Artifacts **non-public**; served only through transfer access middleware.
- **Delete artifacts** when transfer expires, is destroyed, or source file is removed.

## Operations

- Queue back-pressure, dead-letter handling, metrics on failure rate and duration.
- Cache keyed by `(transfer accessVersion, object etag)` to avoid redundant conversion.
- Optional lazy conversion on first preview open vs background after upload.

## Not in Phase 2 scope

- Animations fidelity, embedded video in slides, live collaboration.