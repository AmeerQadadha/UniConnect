import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { config } from "./config/env.js";
import { swaggerSpec } from "./docs/swagger.js";
import { getHealth, getHealthDb } from "./controllers/healthController.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { v1Router } from "./routes/v1/index.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigin === "*" ? true : config.corsOrigin.split(",").map((s) => s.trim()),
  })
);
app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));
app.use(express.json({ limit: "5mb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "UniConnect API",
    docs: "/api-docs",
    health: "/health",
    healthDb: "/health/db",
    api: "/api/v1",
  });
});

app.get("/health", getHealth);
app.get("/health/db", getHealthDb);
app.use("/api/v1", v1Router);

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, { explorer: true, customSiteTitle: "UniConnect API" })
);

app.get("/api-docs.json", (_req, res) => {
  res.json(swaggerSpec);
});

app.use((_req, res) => {
  res.status(404).json({ code: "NOT_FOUND", message: "Not found" });
});

app.use(errorHandler);

export { app };
