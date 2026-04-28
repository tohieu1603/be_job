import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";

type Source = "body" | "query" | "params";

// Lightweight zod wrapper. Use like: `router.post("/x", validate(schema), handler)`.
// The parsed & coerced value replaces req[source] so handlers get strong types.
export function validate<T>(schema: ZodSchema<T>, source: Source = "body") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req[source]);
    (req as unknown as Record<Source, unknown>)[source] = parsed;
    next();
  };
}
