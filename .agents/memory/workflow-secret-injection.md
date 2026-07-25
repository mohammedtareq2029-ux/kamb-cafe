---
name: Workflow secret injection
description: Replit artifact workflow behavior when a configured secret is missing from the running process.
---

A secret can exist in the project’s secret store while still being absent from a managed artifact workflow’s `process.env`. Loading dotenv cannot solve that unless a `.env` file is actually present.

**Why:** The API process had `SESSION_SECRET` but not `KAMB_ADMIN_KEY`; the secret store reported both names as present, and the API still logged the admin key as missing after an ESM-safe dotenv restart.

**How to apply:** Keep server startup diagnostics non-secret, verify the live process after workflow restart, and fix the workflow/environment attachment rather than writing secret values or references into source or artifact metadata.