import { z } from "zod";
import { CustomerType } from "@/entities";

const base = {
  type: z.nativeEnum(CustomerType).optional(),
  name: z.string().min(1).max(200),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional(),
  address: z.string().min(1).max(500),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  taxCode: z.string().max(50).optional(),
  notes: z.string().max(2000).optional(),
};

export const createCustomerDto = z.object(base);
export const updateCustomerDto = z.object(base).partial();
export type CreateCustomerDto = z.infer<typeof createCustomerDto>;
export type UpdateCustomerDto = z.infer<typeof updateCustomerDto>;

export const createDeviceDto = z.object({
  name: z.string().min(1).max(200),
  brand: z.string().max(100).optional(),
  model: z.string().max(100).optional(),
  room: z.string().max(100).optional(),
  capacityBtu: z.coerce.number().int().positive().optional(),
  installDate: z.string().optional(),
  warrantyUntil: z.string().optional(),
});
export type CreateDeviceDto = z.infer<typeof createDeviceDto>;
