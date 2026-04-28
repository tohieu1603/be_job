import { Router } from "express";
import * as ctrl from "@/controllers/auth.controller";
import { authenticate } from "@/middleware/auth.middleware";
import { authLimiter } from "@/middleware/rate-limit.middleware";

const router = Router();

router.post("/login", authLimiter, ctrl.login);
router.post("/register", authLimiter, ctrl.register);
router.post("/refresh", authLimiter, ctrl.refresh);
router.get("/me", authenticate, ctrl.me);

export default router;
