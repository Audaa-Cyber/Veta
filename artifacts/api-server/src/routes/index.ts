import { Router, type IRouter } from "express";
import healthRouter from "./health";
import researchReportsRouter from "./research-reports";
import marketDataRouter from "./market-data";
import researchGenerateRouter from "./research-generate";

const router: IRouter = Router();

router.use(healthRouter);
router.use(researchReportsRouter);
router.use(marketDataRouter);
router.use(researchGenerateRouter);

export default router;
