import { Router } from "express";
import authRoutes from "./auth.routes";
import customerRoutes from "./customer.routes";
import technicianRoutes from "./technician.routes";
import jobRoutes from "./job.routes";
import inventoryRoutes from "./inventory.routes";
import notificationRoutes from "./notification.routes";
import { apiLimiter } from "@/middleware/rate-limit.middleware";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) =>
  res.json({ success: true, data: { status: "ok", timestamp: new Date().toISOString() } }),
);

// Generic limiter in front of everything — auth routes have a stricter one
// layered inside.
apiRouter.use(apiLimiter);
apiRouter.use("/auth", authRoutes);
apiRouter.use("/customers", customerRoutes);
apiRouter.use("/technicians", technicianRoutes);
apiRouter.use("/jobs", jobRoutes);
apiRouter.use("/parts", inventoryRoutes);
apiRouter.use("/notifications", notificationRoutes);
