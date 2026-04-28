import type { Request, Response } from "express";
import { customerService } from "@/services/customer.service";
import { asyncHandler, buildMeta, created, noContent, ok, parsePagination } from "@/utils/http";
import { createCustomerDto, createDeviceDto, updateCustomerDto } from "@/dto/customer.dto";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const p = parsePagination(req);
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  const type = typeof req.query.type === "string" ? req.query.type : undefined;
  const [data, total] = await customerService.list({ ...p, search, type });
  return ok(res, data, undefined, buildMeta(total, p.page, p.limit));
});

export const detail = asyncHandler(async (req: Request, res: Response) => {
  return ok(res, await customerService.detail(req.params.id));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = createCustomerDto.parse(req.body);
  return created(res, await customerService.create(body));
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = updateCustomerDto.parse(req.body);
  return ok(res, await customerService.update(req.params.id, body));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await customerService.remove(req.params.id);
  return noContent(res);
});

export const listDevices = asyncHandler(async (req: Request, res: Response) => {
  return ok(res, await customerService.listDevices(req.params.id));
});

export const addDevice = asyncHandler(async (req: Request, res: Response) => {
  const body = createDeviceDto.parse(req.body);
  return created(res, await customerService.addDevice(req.params.id, body));
});

export const updateDevice = asyncHandler(async (req: Request, res: Response) => {
  return ok(res, await customerService.updateDevice(req.params.deviceId, req.body));
});

export const deleteDevice = asyncHandler(async (req: Request, res: Response) => {
  await customerService.deleteDevice(req.params.deviceId);
  return noContent(res);
});
