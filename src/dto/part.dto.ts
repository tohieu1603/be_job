import { z } from "zod";
import { StockMoveType } from "@/entities";

export const createPartDto = z.object({
  sku: z.string().max(50).optional(),
  name: z.string().min(1).max(200),
  unit: z.string().max(30).optional(),
  stockQty: z.coerce.number().int().min(0).optional(),
  minStock: z.coerce.number().int().min(0).optional(),
  unitPrice: z.coerce.number().min(0).optional(),
});
export type CreatePartDto = z.infer<typeof createPartDto>;

export const updatePartDto = createPartDto.partial().extend({
  isActive: z.boolean().optional(),
});
export type UpdatePartDto = z.infer<typeof updatePartDto>;

export const stockMoveDto = z.object({
  type: z.nativeEnum(StockMoveType),
  qty: z.coerce.number().int().positive(),
  jobId: z.string().uuid().optional(),
  reason: z.string().max(200).optional(),
});
export type StockMoveDto = z.infer<typeof stockMoveDto>;
