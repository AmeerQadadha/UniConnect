import "dotenv/config";

import { config } from "./src/config/env.js";
import { app } from "./src/app.js";
import { ensureAdminFromEnv } from "./src/services/adminBootstrapService.js";

async function start() {
  await ensureAdminFromEnv();
  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`UniConnect API listening on http://localhost:${config.port}`);
    // eslint-disable-next-line no-console
    console.log(`Swagger UI: http://localhost:${config.port}/api-docs`);
  });
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start server:", err);
  process.exit(1);
});
