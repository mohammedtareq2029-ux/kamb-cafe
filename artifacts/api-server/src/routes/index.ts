import { Router } from "express";
import menuRouter from "./menu";
import ordersRouter from "./orders";
import settingsRouter from "./settings";
import healthRouter from "./health";
import adminRouter from "./admin";
import authRouter from "./auth";

const router = Router();

router.use(menuRouter);
router.use(ordersRouter);
router.use(settingsRouter);
router.use(healthRouter);
router.use("/admin", adminRouter);
router.use("/auth", authRouter);

export default router;
