import { Router } from "express";
import * as ctrl from "@/controllers/notification.controller";
import { authenticate } from "@/middleware/auth.middleware";

const router = Router();

// SSE stream — uses ?token=... auth (browsers can't set Authorization
// headers on EventSource), so it sits OUTSIDE the authenticate middleware
// gate and verifies the token itself.
router.get("/stream", ctrl.stream);

router.use(authenticate);
router.get("/", ctrl.list);
router.post("/mark-read", ctrl.markAllRead);
router.post("/:id/read", ctrl.markOneRead);
export default router;
