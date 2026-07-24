---
name: Workspace build defaults
description: Build and workflow compatibility rule for Vite artifacts.
---

Vite artifact configs should use safe defaults for `PORT` and `BASE_PATH` when invoked by a standalone build, while managed workflows continue to provide their configured values.

**Why:** The root workspace build does not inject workflow environment variables, so strict startup-only validation makes a valid project fail before compilation.

**How to apply:** Preserve workflow-provided environment values when present, and use artifact-appropriate fallback values only for local or CI-style build commands.