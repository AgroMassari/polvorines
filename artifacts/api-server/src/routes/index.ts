import { Router, type IRouter } from "express";
import healthRouter from "./health";
import magazinesRouter from "./magazines";
import materialsRouter from "./materials";
import movementsRouter from "./movements";
import transportsRouter from "./transports";
import alertsRouter from "./alerts";
import dashboardRouter from "./dashboard";
import authRouter from "./auth";
import usersRouter from "./users";
import reportsRouter from "./reports";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

// Public routes
router.use(healthRouter);

// Protected routes
router.use(requireAuth());

router.use(authRouter);
router.use(usersRouter);
router.use(reportsRouter);
router.use(magazinesRouter);
router.use(materialsRouter);
router.use(movementsRouter);
router.use(transportsRouter);
router.use(alertsRouter);
router.use(dashboardRouter);

export default router;
