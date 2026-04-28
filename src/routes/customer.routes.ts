import { Router } from "express";
import * as ctrl from "@/controllers/customer.controller";
import { authenticate, requireRole } from "@/middleware/auth.middleware";
import { UserRole } from "@/entities";

const router = Router();

router.use(authenticate);

router.get("/", ctrl.list);
router.get("/:id", ctrl.detail);
router.get("/:id/devices", ctrl.listDevices);

// Write ops: dispatcher, cskh, admin, owner
const canWrite = requireRole(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.CSKH, UserRole.OWNER);

router.post("/", canWrite, ctrl.create);
router.patch("/:id", canWrite, ctrl.update);
router.delete("/:id", requireRole(UserRole.ADMIN, UserRole.OWNER), ctrl.remove);
router.post("/:id/devices", canWrite, ctrl.addDevice);
router.patch("/:customerId/devices/:deviceId", canWrite, ctrl.updateDevice);
router.delete("/:customerId/devices/:deviceId", canWrite, ctrl.deleteDevice);

export default router;
