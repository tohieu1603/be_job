import { Router } from "express";
import * as ctrl from "@/controllers/inventory.controller";
import { authenticate, requireRole } from "@/middleware/auth.middleware";
import { UserRole } from "@/entities";

const router = Router();

router.use(authenticate);

router.get("/", ctrl.list);
router.get("/:id", ctrl.detail);

const canWrite = requireRole(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.OWNER);
router.post("/", canWrite, ctrl.create);
router.patch("/:id", canWrite, ctrl.update);
router.delete("/:id", requireRole(UserRole.ADMIN, UserRole.OWNER), ctrl.remove);
router.post("/:id/move", canWrite, ctrl.move);

export default router;
