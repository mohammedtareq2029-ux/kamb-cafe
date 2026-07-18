import app from "./app";
import { logger } from "./lib/logger";

// ── Required secrets — fail fast so misconfiguration is obvious ──────────────
const REQUIRED_SECRETS = ["PORT", "SESSION_SECRET", "KAMB_ADMIN_KEY"] as const;
const missing = REQUIRED_SECRETS.filter((k) => !process.env[k]);
if (missing.length > 0) {
  // Use process.stderr directly — logger may not be fully initialised yet
  process.stderr.write(
    `[FATAL] Missing required environment variables: ${missing.join(", ")}\n` +
      `Set them in Replit Secrets before starting the server.\n`,
  );
  process.exit(1);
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
