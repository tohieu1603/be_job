import "reflect-metadata";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import pinoHttp from "pino-http";
import { randomUUID } from "crypto";
import { env } from "@/config/env";
import { initDataSource } from "@/config/data-source";
import { logger } from "@/utils/logger";
import { apiRouter } from "@/routes";
import { errorMiddleware, notFoundMiddleware } from "@/middleware/error.middleware";

async function bootstrap(): Promise<void> {
  await initDataSource();

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGINS === "*" ? true : env.CORS_ORIGINS.split(",").map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  // Assign a request id and attach per-request child logger.
  app.use((req, _res, next) => {
    (req as express.Request & { id: string }).id =
      (req.headers["x-request-id"] as string) || randomUUID();
    next();
  });
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request & { id: string }).id,
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
      serializers: {
        req: (req) => ({ method: req.method, url: req.url, id: req.id }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    }),
  );

  app.use("/api", apiRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT}`);
  });

  // Graceful shutdown so in-flight requests finish before the process exits.
  const shutdown = (signal: string) => {
    logger.warn(`Received ${signal}, shutting down…`);
    server.close(() => {
      logger.info("HTTP server closed");
      process.exit(0);
    });
    setTimeout(() => {
      logger.error("Forcing shutdown after 10s");
      process.exit(1);
    }, 10_000).unref();
  };
  ["SIGTERM", "SIGINT"].forEach((sig) => process.on(sig, () => shutdown(sig)));
}

bootstrap().catch((err) => {
  logger.fatal({ err }, "Bootstrap failed");
  process.exit(1);
});
