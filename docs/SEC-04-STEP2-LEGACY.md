# SEC-04 Step 2 — Remaining legacy clients (Step 3)

The **web frontend** no longer sends transfer passwords in URL query parameters.

**Backend** still accepts legacy `?password=` and POST body passwords for:

- Desktop app builds not yet migrated
- Mobile clients
- Third-party integrations using older download helpers

**Step 3** should remove backend legacy query support after those clients ship credentialed access + verify-password flow.