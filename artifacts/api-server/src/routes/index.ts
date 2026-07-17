import { Router, type IRouter } from "express";
import healthRouter   from "./health";
import authRouter     from "./auth";
import ordersRouter   from "./orders";
import adminRouter    from "./admin";
import settingsRouter from "./settings";
import menuRouter     from "./menu";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth",     authRouter);
router.use("/orders",   ordersRouter);
router.use("/admin",    adminRouter);
router.use("/settings", settingsRouter);
router.use("/menu",     menuRouter);

export default router;
