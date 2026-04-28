import { z } from "zod";
import { UserRole } from "@/entities";

export const loginDto = z.object({
  email: z.string().email().transform((s) => s.toLowerCase()),
  password: z.string().min(1),
});
export type LoginDto = z.infer<typeof loginDto>;

export const registerDto = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
  name: z.string().min(1).max(120),
  role: z.nativeEnum(UserRole).optional(),
});
export type RegisterDto = z.infer<typeof registerDto>;

export const refreshDto = z.object({
  refreshToken: z.string().min(10),
});
export type RefreshDto = z.infer<typeof refreshDto>;
