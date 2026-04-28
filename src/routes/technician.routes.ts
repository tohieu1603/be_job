import { Router } from "express";
import * as ctrl from "@/controllers/technician.controller";
import { authenticate, requireRole } from "@/middleware/auth.middleware";
import { UserRole } from "@/entities";

const router = Router();

router.use(authenticate);

router.get("/", ctrl.list);
router.get("/active", ctrl.active);
router.get("/:id", ctrl.detail);

router.post("/", requireRole(UserRole.ADMIN, UserRole.OWNER, UserRole.DISPATCHER), ctrl.create);
router.patch("/:id/location", ctrl.updateLocation); // technicians update their own location
router.patch("/:id/status", ctrl.updateStatus);
router.patch("/:id", requireRole(UserRole.ADMIN, UserRole.OWNER, UserRole.DISPATCHER), ctrl.update);
router.delete("/:id", requireRole(UserRole.ADMIN, UserRole.OWNER), ctrl.remove);

export default router;
