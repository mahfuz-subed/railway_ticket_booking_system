import { randomUUID } from "node:crypto";

import { Router } from "express";
import requireOrigin from "../../middlewares/require-origin.ts";
import authSession from "../auth/session.ts";
import bookingService from "../booking/booking.service.ts";
import paymentsController from "./payments.controller.ts";
import paymentsService from "./payments.service.ts";
import SSLCommerzPayment from "sslcommerz-lts";
import "dotenv/config";
import { bookingsCollection } from "../booking/booking.model.ts";
export const paymentRouter = Router();

paymentRouter.get("/", paymentsController.getAllPayments);

const getSSLcz = () => {
  const sslcz = new SSLCommerzPayment(
    process.env.SSLCOMMERZ_STORE_ID,
    process.env.SSLCOMMERZ_STORE_PASS,
    process.env.SSLCOMMERZ_STORE_ISLIVE === "true",
  );
  return sslcz;
};

paymentRouter.post("/init", requireOrigin, async (req, res, next) => {
  try {
    process.stdout.write(
      `${JSON.stringify({ level: "info", message: "Payment init request", body: req.body })}\n`,
    );

    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      res.status(401).json({
        error: { code: "AUTH_REQUIRED", message: "Please log in to continue." },
      });
      return;
    }

    const reference = typeof req.body?.reference === "string" ? req.body.reference : "";
    const paymentData = await paymentsService.buildPaymentData(reference, actor.id);
    if (!paymentData.ok) {
      res.status(paymentData.status).json({
        error: { code: paymentData.code, message: paymentData.message },
      });
      return;
    }

    const data = {
      total_amount: paymentData.data.totalAmount,
      currency: "BDT",
      tran_id: paymentData.data.tranId,
      success_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/success`,
      fail_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/failure`,
      cancel_url: "http://localhost:3000/payment/cancel",
      ipn_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/ipn`,
      shipping_method: "Courier",
      product_name: "Computer.",
      product_category: "Electronic",
      product_profile: "general",
      cus_name: "Customer Name",
      cus_email: "customer@example.com",
      cus_add1: "Dhaka",
      cus_add2: "Dhaka",
      cus_city: "Dhaka",
      cus_state: "Dhaka",
      cus_postcode: "1000",
      cus_country: "Bangladesh",
      cus_phone: "01711111111",
      cus_fax: "01711111111",
      ship_name: "Customer Name",
      ship_add1: "Dhaka",
      ship_add2: "Dhaka",
      ship_city: "Dhaka",
      ship_state: "Dhaka",
      ship_postcode: 1000,
      ship_country: "Bangladesh",
    };

    getSSLcz()
      .init(data)
      .then((apiResponse) => {
        // Redirect the user to payment gateway
        const GatewayPageURL = apiResponse.GatewayPageURL;
        res.send({
          url: GatewayPageURL,
        });
        process.stdout.write(
          `${JSON.stringify({ level: "info", message: "Redirecting to payment gateway", url: GatewayPageURL })}\n`,
        );
      });
  } catch (error) {
    next(error);
  }
});

async function confirmPayment(tranId: unknown, valId: unknown): Promise<boolean> {
  const validationRes = await getSSLcz().validate({ val_id: valId });
  process.stdout.write(
    `${JSON.stringify({ level: "info", message: "Payment validation result", status: validationRes.status })}\n`,
  );

  const isPaid = validationRes.status === "VALID" || validationRes.status === "VALIDATED";
  const reference = paymentsService.referenceFromTranId(tranId);
  if (!isPaid || !reference) {
    return false;
  }

  await bookingService.markBookingPaid(reference);
  return true;
}

paymentRouter.post("/success", async (req, res, next) => {
  try {
    const { tran_id, val_id } = req.body;

    if (await confirmPayment(tran_id, val_id)) {
      res.redirect(`${process.env.CLIENT_HOST_URL}/payment/success`);
      return;
    }

    res.redirect(`${process.env.CLIENT_HOST_URL}/payment/failure`);
  } catch (error) {
    next(error);
  }
});

paymentRouter.post("/ipn", async (req, res, next) => {
  try {
    const { tran_id, val_id } = req.body;
    const confirmed = await confirmPayment(tran_id, val_id);
    process.stdout.write(
      `${JSON.stringify({ level: "info", message: "Payment IPN", confirmed })}\n`,
    );

    res.status(200).json({ received: true });
  } catch (error) {
    next(error);
  }
});

paymentRouter.get("/agg", async (req, res, next) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      res.status(401).json({
        error: { code: "AUTH_REQUIRED", message: "Please log in to continue." },
      });
      return;
    }
    if (actor.role !== "operator" && actor.role !== "admin") {
      res.status(403).json({
        error: { code: "ROLE_FORBIDDEN", message: "Only staff can aggregate payments." },
      });
      return;
    }

    // const pipeline = [
    //   {
    //     $match: {
    //       status: "paid",
    //     },
    //   },
    //   {
    //     $project: {
    //       _id: 0,
    //       status: 1,
    //       seatCount: { $size: "$seatNumbers" },
    //     },
    //   },
    // ];

    const pipeline = [
      {
        $addFields: {
          ownerObjectId: {
            $toObjectId: "$ownerId",
          },
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "ownerObjectId",
          foreignField: "_id",
          as: "owner",
        },
      },
      {
        $unwind: "$owner",
      },
      {
        $project: {
          ticketOwnerName: "$owner.name",
          ticketOwnerEmail: "$owner.email",
        },
      },
    ];

    const result = await bookingsCollection.aggregate(pipeline).toArray();
    res.json({
      data: result,
      meta: { count: result.length, requestId: randomUUID() },
    });
  } catch (error) {
    next(error);
  }
});
