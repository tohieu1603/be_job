import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import { ForbiddenError, UnauthorizedError } from "@/utils/errors";
import type { TokenPayload } from "@/services/auth.service";
import { UserRole } from "@/entities";

// Augment Request to carry the authenticated user across handlers.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new UnauthorizedError("Missing bearer token");

  try {
    req.user = jwt.verify(header.slice("Bearer ".length), env.JWT_ACCESS_SECRET) as TokenPayload;
    next();
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }
}

// RBAC gate — checks against the role claim baked into the access token.
export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) throw new UnauthorizedError();
    if (!roles.includes(req.user.role)) throw new ForbiddenError(`Requires one of: ${roles.join(", ")}`);
    next();
  };
}

// Soft auth — attaches req.user if a valid token is present, but does NOT
// fail if the header is missing. Useful for endpoints that are public but
// want to attribute events when the caller is logged in.
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next();
  try {
    req.user = jwt.verify(header.slice("Bearer ".length), env.JWT_ACCESS_SECRET) as TokenPayload;
  } catch {
    // ignore invalid token on optional auth
  }
  next();
}
