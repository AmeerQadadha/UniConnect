import swaggerJSDoc from "swagger-jsdoc";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "UniConnect API",
      version: "1.0.0",
      description:
        "**v1 (no JWT on routes):** set header **X-User-Id** to a `users.id` UUID to act as that user. Register/login still return a token for future v2. Public GETs (health, list/browse internships) do not need the header.",
    },
    security: [],
    servers: [{ url: "/", description: "Server root" }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Reserved for v2. Not used on v1 API routes.",
        },
      },
      parameters: {
        XUserId: {
          name: "X-User-Id",
          in: "header",
          required: true,
          description: "UUID of the row in `users` (no password). Implies the caller's role: student, company, etc.",
          schema: { type: "string", format: "uuid" },
        },
      },
    },
  },
  apis: [path.join(__dirname, "swagger.routes.js")],
};

export const swaggerSpec = swaggerJSDoc(options);
