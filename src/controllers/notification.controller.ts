import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import { notificationService } from "@/services/notification.service";
import { asyncHandler, noContent, ok } from "@/utils/http";
import { UnauthorizedError } from "@/utils/errors";
import { NotificationKind } from "@/entities";
import type { TokenPayload } from "@/services/auth.service";

export const list = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new UnauthorizedError();
  const kindRaw = String(req.query.kind ?? "");
  const kind = (Object.values(NotificationKind) as string[]).includes(kindRaw)
    ? (kindRaw as NotificationKind)
    : undefined;
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const unreadOnly = req.query.unread === "1" || req.query.unread === "true";
  const out = await notificationService.listForUser(req.user.sub, { limit, kind, unreadOnly });
  return ok(res, out);
});

export const markAllRead = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new UnauthorizedError();
  await notificationService.markAllRead(req.user.sub);
  return noContent(res);
});

export const markOneRead = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new UnauthorizedError();
  const ok = await notificationService.markOneRead(req.user.sub, req.params.id);
  if (!ok) {
    // Either not yours, doesn't exist, or already read. Returning 204 either
    // way keeps the call idempotent — UI doesn't need to distinguish.
    return noContent(res);
  }
  return noContent(res);
});

// SSE stream. Browsers' EventSource can't set Authorization headers, so we
// accept the access token as a query param ("?token=...") for this endpoint
// only. The token still goes through full JWT verification — same secret,
// same expiry. Trade-off: the token sits in server access logs; mitigated by
// pino redaction (see logger.ts) and short-lived (15m) access tokens.
export const stream = asyncHandler(async (req: Request, res: Response) => {
  // Two ways in: Bearer header (server-to-server proxy from Next), or
  // ?token=... query (browser EventSource — can't set headers).
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ")
    ? header.slice("Bearer ".length)
    : String(req.query.token ?? "");
  if (!token) throw new UnauthorizedError("Missing token");

  let user: TokenPayload;
  try {
    user = jwt.verify(token, env.JWT_ACCESS_SECRET) as TokenPayload;
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }

  res.status(200).set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    // Disable proxy buffering (nginx, etc.) — events must flush immediately.
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  // Tell the client to reconnect 5s after a drop.
  res.write("retry: 5000\n\n");

  const teardown = notificationService.subscribe(user.sub, res);

  // Keepalive ping every 25s — many proxies/load balancers idle-close
  // connections at 30-60s of silence.
  const ping = setInterval(() => {
    try {
      res.write(": keepalive\n\n");
    } catch {
      // ignore — close handler will clean up
    }
  }, 25_000);

  req.on("close", () => {
    clearInterval(ping);
    teardown();
    res.end();
  });
});
