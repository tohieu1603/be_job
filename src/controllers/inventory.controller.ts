import type { Request, Response } from "express";
import { inventoryService } from "@/services/inventory.service";
import { asyncHandler, buildMeta, created, noContent, ok, parsePagination } from "@/utils/http";
import { createPartDto, stockMoveDto, updatePartDto } from "@/dto/part.dto";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const p = parsePagination(req);
  const lowStock = req.query.lowStock === "true";
  const [data, total] = await inventoryService.list(p, lowStock);
  return ok(res, data, undefined, buildMeta(total, p.page, p.limit));
});

export const detail = asyncHandler(async (req: Request, res: Response) => {
  return ok(res, await inventoryService.detail(req.params.id));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = createPartDto.parse(req.body);
  return created(res, await inventoryService.create(body));
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = updatePartDto.parse(req.body);
  return ok(res, await inventoryService.update(req.params.id, body));
});

export const move = asyncHandler(async (req: Request, res: Response) => {
  const body = stockMoveDto.parse(req.body);
  return ok(res, await inventoryService.move({ partId: req.params.id, ...body }));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await inventoryService.remove(req.params.id);
  return noContent(res);
});
