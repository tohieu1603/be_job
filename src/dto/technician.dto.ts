import { z } from "zod";
import { TechStatus } from "@/entities";

export const createTechnicianDto = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
  name: z.string().min(1).max(120),
  phone: z.string().max(20).optional(),
  skill: z.string().max(200).optional(),
});
export type CreateTechnicianDto = z.infer<typeof createTechnicianDto>;

export const updateLocationDto = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});
export type UpdateLocationDto = z.infer<typeof updateLocationDto>;

export const updateTechStatusDto = z.object({
  status: z.nativeEnum(TechStatus),
});
export type UpdateTechStatusDto = z.infer<typeof updateTechStatusDto>;

export const updateTechnicianDto = z.object({
  name: z.string().min(1).max(120).optional(),
  phone: z.string().max(20).optional(),
  skill: z.string().max(200).optional(),
});
export type UpdateTechnicianDto = z.infer<typeof updateTechnicianDto>;
