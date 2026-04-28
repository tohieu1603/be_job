import rateLimit from "express-rate-limit";
import { env } from "@/config/env";

// Generic API rate limit — applied after auth so rate counts go per-IP for
// anonymous and per-token for authenticated traffic.
export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.sub ?? (req.ip ?? "anonymous"),
  message: { success: false, code: "RATE_LIMITED", message: "Too many requests, slow down" },
});

// Tighter limit on /auth/* to mitigate credential-stuffing & spam.
export const authLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, code: "RATE_LIMITED", message: "Too many auth attempts" },
});
