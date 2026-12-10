import { randomBytes } from "node:crypto";

import bookingService from "../booking/booking.service.ts";
import { trainCollection } from "../train/train.model.ts";
import { paymentsCollection } from "./payments.model.ts";

const loadAllPayments = async () => {
  return paymentsCollection.find().toArray();
};

export type PaymentInitData = {
  totalAmount: number;
  tranId: string;
};

export type PaymentInitResult =
  | { ok: true; data: PaymentInitData }
  | { ok: false; status: number; code: string; message: string };

const buildPaymentData = async (reference: string, ownerId: string): Promise<PaymentInitResult> => {
  const booking = await bookingService.getBookingForOwner(reference, ownerId);
  if (!booking) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Booking not found.",
    };
  }

  const train = await trainCollection.findOne({ number: booking.trainNumber });
  const fareBdtMinor = train?.classes.find((item) => item.class === booking.class)?.fareBdtMinor;
  if (fareBdtMinor === undefined) {
    return {
      ok: false,
      status: 404,
      code: "FARE_NOT_FOUND",
      message: "No fare is configured for this train and class.",
    };
  }

  const totalAmount = Number(((fareBdtMinor * booking.seatNumbers.length) / 100).toFixed(2));
  const tranId = `${reference}-${randomBytes(4).toString("hex")}`;

  return { ok: true, data: { totalAmount, tranId } };
};

const referenceFromTranId = (tranId: unknown): string | null => {
  if (typeof tranId !== "string") {
    return null;
  }
  const match = /^(RTB-\d{8}-[A-Z2-9]{6})-[0-9a-f]{8}$/.exec(tranId);
  return match?.[1] ?? null;
};

export default {
  loadAllPayments,
  buildPaymentData,
  referenceFromTranId,
};
