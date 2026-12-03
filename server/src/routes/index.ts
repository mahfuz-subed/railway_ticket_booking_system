import { Router } from "express";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { trainRouter } from "../modules/train/train.route.ts";
import { paymentRouter } from "../modules/payments/payments.route.ts";

const router = Router();

router.use("/train", trainRouter);
router.use("/availability", availabilityRouter);
router.use("/payments", paymentRouter);

export default router;
