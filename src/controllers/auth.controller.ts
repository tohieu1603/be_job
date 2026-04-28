import type { Request, Response } from "express";
import { authService } from "@/services/auth.service";
import { asyncHandler, ok, created } from "@/utils/http";
import { loginDto, registerDto, refreshDto } from "@/dto/auth.dto";

export const login = asyncHandler(async (req: Request, res: Response) => {
  const body = loginDto.parse(req.body);
  const result = await authService.login(body.email, body.password);
  return ok(res, result, "Login successful");
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const body = registerDto.parse(req.body);
  const result = await authService.register(body);
  return created(res, result, "Registered");
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const body = refreshDto.parse(req.body);
  return ok(res, authService.refresh(body.refreshToken));
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getMe(req.user!.sub);
  return ok(res, user);
});
