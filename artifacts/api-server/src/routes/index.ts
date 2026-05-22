import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import productsRouter from "./products";
import customersRouter from "./customers";
import invoicesRouter from "./invoices";
import usersRouter from "./users";
import analyticsRouter from "./analytics";
import storeRouter from "./store";
import ordersRouter from "./orders";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(storeRouter);
router.use(ordersRouter);
router.use(productsRouter);
router.use(customersRouter);
router.use(invoicesRouter);
router.use(usersRouter);
router.use(analyticsRouter);

export default router;
