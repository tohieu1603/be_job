import type { Request, Response } from "express";
import { jobService } from "@/services/job.service";
import { jobEventRepository } from "@/repositories/job-event.repository";
import {
  addNoteDto,
  assignJobDto,
  changeStatusDto,
  createJobDto,
  jobListQuery,
  updateJobDto,
} from "@/dto/job.dto";
import { asyncHandler, buildMeta, created, noContent, ok, parsePagination } from "@/utils/http";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const q = jobListQuery.parse(req.query);
  const p = parsePagination(req);
  const [data, total] = await jobService.list({ ...p, ...q });
  return ok(res, data, undefined, buildMeta(total, p.page, p.limit));
});

export const detail = asyncHandler(async (req: Request, res: Response) => {
  return ok(res, await jobService.detail(req.params.id));
});

export const byDay = asyncHandler(async (req: Request, res: Response) => {
  const day = req.query.date ? new Date(String(req.query.date)) : new Date();
  return ok(res, await jobService.byDay(day));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = createJobDto.parse(req.body);
  const job = await jobService.create(body, req.user?.sub);
  return created(res, job);
});

export const changeStatus = asyncHandler(async (req: Request, res: Response) => {
  const body = changeStatusDto.parse(req.body);
  return ok(res, await jobService.changeStatus(req.params.id, body.status, req.user?.sub, body.reason));
});

export const assign = asyncHandler(async (req: Request, res: Response) => {
  const body = assignJobDto.parse(req.body);
  return ok(res, await jobService.assign(req.params.id, body.technicianId, req.user?.sub));
});

export const addNote = asyncHandler(async (req: Request, res: Response) => {
  const body = addNoteDto.parse(req.body);
  return created(res, await jobService.addNote(req.params.id, body.note, req.user?.sub));
});

export const events = asyncHandler(async (req: Request, res: Response) => {
  return ok(res, await jobEventRepository.findByJob(req.params.id));
});

export const todayStats = asyncHandler(async (_req: Request, res: Response) => {
  return ok(res, await jobService.todayStats());
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = updateJobDto.parse(req.body);
  return ok(res, await jobService.updateJob(req.params.id, body, req.user?.sub));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await jobService.remove(req.params.id);
  return noContent(res);
});
