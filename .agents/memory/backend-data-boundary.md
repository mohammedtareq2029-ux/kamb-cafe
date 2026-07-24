---
name: Backend data boundary
description: Durable security and schema boundary for the KAMB Cafe workspace.
---

All database access, secrets, Drizzle instances, and mutable business operations belong in the Express API server. Browser code may only call API endpoints and use API response types/hooks.

**Why:** The project has both a browser artifact and a shared API artifact; keeping the database package server-only prevents accidental bundling of credentials or database connections into the client.

**How to apply:** Import database access from `@workspace/db` only in `artifacts/api-server`; keep frontend generated clients limited to OpenAPI-derived API code.