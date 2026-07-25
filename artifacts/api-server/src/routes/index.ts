import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storyRouter from "./story";
import authRouter from "./auth";
import galleryRouter from "./gallery";
import subscribeRouter from "./subscribe";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/story", storyRouter);
router.use("/auth", authRouter);
router.use("/gallery", galleryRouter);
router.use("/subscribe", subscribeRouter);

export default router;
