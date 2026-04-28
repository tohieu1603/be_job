import { z } from "zod";
import { JobPriority, JobStatus, JobType } from "@/entities";

export const createJobDto = z.object({
  title: z.string().min(1).max(300),
  type: z.nativeEnum(JobType),
  customerId: z.string().uuid(),
  deviceId: z.string().uuid().optional(),
  technicianId: z.string().uuid().optional(),
  scheduledAt: z.coerce.date().optional(),
  priority: z.nativeEnum(JobPriority).optional(),
  amount: z.coerce.number().min(0).optional(),
  notes: z.string().max(2000).optional(),
});
export type CreateJobDto = z.infer<typeof createJobDto>;

export const changeStatusDto = z.object({
  status: z.nativeEnum(JobStatus),
  reason: z.string().max(500).optional(),
});
export type ChangeStatusDto = z.infer<typeof changeStatusDto>;

export const assignJobDto = z.object({
  technicianId: z.string().uuid(),
});
export type AssignJobDto = z.infer<typeof assignJobDto>;

export const addNoteDto = z.object({
  note: z.string().min(1).max(2000),
});
export type AddNoteDto = z.infer<typeof addNoteDto>;

export const updateJobDto = z.object({
  title: z.string().min(1).max(300).optional(),
  type: z.nativeEnum(JobType).optional(),
  priority: z.nativeEnum(JobPriority).optional(),
  scheduledAt: z.coerce.date().nullable().optional(),
  amount: z.coerce.number().min(0).optional(),
  notes: z.string().max(2000).nullable().optional(),
});
export type UpdateJobDto = z.infer<typeof updateJobDto>;

export const jobListQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  status: z.nativeEnum(JobStatus).optional(),
  technicianId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  search: z.string().optional(),
});
export type JobListQuery = z.infer<typeof jobListQuery>;
