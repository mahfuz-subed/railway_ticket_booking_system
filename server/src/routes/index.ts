import { Router } from "express";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { trainRouter } from "../modules/train/train.route.ts";
import { paymentRouter } from "../modules/payments/payments.route.ts";
import { adminRouter } from "../modules/admin/admin.routes.ts";
import { bookingRouter } from "../modules/booking/booking.route.ts";
import { chatRouter } from "../modules/chat/chat.route.ts";

const router = Router();

router.use("/trains", trainRouter);
router.use("/availability", availabilityRouter);
router.use("/payments", paymentRouter);
router.use("/bookings", bookingRouter);
router.use("/admin/users", adminRouter);
router.use("/chats", chatRouter);
export default router;
