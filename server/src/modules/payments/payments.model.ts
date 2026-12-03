import { db } from "../../config/db.ts";

export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded";

export interface Payment {
  _id: string;
  bookingId: string;
  provider: string;
  providerReference: string;
  amountBdtMinor: number;
  currency: "BDT";
  status: PaymentStatus;
  failureCode?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const paymentsCollection = db.collection<Payment>("payments");
