import pino from "pino";
import { env, isProd } from "@/config/env";

// One logger instance shared across the app. In dev → pretty; in prod → JSON.
export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: "coolops-be" },
  transport: isProd
    ? undefined
    : {
        target: "pino-pretty",
        options: { colorize: true, translateTime: "SYS:HH:MM:ss.l", singleLine: false },
      },
  redact: { paths: ["req.headers.authorization", "*.password", "*.passwordHash"], remove: true },
});
