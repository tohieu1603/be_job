import type { Request, Response } from "express";
import { technicianService } from "@/services/technician.service";
import { asyncHandler, buildMeta, created, ok, parsePagination } from "@/utils/http";
import {
  createTechnicianDto,
  updateLocationDto,
  updateTechStatusDto,
  updateTechnicianDto,
} from "@/dto/technician.dto";
import { noContent } from "@/utils/http";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const p = parsePagination(req);
  const [data, total] = await technicianService.list(p);
  return ok(res, data, undefined, buildMeta(total, p.page, p.limit));
});

export const active = asyncHandler(async (_req: Request, res: Response) => {
  return ok(res, await technicianService.listActive());
});

export const detail = asyncHandler(async (req: Request, res: Response) => {
  return ok(res, await technicianService.detail(req.params.id));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = createTechnicianDto.parse(req.body);
  return created(res, await technicianService.create(body));
});

export const updateLocation = asyncHandler(async (req: Request, res: Response) => {
  const body = updateLocationDto.parse(req.body);
  await technicianService.updateLocation(req.params.id, body.lat, body.lng);
  return ok(res, { ok: true });
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const body = updateTechStatusDto.parse(req.body);
  return ok(res, await technicianService.updateStatus(req.params.id, body.status));
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = updateTechnicianDto.parse(req.body);
  return ok(res, await technicianService.update(req.params.id, body));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await technicianService.remove(req.params.id);
  return noContent(res);
});
