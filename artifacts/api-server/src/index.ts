import "dotenv/config";

import app from "./app";
import { logger } from "./lib/logger";

// ── Required env vars — fail fast so misconfiguration is obvious ─────────────
// KAMB_ADMIN_KEY is checked lazily per-request in admin routes so the server
// can still start even if the secret hasn't propagated yet.
const REQUIRED_VARS = ["PORT", "SESSION_SECRET"] as const;
const missing = REQUIRED_VARS.filter((k) => !process.env[k]);
if (missing.length > 0) {
  process.stderr.write(
    `[FATAL] Missing required environment variables: ${missing.join(", ")}\n` +
      `Set them in Replit Secrets before starting the server.\n`,
  );
  process.exit(1);
}
const adminKey = process.env["KAMB_ADMIN_KEY"]?.trim();
if (!adminKey) {
  process.stderr.write(
    `[WARN] KAMB_ADMIN_KEY is not set after loading environment variables — admin login will return 500 until it is configured.\n`,
  );
} else {
  process.stderr.write("[INFO] KAMB_ADMIN_KEY is configured for admin login.\n");
}

const rawPort = process.env["PORT"];

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});
