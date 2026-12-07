import Fastify from "fastify";
import cors from "@fastify/cors";

import { config } from "./config.js";
import { registerRoutes } from "./routes.js";

const app = Fastify({
  logger: true,
});

await app.register(cors, {
  origin:
    config.corsOrigin === "*"
      ? true
      : config.corsOrigin.split(",").map((origin) => origin.trim()),
});

await registerRoutes(app);

try {
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
