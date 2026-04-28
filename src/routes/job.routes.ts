import { Router } from "express";
import * as ctrl from "@/controllers/job.controller";
import { authenticate, requireRole } from "@/middleware/auth.middleware";
import { UserRole } from "@/entities";

const router = Router();

router.use(authenticate);

router.get("/stats/today", ctrl.todayStats);
router.get("/by-day", ctrl.byDay);
router.get("/", ctrl.list);
router.get("/:id", ctrl.detail);
router.get("/:id/events", ctrl.events);

// Who can write? dispatcher/cskh create; dispatcher/tech change status.
router.post(
  "/",
  requireRole(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.CSKH, UserRole.OWNER),
  ctrl.create,
);
router.post("/:id/assign", requireRole(UserRole.ADMIN, UserRole.DISPATCHER), ctrl.assign);
router.post(
  "/:id/status",
  requireRole(
    UserRole.ADMIN,
    UserRole.DISPATCHER,
    UserRole.TECHNICIAN,
    UserRole.OWNER,
  ),
  ctrl.changeStatus,
);
router.post(
  "/:id/notes",
  requireRole(
    UserRole.ADMIN,
    UserRole.DISPATCHER,
    UserRole.TECHNICIAN,
    UserRole.CSKH,
    UserRole.OWNER,
  ),
  ctrl.addNote,
);

router.patch(
  "/:id",
  requireRole(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.OWNER),
  ctrl.update,
);
router.delete("/:id", requireRole(UserRole.ADMIN, UserRole.OWNER), ctrl.remove);

export default router;
