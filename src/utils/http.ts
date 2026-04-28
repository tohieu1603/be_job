import type { Request, Response, NextFunction } from "express";

// Standard response shape used everywhere.
export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
  message?: string;
}

export function ok<T>(res: Response, data: T, message?: string, meta?: ApiMeta): Response {
  const body: ApiResponse<T> = { success: true, data, ...(message && { message }), ...(meta && { meta }) };
  return res.status(200).json(body);
}

export function created<T>(res: Response, data: T, message = "Created"): Response {
  return res.status(201).json({ success: true, data, message });
}

export function noContent(res: Response): Response {
  return res.status(204).send();
}

// Pagination helper — clamps page/limit to sane bounds.
export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(req: Request, defaults = { page: 1, limit: 20, max: 100 }): PaginationParams {
  const page = Math.max(1, Number(req.query.page) || defaults.page);
  const limit = Math.min(defaults.max, Math.max(1, Number(req.query.limit) || defaults.limit));
  return { page, limit, skip: (page - 1) * limit };
}

export function buildMeta(total: number, page: number, limit: number): ApiMeta {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

// Wraps an async handler so thrown errors flow to the error middleware
// without every controller having to try/catch.
export type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;
export function asyncHandler(fn: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
